import type { AppSettings, LatencyMode } from "../App";

interface SettingsPanelProps {
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
  onClose: () => void;
}

const LATENCY_OPTIONS: { value: LatencyMode; label: string; desc: string }[] = [
  { value: "ultra-low", label: "超低延迟", desc: "40-80ms，适合局域网近距离" },
  { value: "balanced", label: "平衡模式", desc: "120-200ms，适合大多数用户" },
  { value: "stable", label: "稳定模式", desc: "300-500ms，适合 Wi-Fi 较差环境" },
];

export default function SettingsPanel({ settings, onChange, onClose }: SettingsPanelProps) {
  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>设置</h2>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>关闭</button>
        </div>

        <div className="settings-grid">
          {/* 延迟模式 */}
          <div className="setting-group">
            <label className="setting-label">延迟模式</label>
            <div className="latency-options">
              {LATENCY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  className={`latency-btn ${settings.latencyMode === opt.value ? "active" : ""}`}
                  onClick={() => update("latencyMode", opt.value)}
                >
                  <span className="latency-name">{opt.label}</span>
                  <span className="latency-desc">{opt.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 默认协议 */}
          <div className="setting-group">
            <label className="setting-label">默认协议</label>
            <div className="protocol-toggle">
              <button
                className={`protocol-btn ${settings.defaultProtocol === "srt" ? "active" : ""}`}
                onClick={() => update("defaultProtocol", "srt")}
              >
                SRT（推荐）
              </button>
              <button
                className={`protocol-btn ${settings.defaultProtocol === "rtmp" ? "active" : ""}`}
                onClick={() => update("defaultProtocol", "rtmp")}
              >
                RTMP
              </button>
            </div>
          </div>

          {/* 机位数量 */}
          <div className="setting-group">
            <label className="setting-label">最大机位数</label>
            <div className="range-control">
              <input
                type="range"
                min={1}
                max={9}
                value={settings.maxCameras}
                onChange={(e) => update("maxCameras", parseInt(e.target.value))}
              />
              <span className="range-value">{settings.maxCameras} 路</span>
            </div>
          </div>

          {/* 端口配置 */}
          <div className="setting-group">
            <label className="setting-label">端口配置</label>
            <div className="port-inputs">
              <div className="port-input-item">
                <span>SRT 起始端口</span>
                <input
                  type="number"
                  className="input"
                  value={settings.srtBasePort}
                  min={1024}
                  max={65535}
                  onChange={(e) => update("srtBasePort", parseInt(e.target.value) || 9001)}
                />
              </div>
              <div className="port-input-item">
                <span>RTMP 端口</span>
                <input
                  type="number"
                  className="input"
                  value={settings.rtmpPort}
                  min={1024}
                  max={65535}
                  onChange={(e) => update("rtmpPort", parseInt(e.target.value) || 1935)}
                />
              </div>
            </div>
          </div>

          {/* 开关选项 */}
          <div className="setting-group">
            <label className="setting-label">功能开关</label>
            <div className="toggle-options">
              <label className="toggle-item">
                <input
                  type="checkbox"
                  checked={settings.autoAddToObs}
                  onChange={(e) => update("autoAddToObs", e.target.checked)}
                />
                <span>自动添加到 OBS 场景</span>
              </label>
              <label className="toggle-item">
                <input
                  type="checkbox"
                  checked={settings.audioEnabled}
                  onChange={(e) => update("audioEnabled", e.target.checked)}
                />
                <span>接收手机音频</span>
              </label>
            </div>
          </div>
        </div>

        <div className="settings-footer">
          <p className="settings-hint">修改端口后需要重启服务生效</p>
        </div>
      </div>
    </div>
  );
}
