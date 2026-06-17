use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::{RwLock, broadcast};
use tauri::Emitter;

use crate::config::{CameraStatus, ServiceConfig, latency_params};
use crate::obs::ObsController;

/// 流接收器状态
#[derive(Debug, Clone, PartialEq)]
pub enum ReceiverState {
    Stopped,
    Starting,
    Running,
    Error(String),
}

/// 单个相机接收器
struct CameraReceiver {
    id: u8,
    port: u16,
    protocol: String,
    status: Arc<RwLock<CameraStatus>>,
}

impl CameraReceiver {
    fn new(id: u8, port: u16, protocol: &str) -> Self {
        Self {
            id,
            port,
            protocol: protocol.to_string(),
            status: Arc::new(RwLock::new(CameraStatus {
                id,
                status: "disconnected".to_string(),
                resolution: None,
                fps: None,
                bitrate: None,
                latency: None,
                packet_loss: None,
            })),
        }
    }
}

/// 流接收管理器
pub struct StreamReceiverManager {
    cameras: HashMap<u8, CameraReceiver>,
    state: Arc<RwLock<ReceiverState>>,
    obs_controller: ObsController,
    config: ServiceConfig,
    shutdown_tx: Option<broadcast::Sender<()>>,
}

impl StreamReceiverManager {
    pub fn new(obs_controller: ObsController) -> Self {
        Self {
            cameras: HashMap::new(),
            state: Arc::new(RwLock::new(ReceiverState::Stopped)),
            obs_controller,
            config: ServiceConfig::default(),
            shutdown_tx: None,
        }
    }

    /// 启动流接收服务
    pub async fn start(&mut self, config: ServiceConfig) -> Result<(), String> {
        let mut state = self.state.write().await;
        if *state == ReceiverState::Running {
            return Err("服务已在运行中".to_string());
        }

        *state = ReceiverState::Starting;
        drop(state);

        self.config = config.clone();

        // 初始化相机接收器
        for i in 0..config.max_cameras {
            let cam_id = i + 1;
            let port = config.srt_base_port + (i as u16);
            let receiver = CameraReceiver::new(cam_id, port, &config.protocol);
            self.cameras.insert(cam_id, receiver);
        }

        // 创建广播通道用于关闭信号
        let (shutdown_tx, _) = broadcast::channel::<()>(1);
        self.shutdown_tx = Some(shutdown_tx);

        // 更新状态为运行中
        {
            let mut state = self.state.write().await;
            *state = ReceiverState::Running;
        }

        log::info!(
            "Stream receiver started: {} cameras on SRT ports {}-{}",
            config.max_cameras,
            config.srt_base_port,
            config.srt_base_port + (config.max_cameras as u16) - 1
        );

        Ok(())
    }

    /// 停止流接收服务
    pub async fn stop(&mut self) -> Result<(), String> {
        let mut state = self.state.write().await;
        if *state == ReceiverState::Stopped {
            return Err("服务未在运行".to_string());
        }

        // 发送关闭信号
        if let Some(tx) = &self.shutdown_tx {
            let _ = tx.send(());
        }
        self.shutdown_tx = None;

        // 清空所有相机状态
        for (_, cam) in self.cameras.iter() {
            let mut status = cam.status.write().await;
            status.status = "disconnected".to_string();
            status.resolution = None;
            status.fps = None;
            status.bitrate = None;
            status.latency = None;
            status.packet_loss = None;

            // 发送事件到前端
            self.obs_controller.emit_camera_status(status.clone()).await;
        }

        self.cameras.clear();
        *state = ReceiverState::Stopped;

        log::info!("Stream receiver stopped");

        Ok(())
    }

    /// 获取相机当前状态
    pub async fn get_camera_status(&self, camera_id: u8) -> Option<CameraStatus> {
        if let Some(cam) = self.cameras.get(&camera_id) {
            Some(cam.status.read().await.clone())
        } else {
            None
        }
    }

    /// 模拟连接状态变化（开发阶段，实际应从 SRT/RTMP 连接获取）
    pub async fn simulate_connection(&self, camera_id: u8, connected: bool) {
        if let Some(cam) = self.cameras.get(&camera_id) {
            let mut status = cam.status.write().await;
            if connected {
                status.status = "connected".to_string();
                status.resolution = Some("1920x1080".to_string());
                status.fps = Some("30".to_string());
                status.bitrate = Some("4.0 Mbps".to_string());
                status.latency = Some("85ms".to_string());
                status.packet_loss = Some(0.1);
            } else {
                status.status = "disconnected".to_string();
                status.resolution = None;
                status.fps = None;
                status.bitrate = None;
                status.latency = None;
                status.packet_loss = None;
            }

            self.obs_controller.emit_camera_status(status.clone()).await;
        }
    }

    /// 添加相机到 OBS
    pub async fn add_to_obs(
        &self,
        camera_id: u8,
        camera_name: &str,
        _protocol: &str,
        _port: u16,
        local_ip: &str,
    ) -> Result<(), String> {
        if self.cameras.contains_key(&camera_id) {
            self.obs_controller
                .add_camera_to_scene(camera_id, camera_name, _protocol, _port, local_ip)
                .await
        } else {
            Err(format!("机位 {} 不存在", camera_id))
        }
    }

    /// 获取当前运行状态
    pub async fn get_state(&self) -> ReceiverState {
        self.state.read().await.clone()
    }
}
