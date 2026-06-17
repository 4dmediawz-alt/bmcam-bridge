import type { NetworkInfo } from "../App";
import { invoke } from "@tauri-apps/api/core";

interface NetworkDiagProps {
  networkInfo: NetworkInfo;
  onClose: () => void;
  onRefresh: () => void;
}

export default function NetworkDiag({ networkInfo, onClose, onRefresh }: NetworkDiagProps) {
  const checks = [
    {
      label: "本机局域网 IP 检测",
      ok: !!networkInfo.localIp,
      detail: networkInfo.localIp || "未能获取到有效的局域网 IP 地址",
      fix: "检查网络适配器设置，确保已连接到局域网/Wi-Fi",
    },
    {
      label: "手机和电脑在同一网段",
      ok: networkInfo.sameSubnet,
      detail: networkInfo.sameSubnet
        ? "检测正常"
        : "可能不在同一局域网，或存在网络隔离",
      fix: "确保手机和电脑连接到同一个 Wi-Fi 或路由器",
    },
    {
      label: `SRT 端口可用性 (9001-${9001 + 3})`,
      ok: networkInfo.srtAvailable,
      detail: networkInfo.srtAvailable ? "端口就绪" : "端口被占用或无法绑定",
      fix: "关闭占用端口的程序，或在设置中更改端口范围",
    },
    {
      label: `RTMP 端口可用性 (1935)`,
      ok: networkInfo.rtmpAvailable,
      detail: networkInfo.rtmpAvailable ? "端口就绪" : "端口被占用或无法绑定",
      fix: "关闭其他 RTMP 服务（如 nginx-rtmp、SRS 等），或更换端口",
    },
    {
      label: "OBS Studio 连接状态",
      ok: networkInfo.obsConnected,
      detail: networkInfo.obsConnected
        ? "OBS WebSocket 已连接"
        : "未检测到运行中的 OBS 实例",
      fix: "请先启动 OBS Studio 并确保 WebSocket 插件已启用（端口 4455）",
    },
    {
      label: "Windows 防火墙状态",
      ok: networkInfo.firewallOk,
      detail: networkInfo.firewallOk
        ? "防火墙未阻止入站连接"
        : "防火墙可能阻止了 SRT/RTMP 入站连接",
      fix: "点击下方按钮添加防火墙例外规则，或手动在 Windows 防火墙中放行相关端口",
    },
  ];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content diag-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>网络诊断</h2>
          <button className="btn btn-secondary btn-sm" onClick={onRefresh}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 4v6h-6M1 20v-6h6" />
              <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
            </svg>
            刷新检测
          </button>
        </div>

        <div className="diag-list">
          {checks.map((check, i) => (
            <div key={i} className={`diag-item ${check.ok ? "ok" : "fail"}`}>
              <div className="diag-icon">
                {check.ok ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00ff88" strokeWidth="2.5">
                    <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff4466" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                  </svg>
                )}
              </div>
              <div className="diag-body">
                <div className="diag-title">{check.label}</div>
                <div className={`diag-detail ${check.ok ? "" : "text-warning"}`}>
                  {check.detail}
                </div>
                {!check.ok && (
                  <div className="diag-fix">
                    <strong>建议：</strong>
                    {check.fix}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {!networkInfo.firewallOk && (
          <div className="diag-action">
            <button className="btn btn-primary" onClick={() => { invoke("fix_firewall").catch(console.error); }}>
              一键修复防火墙权限
            </button>
          </div>
        )}

        <button className="btn btn-secondary" onClick={onClose} style={{ marginTop: 16 }}>
          关闭
        </button>
      </div>
    </div>
  );
}
