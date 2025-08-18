import React, { useState } from "react";
export default function Actuator({ serial, pumpactive=0 }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const call = async (path) => {
    setBusy(true); setErr("");
    try {
      const res = await fetch(`/api/sensor/pumpactive/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ serial }),
      });
      const j = await res.json();
      if (!res.ok || !j.success) throw new Error(j.message || "요청 실패");
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };
  return (
    <div>
      <h3 style={{marginTop:0}}>제어장치 시스템</h3>
      {err && <div className="alert">{err}</div>}
      <div style={{display:"flex", gap:10}}>
        <button className="btn-primary" disabled={busy} onClick={() => call("on")}>관수 펌프 ON</button>
        <button className="btn-ghost"   disabled={busy} onClick={() => call("off")}>OFF</button>
        <span style={{alignSelf:"center", color:"#666", fontSize:13}}>현재: <b>{Number(pumpactive)===1?"ON":"OFF"}</b></span>
      </div>
    </div>
  );
}
