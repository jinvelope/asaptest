// src/pages/webpage/LoginPage.jsx  (경로는 프로젝트 구조에 맞춰 주세요)
import { useState } from "react";
import "./LoginPage.css";
import { useNavigate } from "react-router-dom";

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();

  // 개발용 임시 계정
  const DEMO_ID = "asap";
  const DEMO_PW = "asap";

  // 개발 모드에서만 임시 계정 허용하고 싶다면 true/false로 제어
  const ENABLE_DEV_FALLBACK = true;

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleDevFallback = () => {
    if (ENABLE_DEV_FALLBACK && userId === DEMO_ID && password === DEMO_PW) {
      console.warn("[DEV] 임시 계정으로 로그인되었습니다.");
      onLogin();
      navigate("/");
      return true;
    }
    return false;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
const res = await fetch("http://localhost:5000/api/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ userId, password }),
});
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        console.log("로그인 성공:", data);
        onLogin();
        navigate("/");
        return;
      }

      const err = await res.json().catch(() => ({}));
      if (handleDevFallback()) return;
      setError(err.message || "로그인 실패");
    } catch (err) {
      console.error("로그인 오류:", err);

      if (handleDevFallback()) return;
      setError("서버와 연결할 수 없습니다.");
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h2 className="login-title">ASAP</h2>
        <form onSubmit={handleLogin}>
          <input
            className="login-input"
            type="text"
            placeholder="아이디"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
          />
          <input
            className="login-input"
            type="password"
            placeholder="비밀번호"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" className="login-button">로그인</button>
        </form>
        {error && <p style={{ color: "red" }}>{error}</p>}
        <div className="sub-buttons">
          <button className="sub-button" onClick={() => navigate("/signup")}>회원가입</button>
          <button className="sub-button" onClick={() => navigate("/findpw")}>아이디/비밀번호 찾기</button>
        </div>
      </div>
    </div>
  );
}
