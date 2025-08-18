// src/pages/SignUp/SignUp.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../Auth/auth.css";

export default function SignUp() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: "",
    nickname: "",
    email: "",
    password: "",
    phone: "",
  });
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const res = await fetch("http://localhost:5000/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "회원가입 실패");
      } else {
        alert("회원가입 성공! 로그인해주세요.");
        navigate("/login");
      }
    } catch (err) {
      console.error(err);
      setError("서버 연결 실패");
    }
  };

  return (
    <div className="auth-container">
      <form className="auth-form" onSubmit={handleSignUp}>
        <h2>회원가입</h2>
        {error && <div className="auth-error">{error}</div>}

        <label>이름</label>
        <input name="username" value={form.username} onChange={handleChange} required />

        <label>닉네임</label>
        <input name="nickname" value={form.nickname} onChange={handleChange} required />

        <label>이메일</label>
        <input type="email" name="email" value={form.email} onChange={handleChange} required />

        <label>비밀번호</label>
        <input type="password" name="password" value={form.password} onChange={handleChange} required />

        <label>전화번호</label>
        <input name="phone" value={form.phone} onChange={handleChange} required />

        <button type="submit" className="auth-btn">회원가입</button>
        <p className="auth-switch">
          이미 계정이 있으신가요?{" "}
          <span onClick={() => navigate("/login")}>로그인</span>
        </p>
      </form>
    </div>
  );
}
