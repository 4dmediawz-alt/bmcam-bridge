import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import Header from "./components/Header";
import CameraSlot from "./components/CameraSlot";
import NetworkDiag from "./components/NetworkDiag";
import SettingsPanel from "./components/SettingsPanel";
import "./App.css";

export interface CameraState {
  id: number;
  name: string;
  status: "disconnected" | "connected" | "error" | "connecting";
  protocol: "srt" | "rtmp";
  port: number;
  resolution?: string;
  fps?: string;
  bitrate?: string;
  latency?: string;
  packetLoss?: number;
}

export interface NetworkInfo {
  localIp: string;
  srtAvailable: boolean;
  rtmpAvailable: boolean;
  obsConnected: boolean;
  firewallOk: boolean;
  sameSubnet: boolean;
}

export type LatencyMode = "ultra-low" | "balanced" | "stable";

export interface AppSettings {
  latencyMode: LatencyMode;
  maxCameras: number;
  defaultProtocol: "srt" | "rtmp";
  srtBasePort: number;
  rtmpPort: number;
  autoAddToObs: boolean;
  audioEnabled: boolean;
}

const DEFAULT_SETTINGS: AppSettings = {
  latencyMode: "balanced",
  maxCameras: 4,
  defaultProtocol: "srt",
  srtBasePort: 9001,
  rtmpPort: 1935,
  autoAddToObs: true,
  audioEnabled: true,
};

function App() {
  const [isRunning, setIsRunning] = useState(false);
  const [cameras, setCameras] = useState<CameraState[]>([]);
  const [networkInfo, setNetworkInfo] = useState<NetworkInfo | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [showSettings, setShowSettings] = useState(false);
  const [showDiag, setShowDiag] = useState(false);

  // 初始化机位
  useEffect(() => {
    const initialCams: CameraState[] = Array.from(
      { length: settings.maxCameras },
      (_, i) => ({
        id: i + 1,
        name: `Cam ${i + 1}`,
        status: "disconnected" as const,
        protocol: settings.defaultProtocol,
        port: settings.srtBasePort + i,
      })
    );
    setCameras(initialCams);
  }, [settings.maxCameras, settings.defaultProtocol, settings.srtBasePort]);

  // 监听后端事件
  useEffect(() => {
    const unlistenCameraStatus = listen<CameraState>("camera-status-update", (event) => {
      setCameras((prev) =>
        prev.map((c) => (c.id === event.payload.id ? { ...c, ...event.payload } : c))
      );
    });

    const unlistenNetworkInfo = listen<NetworkInfo>("network-info-update", (event) => {
      setNetworkInfo(event.payload);
    });

    return () => {
      unlistenCameraStatus.then((fn) => fn());
      unlistenNetworkInfo.then((fn) => fn());
    };
  }, []);

  // 启动/停止服务
  const toggleService = useCallback(async () => {
    if (!isRunning) {
      try {
        await invoke("start_service", {
          config: {
            srtBasePort: settings.srtBasePort,
            rtmpPort: settings.rtmpPort,
            maxCameras: settings.maxCameras,
            latencyMode: settings.latencyMode,
            protocol: settings.defaultProtocol,
          },
        });
        setIsRunning(true);
        // 获取网络信息
        const netInfo = await invoke<NetworkInfo>("get_network_info");
        setNetworkInfo(netInfo);
      } catch (e) {
        console.error("启动服务失败:", e);
      }
    } else {
      try {
        await invoke("stop_service");
        setIsRunning(false);
        setCameras((prev) =>
          prev.map((c) => ({ ...c, status: "disconnected", resolution: undefined, fps: undefined, bitrate: undefined }))
        );
      } catch (e) {
        console.error("停止服务失败:", e);
      }
    }
  }, [isRunning, settings]);

  // 复制地址
  const copyAddress = useCallback(async (camera: CameraState) => {
    const addr =
      camera.protocol === "srt"
        ? `srt://${networkInfo?.localIp}:${camera.port}?mode=caller&latency=${getLatencyValue(settings.latencyMode)}`
        : `rtmp://${networkInfo?.localIp}/live/cam${camera.id}`;
    try {
      await navigator.clipboard.writeText(addr);
    } catch {
      // fallback for Tauri
      await invoke("copy_to_clipboard", { text: addr });
    }
  }, [networkInfo, settings.latencyMode]);

  // 添加到 OBS
  const addToObs = useCallback(async (camera: CameraState) => {
    try {
      await invoke("add_camera_to_obs", {
        cameraId: camera.id,
        cameraName: camera.name,
        protocol: camera.protocol,
        port: camera.port,
        localIp: networkInfo?.localIp,
      });
    } catch (e) {
      console.error("添加到OBS失败:", e);
    }
  }, [networkInfo]);

  // 刷新网络诊断
  const refreshDiag = useCallback(async () => {
    const info = await invoke<NetworkInfo>("run_network_diagnosis");
    setNetworkInfo(info);
  }, []);

  return (
    <div className="app-container">
      <Header
        isRunning={isRunning}
        onToggle={toggleService}
        onOpenSettings={() => setShowSettings(true)}
        onOpenDiag={() => { setShowDiag(true); refreshDiag(); }}
        networkInfo={networkInfo}
      />

      <main className="main-content">
        {/* 机位列表 */}
        <section className="cameras-section">
          <h2 className="section-title">手机摄像机接入</h2>
          <div className="cameras-grid">
            {cameras.map((cam) => (
              <CameraSlot
                key={cam.id}
                camera={cam}
                networkInfo={networkInfo}
                settings={settings}
                isRunning={isRunning}
                onCopyAddress={copyAddress}
                onAddToObs={addToObs}
              />
            ))}
          </div>
        </section>

        {/* 网络状态概览 */}
        {networkInfo && (
          <section className="status-bar">
            <div className="status-item">
              <span className={`status-dot ${networkInfo.obsConnected ? "status-connected" : "status-disconnected"}`} />
              OBS {networkInfo.obsConnected ? "已连接" : "未检测到"}
            </div>
            <div className="status-item">
              <span className={`status-dot ${networkInfo.srtAvailable ? "status-connected" : "status-error"}`} />
              SRT 端口 {networkInfo.srtAvailable ? "就绪" : "被占用"}
            </div>
            <div className="status-item">
              <span className={`status-dot ${networkInfo.sameSubnet ? "status-connected" : "status-warning"}`} />
              局域网 {networkInfo.sameSubnet ? "正常" : "异常"}
            </div>
            <div className="status-item">
              <span className={`status-dot ${networkInfo.firewallOk ? "status-connected" : "status-warning"}`} />
              防火墙 {networkInfo.firewallOk ? "正常" : "可能阻止"}
            </div>
          </section>
        )}
      </main>

      {/* 设置面板 */}
      {showSettings && (
        <SettingsPanel
          settings={settings}
          onChange={setSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* 网络诊断面板 */}
      {showDiag && networkInfo && (
        <NetworkDiag
          networkInfo={networkInfo}
          onClose={() => setShowDiag(false)}
          onRefresh={refreshDiag}
        />
      )}
    </div>
  );
}

function getLatencyValue(mode: LatencyMode): number {
  switch (mode) {
    case "ultra-low": return 60;
    case "balanced": return 120;
    case "stable": return 400;
  }
}

export default App;
