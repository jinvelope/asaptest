// src/hooks/useSensorMonitor.js
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const THRESHOLDS = {
  temperature: { min: 0, max: 30 },
  humidity: { min: 30, max: 90 },
  lightvalue: { min: 2500, max: 25000 },
};

export default function useSensorMonitor({
  enabled = false,
  farmSerial = null,
} = {}) {
  const [sensorData, setSensorData] = useState({});
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);
  const lastAlertTimesRef = useRef({});

  useEffect(() => {
    if (!enabled || !farmSerial) {
      // 조건 미충족이면 연결 풀기
      if (socketRef.current) {
        socketRef.current.off("update_data");
        socketRef.current.disconnect();
        socketRef.current = null;
        setIsConnected(false);
      }
      return;
    }

    // 소켓 인스턴스 생성 (처음엔 연결하지 않음)
    const socket = io(API_URL, {
      withCredentials: true,
      transports: ["polling"], // threading 모드: polling만
      upgrade: false,          // 업그레이드(웹소켓 시도) 금지
      autoConnect: false,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      // 연결 후 내가 볼 팜 룸에 조인
      socket.emit("join_farm", { serial: farmSerial });
    });

    socket.on("disconnect", () => setIsConnected(false));

    socket.on("update_data", (data) => {
      if (data.serial && data.serial !== farmSerial) return;
      setSensorData(data);

      // 임계값 알림(10분 쿨타임)
      const now = new Date();
      const lastAlertTimes = lastAlertTimesRef.current;
      for (const key of ["temperature", "humidity", "lightvalue"]) {
        const th = THRESHOLDS[key];
        const value = parseFloat(data[key]);
        if (!th || isNaN(value)) continue;
        if (value < th.min || value > th.max) {
          const last = lastAlertTimes[key];
          const diffMin = last ? (now - last) / 60000 : Infinity;
          if (diffMin >= 10) {
            alert(`${key} 센서 경고! 현재 값: ${value}`);
            lastAlertTimes[key] = now;
          }
        }
      }
    });

    // ✅ 여기서만 연결 시작
    socket.connect();

    // 언마운트/조건 변경 시 정리
    return () => {
      socket.off("update_data");
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [enabled, farmSerial]);

  return { sensorData, isConnected };
}
