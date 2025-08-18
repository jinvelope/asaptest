import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./SmartFarm.css";

export default function SmartFarmList() {
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openAdd, setOpenAdd] = useState(false);
  const [serial, setSerial] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const navigate = useNavigate();

  const fetchFarms = async () => {
    setErr("");
    try {
      const res = await fetch("http://localhost:5000/api/my-farms", { credentials: "include" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "불러오기 실패");
      setFarms(data.farms || []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchFarms(); }, []);

  const addFarm = async (e) => {
    e.preventDefault();
    setErr("");
    if (!serial.trim()) return setErr("시리얼을 입력하세요");
    try {
      const res = await fetch("http://localhost:5000/api/smartfarm/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ serial, name }),
      });
      console.log("hihi");
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "등록 실패");
      setSerial(""); setName(""); setOpenAdd(false);
      fetchFarms();
    } catch (e) {
      setErr(e.message);
    }
  };

  if (loading) return <div className="container" style={{padding:20}}>불러오는 중…</div>;

  return (
    <div className="container smartfarm-wrap">
      <h2 className="page-title">내 스마트팜</h2>

      {err && <div className="alert">{err}</div>}

      {/* 추가 영역 */}
      <div className="add-box">
        {!openAdd ? (
          <button className="btn-primary" onClick={() => setOpenAdd(true)}>스마트팜 추가</button>
        ) : (
          <form onSubmit={addFarm} className="add-form">
            <input placeholder="시리얼 (필수)" value={serial} onChange={e=>setSerial(e.target.value)} />
            <input placeholder="이름 (선택)" value={name} onChange={e=>setName(e.target.value)} />
            <button className="btn-primary" type="submit">등록</button>
            <button className="btn-ghost" type="button" onClick={()=>setOpenAdd(false)}>취소</button>
          </form>
        )}
      </div>

      {/* 리스트 */}
      {farms.length === 0 ? (
        <div className="empty">
          아직 등록된 스마트팜이 없습니다.
          <div style={{marginTop:12}}>
            <button className="btn-primary" onClick={() => setOpenAdd(true)}>스마트팜 추가</button>
          </div>
        </div>
      ) : (
        <div className="farm-grid">
          {farms.map(f => (
            <div key={f.serial} className="farm-card" onClick={()=>navigate(`/smartfarm/${f.serial}`)}>
              <div className="farm-serial">{f.serial}</div>
              <div className="farm-name">{f.name || "이름 없음"}</div>
              <div className="farm-go">대시보드 열기 →</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
