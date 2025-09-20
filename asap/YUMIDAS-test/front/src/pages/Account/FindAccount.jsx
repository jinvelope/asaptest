import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./FindAccount.css";

export default function FindAccount() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("id");

  // 아이디 찾기
  const [phone, setPhone] = useState("");
  const [idResult, setIdResult] = useState("");
  const [idErr, setIdErr] = useState("");
  const [idLoading, setIdLoading] = useState(false);

  // 비밀번호 재설정
  const [email, setEmail] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [pwLoading, setPwLoading] = useState(false);

  const onFindId = async (e) => {
    e.preventDefault();
    setIdErr(""); setIdResult("");
    if (!phone.trim()) return setIdErr("전화번호를 입력해주세요.");
    setIdLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/find-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "아이디 찾기에 실패했습니다.");
      }
      setIdResult(data.email);
    } catch (err) {
      setIdErr(err.message);
    } finally {
      setIdLoading(false);
    }
  };

  const onResetPw = async (e) => {
    e.preventDefault();
    setPwErr(""); setPwMsg("");
    if (!email.trim()) return setPwErr("이메일을 입력해주세요.");
    setPwLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "비밀번호 재설정에 실패했습니다.");
      }
      setPwMsg("임시 비밀번호를 이메일로 발송했습니다. 메일함(스팸함 포함)을 확인해주세요.");
    } catch (err) {
      setPwErr(err.message);
    } finally {
      setPwLoading(false);
    }
  };

  const copyEmail = async () => {
    if (!idResult) return;
    try {
      await navigator.clipboard.writeText(idResult);
      alert("이메일이 복사되었습니다.");
    } catch {
      // 무시
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-form">
        <h2>아이디 / 비밀번호 찾기</h2>

        <div className="tabs">
          <button
            className={`tab-btn ${tab === "id" ? "active" : ""}`}
            onClick={() => setTab("id")}
          >
            아이디 찾기
          </button>
          <button
            className={`tab-btn ${tab === "pw" ? "active" : ""}`}
            onClick={() => setTab("pw")}
          >
            비밀번호 재설정
          </button>
        </div>

        {tab === "id" ? (
          <form className="form-section" onSubmit={onFindId}>
            {idErr && <div className="auth-error">{idErr}</div>}
            <label>전화번호</label>
            <input
              placeholder="예) 01012345678 또는 010-1234-5678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <button className="auth-btn" type="submit" disabled={idLoading}>
              {idLoading ? "조회 중..." : "아이디 찾기"}
            </button>

            {idResult && (
              <div className="result-box">
                <div className="result-title">등록된 이메일</div>
                <div className="result-value">{idResult}</div>
                <div className="result-actions">
                  <button type="button" className="btn-ghost" onClick={copyEmail}>복사</button>
                  <button type="button" className="btn-primary" onClick={() => { setTab("pw"); setEmail(idResult); }}>
                    이 이메일로 비밀번호 재설정
                  </button>
                </div>
              </div>
            )}

            <p className="auth-switch">
              로그인 페이지로 돌아가기{" "}
              <span onClick={() => navigate("/login")}>로그인</span>
            </p>
          </form>
        ) : (
          <form className="form-section" onSubmit={onResetPw}>
            {pwErr && <div className="auth-error">{pwErr}</div>}
            {pwMsg && <div className="auth-success">{pwMsg}</div>}
            <label>이메일</label>
            <input
              type="email"
              placeholder="예) user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button className="auth-btn" type="submit" disabled={pwLoading}>
              {pwLoading ? "발송 중..." : "임시 비밀번호 발송"}
            </button>

            <p className="auth-switch">
              아이디가 기억나지 않나요?{" "}
              <span onClick={() => setTab("id")}>아이디 찾기</span>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
