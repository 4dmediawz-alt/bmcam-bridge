use serde::{Deserialize, Serialize};

/// 服务启动配置
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ServiceConfig {
    pub srt_base_port: u16,
    pub rtmp_port: u16,
    pub max_cameras: u8,
    #[serde(rename = "latencyMode")]
    pub latency_mode: String,
    pub protocol: String,
}

impl Default for ServiceConfig {
    fn default() -> Self {
        Self {
            srt_base_port: 9001,
            rtmp_port: 1935,
            max_cameras: 4,
            latency_mode: "balanced".to_string(),
            protocol: "srt".to_string(),
        }
    }
}

/// 延迟模式参数
pub fn latency_params(mode: &str) -> (u32, u32) {
    match mode {
        "ultra-low" => (60, 5_000_000),
        "stable" => (400, 10_000_000),
        _ => (120, 5_000_000), // balanced
    }
}

/// 相机连接状态
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CameraStatus {
    pub id: u8,
    pub status: String,       // disconnected | connected | error | connecting
    pub resolution: Option<String>,
    pub fps: Option<String>,
    pub bitrate: Option<String>,
    pub latency: Option<String>,
    pub packet_loss: Option<f64>,
}

/// 网络信息
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NetworkInfo {
    pub local_ip: String,
    pub srt_available: bool,
    pub rtmp_available: bool,
    pub obs_connected: bool,
    pub firewall_ok: bool,
    pub same_subnet: bool,
}
