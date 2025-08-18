import React, { useEffect, useState } from "react";

const API_KEY = "e668179fc4c7fbb43aca2bd510936f7c";
const fallbackCity = "Gyeongsan";

export default function Weather() {
  const [cur, setCur] = useState(null);
  const [days, setDays] = useState([]);
  const [err, setErr]   = useState("");

  useEffect(() => {
    let dead = false;
    const loadByCoord = async (lat, lon) => {
      try {
        const u = "&units=metric&lang=kr&appid=" + API_KEY;
        const [wRes, fRes] = await Promise.all([
          fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}${u}`),
          fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}${u}`),
        ]);
        const w = await wRes.json(); const f = await fRes.json();
        if (dead) return;
        setCur(w);
        // 하루별 간단 요약(최고/최저/아이콘)
        const byDay = {};
        for (const it of f.list || []) {
          const d = it.dt_txt.slice(0,10);
          byDay[d] = byDay[d] || { min: +1e9, max: -1e9, icon: it.weather?.[0]?.icon };
          const t = it.main.temp;
          byDay[d].min = Math.min(byDay[d].min, t);
          byDay[d].max = Math.max(byDay[d].max, t);
        }
        setDays(Object.entries(byDay).slice(0,5).map(([date, v]) => ({ date, ...v })));
      } catch (e) { setErr("날씨 로드 실패"); }
    };

    const geolocate = () => {
      if (!navigator.geolocation) return null;
      navigator.geolocation.getCurrentPosition(
        (pos) => loadByCoord(pos.coords.latitude, pos.coords.longitude),
        () => loadByCity(fallbackCity)
      );
    };

    const loadByCity = async (city) => {
      try {
        const u = "&units=metric&lang=kr&appid=" + API_KEY;
        const wRes = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}${u}`);
        const w = await wRes.json();
        if (!w.coord) throw new Error();
        await loadByCoord(w.coord.lat, w.coord.lon);
      } catch { setErr("날씨 로드 실패"); }
    };

    API_KEY ? geolocate() : setErr("OWM API 키가 필요합니다(.env)");
    return () => { dead = true; };
  }, []);

  return (
    <div>
      <h3 style={{marginTop:0}}>현재 날씨</h3>
      {err && <div className="alert">{err}</div>}
      {!cur ? <div>불러오는 중…</div> : (
        <>
          <div style={{display:"flex", alignItems:"center", gap:16}}>
            <img alt="" width="48" height="48"
                 src={`https://openweathermap.org/img/wn/${cur.weather?.[0]?.icon || "01d"}@2x.png`} />
            <div>
              <div style={{fontSize:28, fontWeight:800}}>{Math.round(cur.main.temp)}°C</div>
              <div style={{color:"#666"}}>{cur.name} · {cur.weather?.[0]?.description}</div>
            </div>
          </div>
          <div style={{display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:12, marginTop:14}}>
            {days.map(d => (
              <div key={d.date} className="box-common" style={{textAlign:"center", padding:"10px"}}>
                <div style={{fontSize:12, color:"#666"}}>{d.date}</div>
                <img alt="" width="36" height="36"
                     src={`https://openweathermap.org/img/wn/${d.icon || "01d"}@2x.png`} />
                <div style={{fontSize:13}}>최고 {Math.round(d.max)}° / 최저 {Math.round(d.min)}°</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
