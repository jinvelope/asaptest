import React, { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./MySmartFarm.css";

const API = process.env.REACT_APP_API_URL || "http://localhost:5000";

export default function MySmartFarm() {
  const [farms, setFarms] = useState(null); // null=로딩, []=빈목록
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`${API}/api/my-farms`, { credentials: "include" });
        if (res.status === 401) {
          navigate("/", { replace: true });
          return;
        }
        const data = await res.json();
        if (!data.success) throw new Error(data.message || "목록을 불러오지 못했습니다.");

        if (!alive) return;
        const list = data.farms || [];
        setFarms(list);

        // ⚠️ 비어 있으면 등록 페이지로 보낼지, 빈 상태 안내를 보여줄지 선택
        if (list.length === 0) {
          // 바로 등록으로 보내고 싶으면 주석 해제
          // navigate("/smartfarm/register", { replace: true });
        }
      } catch (e) {
        console.error(e);
        if (!alive) return;
        setError("서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
        setFarms([]);
      }
    })();
    return () => { alive = false; };
  }, [navigate]);

  const filtered = useMemo(() => {
    if (!farms) return [];
    const keyword = q.trim().toLowerCase();
    if (!keyword) return farms;
    return farms.filter(f =>
      (f.name || "").toLowerCase().includes(keyword) ||
      (f.serial || "").toLowerCase().includes(keyword)
    );
  }, [farms, q]);

  if (farms === null) {
    return <div className="msf-container"><div className="msf-loading">불러오는 중...</div></div>;
  }

  return (
    <div className="msf-container">
      <div className="msf-header">
        <h2>내 스마트팜</h2>
        <div className="msf-actions">
          <input
            className="msf-search"
            placeholder="이름/시리얼 검색"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button
            className="msf-register-btn"
            onClick={() => navigate("/smartfarm/register")}
          >
            + 시리얼 등록
          </button>
        </div>
      </div>

      {error && <div className="msf-error">{error}</div>}

      {farms.length === 0 ? (
        <div className="msf-empty">
          아직 등록된 스마트팜이 없습니다.
          <button onClick={() => navigate("/smartfarm/register")}>
            지금 등록하기
          </button>
        </div>
      ) : (
        <div className="msf-grid">
          {filtered.map((f) => (
            <Link key={f.serial} to={`/smartfarm/${encodeURIComponent(f.serial)}`} className="msf-card">
              <div className="msf-card-title">{f.name || "이름 없음"}</div>
              <div className="msf-card-sub">Serial: {f.serial}</div>
              {/* 필요하면 최근 상태/센서 요약을 추가 API로 불러와 표시 가능 */}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
