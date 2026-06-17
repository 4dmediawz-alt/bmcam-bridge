import { useState } from "react";
import type { NetworkInfo, LatencyMode, AppSettings } from "../App";

interface HeaderProps {
  isRunning: boolean;
  onToggle: () => void;
  onOpenSettings: () => void;
  onOpenDiag: () => void;
  networkInfo: NetworkInfo | null;
}

export default function Header({ isRunning, onToggle, onOpenSettings, onOpenDiag, networkInfo }: HeaderProps) {
  return (
    <header className="header">
      <div className="header-left">
        <div className="logo">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <rect width="28" height="28" rx="6" fill="url(#logo-grad)" />
            <path d="M8 10h12v8H8z" stroke="#fff" strokeWidth="1.5" fill="none" />
            <circle cx="14" cy="14" r="2.5" fill="#fff" />
            <defs>
              <linearGradient id="logo-grad" x1="0" y1="0" x2="28" y2="28">
                <stop stopColor="#00d4ff" />
                <stop offset="1" stopColor="#0066cc" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <div className="title-group">
          <h1>BMCam Bridge</h1>
          <span className="subtitle">for OBS Studio</span>
        </div>
      </div>

      <div className="header-center">
        {networkInfo && (
          <div className="ip-display">
            <span className="label">本机地址</span>
            <code className="ip-code">{networkInfo.localIp}</code>
          </div>
        )}
      </div>

      <div className="header-actions">
        <button className="btn btn-secondary btn-sm" onClick={onOpenDiag}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4M12 8h.01" />
          </svg>
          网络诊断
        </button>
        <button className="btn btn-secondary btn-sm" onClick={onOpenSettings}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
          设置
        </button>
        <button
          className={`btn ${isRunning ? "btn-danger" : "btn-primary"}`}
          onClick={onToggle}
        >
          {isRunning ? (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
              停止服务
            </>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5,3 19,12 5,21" />
              </svg>
              一键启动
            </>
          )}
        </button>
      </div>
    </header>
  );
}
