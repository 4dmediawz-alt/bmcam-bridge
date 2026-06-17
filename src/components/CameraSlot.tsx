import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { CameraState, NetworkInfo, AppSettings } from "../App";

interface CameraSlotProps {
  camera: CameraState;
  networkInfo: NetworkInfo | null;
  settings: AppSettings;
  isRunning: boolean;
  onCopyAddress: (camera: CameraState) => void;
  onAddToObs: (camera: CameraState) => void;
}

function getLatencyValue(mode: string): number {
  switch (mode) {
    case "ultra-low": return 60;
    case "balanced": return 120;
    case "stable": return 400;
    default: return 120;
  }
}

export default function CameraSlot({
  camera,
  networkInfo,
  settings,
  isRunning,
  onCopyAddress,
  onAddToObs,
}: CameraSlotProps) {
  const [showQr, setShowQr] = useState(false);

  const streamAddress =
    camera.protocol === "srt"
      ? `srt://${networkInfo?.localIp || "---"}:${camera.port}?mode=caller&latency=${getLatencyValue(settings.latencyMode)}`
      : `rtmp://${networkInfo?.localIp || "---"}/live/cam${camera.id}`;

  const statusLabel = {
    disconnected: "未连接",
    connected: "已连接",
    error: "信号异常",
    connecting: "连接中...",
  };

  const statusClass = {
    disconnected: "status-disconnected",
    connected: "status-connected",
    error: "status-error",
    connecting: "status-warning pulse",
  };

  return (
    <div className={`camera-slot ${camera.status}`}>
      <div className="slot-header">
        <div className="slot-title">
          <span className="cam-number">{camera.id}</span>
          <h3>{camera.name}</h3>
        </div>
        <div className="slot-status">
          <span className={`status-dot ${statusClass[camera.status]}`} />
          <span className="status-text">{statusLabel[camera.status]}</span>
        </div>
      </div>

      {/* 视频预览区域 */}
      <div className="preview-area">
        {camera.status === "connected" ? (
          <div className="preview-active">
            <div className="preview-info">
              {camera.resolution && <span>{camera.resolution}</span>}
              {camera.fps && <span>{camera.fps} fps</span>}
              {camera.bitrate && <span>{camera.bitrate}</span>}
            </div>
            <div className="rec-dot pulse" />
          </div>
        ) : (
          <div className="preview-placeholder">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.3">
              <path d="M23 7l-7 5 7 5V7z" />
              <rect x="1" y="5" width="15" height="14" rx="2" />
            </svg>
            <span>等待手机推流...</span>
          </div>
        )}
      </div>

      {/* 推流地址 */}
      <div className="address-section">
        <div className="label">推流地址 ({camera.protocol.toUpperCase()})</div>
        <div className="address-box">{streamAddress}</div>
      </div>

      {/* 操作按钮 */}
      <div className="slot-actions">
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => onCopyAddress(camera)}
          disabled={!isRunning}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
          复制地址
        </button>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => setShowQr(!showQr)}
          disabled={!isRunning}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
            <rect x="14" y="14" width="3" height="3" />
            <rect x="18" y="14" width="3" height="3" />
            <rect x="14" y="18" width="3" height="3" />
            <rect x="18" y="18" width="3" height="3" />
          </svg>
          二维码
        </button>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => onAddToObs(camera)}
          disabled={!isRunning || camera.status !== "connected"}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          添加到 OBS
        </button>
      </div>

      {/* 二维码弹窗 */}
      {showQr && (
        <div className="qr-modal-overlay" onClick={() => setShowQr(false)}>
          <div className="qr-modal" onClick={(e) => e.stopPropagation()}>
            <h4>扫码获取推流地址</h4>
            <div className="qr-code-wrapper">
              <QRCodeSVG
                value={streamAddress}
                size={180}
                bgColor="#ffffff"
                fgColor="#000000"
                level="M"
              />
            </div>
            <p className="qr-hint">在 Blackmagic Camera 中手动输入此地址</p>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowQr(false)}>
              关闭
            </button>
          </div>
        </div>
      )}

      {/* 连接统计 */}
      {(camera.status === "connected" || camera.status === "error") && (
        <div className="connection-stats">
          {camera.latency !== undefined && (
            <div className="stat-item">
              <span className="stat-label">延迟</span>
              <span className="stat-value">{camera.latency}</span>
            </div>
          )}
          {camera.packetLoss !== undefined && (
            <div className="stat-item">
              <span className="stat-label">丢包</span>
              <span className={`stat-value ${camera.packetLoss > 5 ? "text-danger" : ""}`}>
                {camera.packetLoss}%
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
