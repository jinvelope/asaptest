import { useEffect, useState } from "react";
import { socket } from "../lib/socket";

const SENSOR_KEYS = ["temperature","humidity","soildry","waterlow","lightvalue","pumpactive"];

export default function useFarmRealtime(serial) {
  const [data, setData]   = useState({});
  const [lastTs, setTs]   = useState(null);
  const [loading, setLd]  = useState(true);
  const [error, setErr]   = useState("");

  useEffect(() => {
    let dead = false;
    setLd(true); setErr("");
    (async () => {
      try {
        const results = await Promise.all(
          SENSOR_KEYS.map(async (k) => {
            const res = await fetch(`/api/sensor/${k}/state?serial=${encodeURIComponent(serial)}`, {
              credentials: "include",
            });
            const j = await res.json();
            return [k, j];
          })
        );
        if (dead) return;
        const next = {};
        for (const [k, v] of results) {
          next[k] = typeof v.value !== "undefined" ? v.value : (v.isOn ? 1 : 0);
        }
        setData(next);
      } catch (e) {
        setErr(e.message || "초기 데이터 로드 실패");
      } finally {
        if (!dead) setLd(false);
      }
    })();
    return () => { dead = true; };
  }, [serial]);

  useEffect(() => {
    const onUpdate = (payload) => {
      if (payload?.serial !== serial) return;
      setData((prev) => {
        const next = { ...prev };
        SENSOR_KEYS.forEach((k) => { if (k in payload) next[k] = payload[k]; });
        return next;
      });
      setTs(new Date());
    };
    socket.emit("join_farm", { serial });
    socket.on("update_data", onUpdate);
    return () => { socket.off("update_data", onUpdate); };
  }, [serial]);

  return { data, lastTs, loading, error };
}
