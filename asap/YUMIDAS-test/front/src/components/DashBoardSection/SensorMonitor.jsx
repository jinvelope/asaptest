import React from "react";

const fmt = (v) => {
  if (v === null || v === undefined) return "—";
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(2) : String(v);
};
const onoff = (v) => (Number(v) === 1 ? "ON" : "OFF");

export default function SensorMonitor({ serial, data = {}, loading, error }) {
  return (
    <div className="box-common">
      <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12}}>
        <h3 style={{margin:0}}>{serial} 센서값</h3>
        <span style={{fontSize:12, color:"#6b7280"}}>{loading ? "초기값 불러오는 중…" : "실시간 연결됨"}</span>
      </div>
      {error && <div className="alert">{error}</div>}

      <div className="sensor-row">
        <div className="card"><div className="card-title">온도</div><div className="card-value">{fmt(data.temperature)}</div><div className="card-unit">℃</div></div>
        <div className="card"><div className="card-title">습도</div><div className="card-value">{fmt(data.humidity)}</div><div className="card-unit">%</div></div>
        <div className="card"><div className="card-title">토양습도</div><div className="card-value">{onoff(data.soildry)}</div><div className="card-unit"></div></div>
        <div className="card"><div className="card-title">물통</div><div className="card-value">{onoff(data.waterlow)}</div><div className="card-unit"></div></div>
        <div className="card"><div className="card-title">일사량</div><div className="card-value">{fmt(data.lightvalue)}</div><div className="card-unit">lux</div></div>
        <div className="card"><div className="card-title">펌프</div><div className="card-value">{onoff(data.pumpactive)}</div><div className="card-unit"></div></div>
      </div>
    </div>
  );
}
