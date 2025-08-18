// src/pages/Login/Login.jsx
import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import "../Auth/auth.css";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

 const handleLogin = async (e) => {
    e.preventDefault(); setError("");
    try {
      const res = await fetch("http://localhost:5000/api/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        credentials: "include", body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.message || "로그인 실패");

      const cRes = await fetch("http://localhost:5000/api/check", { credentials: "include" });
      const cData = await cRes.json();
      if (cData.loggedIn) setUser({ username: cData.username });

      const from = location.state?.from || "/";
      navigate(from, { replace: true });
    } catch {
      setError("서버 연결 실패");
    }
  };

  return (
    <div className="auth-container">
      <form className="auth-form" onSubmit={handleLogin}>
        <h2>로그인</h2>
        {error && <div className="auth-error">{error}</div>}

        <label>이메일</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label>비밀번호</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button type="submit" className="auth-btn">로그인</button>
        <p className="auth-switch">
          계정이 없으신가요?{" "}
          <span onClick={() => navigate("/signup")}>회원가입</span>
          <p className="auth-switch">
            아이디/비밀번호를 잊으셨나요? <span onClick={() => navigate("/account/recovery")}>찾기</span>
          </p>
        </p>
      </form>
    </div>
  );
}
