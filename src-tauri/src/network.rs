use local_ip_address::local_ip;
use port_check::free_local_port;
use std::net::{IpAddr, Ipv4Addr};
use sysinfo::System;

use crate::config::NetworkInfo;

/// 获取本机局域网 IP
pub fn get_local_ip() -> String {
    match local_ip() {
        Ok(ip) => ip.to_string(),
        Err(_) => {
            // fallback: 遍历网络接口
            "127.0.0.1".to_string()
        }
    }
}

/// 检查端口是否可用
pub fn check_port_available(port: u16) -> bool {
    free_local_port(Some(port)).is_some()
}

/// 检查端口范围是否可用
pub fn check_ports_available(start: u16, count: u8) -> bool {
    for i in 0..count {
        if !check_port_available(start + i) {
            return false;
        }
    }
    true
}

/// 检测 OBS 是否在运行（通过进程名）
pub fn is_obs_running() -> bool {
    let sys = System::new_all();
    sys.processes_by_name("obs64")
        .next()
        .is_some()
        || sys.processes_by_name("obs")
            .next()
            .is_some()
}

/// 简单的防火墙检测（Windows 上检查是否能绑定端口）
pub fn check_firewall(port: u16) -> bool {
    // 如果能绑定端口，说明防火墙没有阻止
    // 实际防火墙规则需要在 Windows Firewall API 中检查
    check_port_available(port)
}

/// 获取基础网络信息（不运行完整诊断）
pub fn get_base_network_info(srt_base: u16, rtmp_port: u16) -> NetworkInfo {
    let local_ip = get_local_ip();
    NetworkInfo {
        srt_available: check_ports_available(srt_base, 4),
        rtmp_available: check_port_available(rtmp_port),
        obs_connected: is_obs_running(),
        firewall_ok: check_firewall(srt_base),
        same_subnet: true, // 默认假设同网段，需要更复杂的检测逻辑
        local_ip,
    }
}

/// 运行完整的网络诊断
pub fn run_full_diagnosis(srt_base: u16, rtmp_port: u16) -> NetworkInfo {
    let mut info = get_base_network_info(srt_base, rtmp_port);

    // 同网段检测：如果有非 loopback 的 IP，认为正常
    info.same_subnet = !info.local_ip.starts_with("127.");

    log::info!(
        "Network diagnosis complete: SRT={}, RTMP={}, OBS={}, FW={}",
        info.srt_available,
        info.rtmp_available,
        info.obs_connected,
        info.firewall_ok
    );

    info
}
