// src/pages/Me/Me.jsx
import React, { useEffect, useState } from "react";

export default function Me() {
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("http://localhost:5000/api/user-info", { credentials: "include" });
        const data = await res.json();
        if (!res.ok) return setErr(data.message || "불러오기 실패");
        setInfo(data.user);
      } catch (_) {
        setErr("서버 연결 실패");
      }
    })();
  }, []);

  if (err) return <div className="container" style={{padding:20}}>{err}</div>;
  if (!info) return <div className="container" style={{padding:20}}>불러오는 중…</div>;

  return (
    <div className="container" style={{padding:20}}>
      <h2>내 정보</h2>
      <div style={{marginTop:12}}>
        <div>이메일: {info.email}</div>
        <div>전화번호: {info.phone || "-"}</div>
      </div>
    </div>
  );
}
