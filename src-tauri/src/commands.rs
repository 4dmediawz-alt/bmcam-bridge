use tokio::sync::Mutex;
use tauri::{State};

use crate::config::NetworkInfo;
use crate::network;
use crate::obs::ObsController;
use crate::stream_receiver::{StreamReceiverManager, ReceiverState};

/// 应用全局状态
pub struct AppState {
    pub receiver: Mutex<StreamReceiverManager>,
    pub obs: ObsController,
}

/// 启动服务
#[tauri::command]
pub async fn start_service(
    state: State<'_, AppState>,
    config: crate::config::ServiceConfig,
) -> Result<(), String> {
    let mut receiver = state.receiver.lock().await;
    receiver.start(config).await
}

/// 停止服务
#[tauri::command]
pub async fn stop_service(
    state: State<'_, AppState>,
) -> Result<(), String> {
    let mut receiver = state.receiver.lock().await;
    receiver.stop().await
}

/// 获取网络信息
#[tauri::command]
pub async fn get_network_info(
    state: State<'_, AppState>,
) -> Result<NetworkInfo, String> {
    let receiver = state.receiver.lock().await;
    let _recv_state = receiver.get_state().await;
    drop(receiver);
    Ok(network::get_base_network_info(9001, 1935))
}

/// 运行完整网络诊断
#[tauri::command]
pub async fn run_network_diagnosis(
    _state: State<'_, AppState>,
) -> Result<NetworkInfo, String> {
    Ok(network::run_full_diagnosis(9001, 1935))
}

/// 添加相机到 OBS
#[tauri::command]
pub async fn add_camera_to_obs(
    state: State<'_, AppState>,
    camera_id: u8,
    camera_name: String,
    protocol: String,
    port: u16,
    local_ip: Option<String>,
) -> Result<(), String> {
    let receiver = state.receiver.lock().await;
    let ip = local_ip.unwrap_or_else(network::get_local_ip);
    receiver.add_to_obs(camera_id, &camera_name, &protocol, port, &ip).await
}

/// 复制文本到剪贴板
#[tauri::command]
pub async fn copy_to_clipboard(text: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let safe_text = text.replace('\'', "''");
        let _ = std::process::Command::new("powershell")
            .args(["-command", &format!("Set-Clipboard -Value '{}'", safe_text)])
            .output();
    }
    #[cfg(target_os = "macos")]
    {
        let _ = std::process::Command::new("pbcopy")
            .stdin(std::process::Stdio::piped())
            .spawn()
            .map(|mut child| {
                if let Some(stdin) = child.stdin.take() {
                    use std::io::Write;
                    let _ = stdin.write_all(text.as_bytes());
                }
                let _ = child.wait();
            });
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        let _ = std::process::Command::new("xclip")
            .args(["-selection", "clipboard"])
            .stdin(std::process::Stdio::piped())
            .spawn()
            .map(|mut child| {
                if let Some(stdin) = child.stdin.take() {
                    use std::io::Write;
                    let _ = stdin.write_all(text.as_bytes());
                }
                let _ = child.wait();
            });
    }

    log::info!("Copied to clipboard: {}", text);
    Ok(())
}

/// 修复防火墙权限（Windows）
#[tauri::command]
pub async fn fix_firewall() -> Result<String, String> {
    #[cfg(target_os = "windows")]
    {
        let rules = vec![
            ("BMCamBridge-SRT-In", "9001", "TCP"),
            ("BMCamBridge-SRT-In2", "9002", "TCP"),
            ("BMCamBridge-SRT-In3", "9003", "TCP"),
            ("BMCamBridge-SRT-In4", "9004", "TCP"),
            ("BMCamBridge-RTMP-In", "1935", "TCP"),
        ];

        for (name, port, proto) in rules {
            let output = std::process::Command::new("netsh")
                .args([
                    "advfirewall",
                    "firewall",
                    "add",
                    "rule",
                    &format!("name=\"{}\"", name),
                    "dir=in",
                    "action=allow",
                    &format!("localport={}", port),
                    &format!("protocol={}", proto),
                    "enable=yes",
                ])
                .output();

            match output {
                Ok(o) if o.status.success() => {
                    log::info!("Firewall rule '{}' added for port {}", name, port);
                }
                Ok(o) => {
                    log::warn!(
                        "Failed to add firewall rule '{}': {}",
                        name,
                        String::from_utf8_lossy(&o.stderr)
                    );
                }
                Err(e) => {
                    log::error!("Failed to execute netsh: {}", e);
                }
            }
        }

        Ok("防火墙规则已添加".to_string())
    }

    #[cfg(not(target_os = "windows"))]
    { Ok("当前系统不需要手动配置防火墙".to_string()) }
}
