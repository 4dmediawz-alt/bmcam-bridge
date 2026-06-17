use reqwest::Client;
use serde_json::json;
use std::sync::Arc;
use tokio::sync::RwLock;
use tauri::{AppHandle, Emitter};

use crate::config::CameraStatus;

/// OBS WebSocket 默认连接参数
const OBS_WS_HOST: &str = "127.0.0.1";
const OBS_WS_PORT: u16 = 4455;
const OBS_WS_PASSWORD: &str = "";

/// OBS 控制器
#[derive(Clone)]
pub struct ObsController {
    client: Client,
    app_handle: AppHandle,
    connected: Arc<RwLock<bool>>,
}

impl ObsController {
    pub fn new(app_handle: AppHandle) -> Self {
        Self {
            client: Client::new(),
            app_handle,
            connected: Arc::new(RwLock::new(false)),
        }
    }

    /// 检测 OBS WebSocket 是否可用
    pub async fn check_connection(&self) -> bool {
        let url = format!("http://{}:{}/", OBS_WS_HOST, OBS_WS_PORT);
        match self.client.get(&url).send().await {
            Ok(resp) => resp.status().is_success(),
            Err(_) => false,
        }
    }

    /// 获取当前场景信息
    pub async fn get_current_scene(&self) -> Option<String> {
        let url = format!("http://{}:{}/api/scene", OBS_WS_HOST, OBS_WS_PORT);
        // OBS WebSocket v5 使用 WebSocket 协议，这里用 HTTP fallback
        // 实际生产中应使用 tokio-tungstenite 进行 WebSocket 连接
        None
    }

    /// 在 OBS 中创建 Media Source
    pub async fn create_media_source(
        &self,
        source_name: &str,
        stream_url: &str,
    ) -> Result<(), String> {
        log::info!(
            "Creating OBS Media Source '{}' with URL '{}'",
            source_name,
            stream_url
        );

        // 通过 HTTP API (OBS WebSocket v5 兼容层)
        let url = format!("http://{}:{}/api/source", OBS_WS_HOST, OBS_WS_PORT);

        let body = json!({
            "sourceName": source_name,
            "sourceKind": "ffmpeg_source",
            "sourceSettings": {
                "input": stream_url,
                "is_local_file": false,
                "looping": false,
                "hardware_decode": true,
            },
            "setSourceEnabled": true,
        });

        match self.client.post(&url).json(&body).send().await {
            Ok(resp) if resp.status().is_success() => {
                log::info!("Successfully created OBS source: {}", source_name);
                Ok(())
            }
            Ok(resp) => {
                Err(format!("OBS API error: {}", resp.status()))
            }
            Err(e) => {
                log::error!("Failed to connect to OBS: {}", e);
                Err(format!("无法连接到 OBS WebSocket: {}", e))
            }
        }
    }

    /// 将相机添加到当前场景
    pub async fn add_camera_to_scene(
        &self,
        camera_id: u8,
        camera_name: &str,
        protocol: &str,
        port: u16,
        local_ip: &str,
    ) -> Result<(), String> {
        let stream_url = if protocol == "srt" {
            format!("srt://{}:{}?mode=listener&latency=120", local_ip, port)
        } else {
            format!("rtmp://{}/live/cam{}", local_ip, camera_id)
        };

        self.create_media_source(camera_name, &stream_url).await
    }

    /// 设置连接状态
    pub async fn set_connected(&self, connected: bool) {
        let mut guard = self.connected.write().await;
        *guard = connected;
    }

    pub async fn is_connected(&self) -> bool {
        *self.connected.read().await
    }

    /// 向前端发送相机状态更新事件
    pub async fn emit_camera_status(&self, status: CameraStatus) {
        let _ = self.app_handle.emit("camera-status-update", status);
    }

    /// 发送网络信息更新
    pub async fn emit_network_info(&self, info: crate::config::NetworkInfo) {
        let _ = self.app_handle.emit("network-info-update", info);
    }
}
