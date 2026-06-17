// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod config;
mod network;
mod obs;
mod stream_receiver;

use commands::AppState;
use obs::ObsController;
use stream_receiver::StreamReceiverManager;

fn main() {
    env_logger::init();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            log::info!("BMCam Bridge for OBS - starting...");

            // 初始化 OBS 控制器
            let obs_controller = ObsController::new(app.handle().clone());

            // 初始化流接收器管理器
            let receiver_manager = StreamReceiverManager::new(obs_controller.clone());

            // 注册全局状态
            app.manage(AppState {
                receiver: tokio::sync::Mutex::new(receiver_manager),
                obs: obs_controller,
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::start_service,
            commands::stop_service,
            commands::get_network_info,
            commands::run_network_diagnosis,
            commands::add_camera_to_obs,
            commands::copy_to_clipboard,
            commands::fix_firewall,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
