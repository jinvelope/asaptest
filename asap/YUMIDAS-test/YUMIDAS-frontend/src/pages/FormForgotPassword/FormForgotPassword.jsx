import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './style.css';

const FormForgotPassword = () => {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [inputEmail, setInputEmail] = useState('');
  const [emailResult, setEmailResult] = useState('');

  const handleReset = async (e) => {
    e.preventDefault();
    const response = await fetch("http://localhost:5000/api/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inputEmail }),
    });

    const data = await response.json();
    alert(data.message);
  };

  const handleCancel = () => {
    navigate('/');
  };

  const handleFindEmail = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/api/find-id', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();

      if (data.success) {
        setEmailResult(`당신의 ID는 ${data.email} 입니다.`);
      } else {
        setEmailResult(data.message);
      }
    } catch (err) {
      setEmailResult('오류가 발생했습니다. 다시 시도해주세요.');
    }
  };

  return (
    <div className="forgot-password">
      {/* 아이디(이메일) 찾기 섹션 */}
      <form onSubmit={handleFindEmail} className="forgot-password-form">
        <label>이메일(ID) 찾기</label>
        <input
          type="text"
          placeholder="전화번호를 입력하세요."
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <div className="button-group">
          <button type="button" onClick={handleCancel}>취소</button>
          <button type="submit">이메일 찾기</button>
        </div>
        {emailResult && <p className="result-message">{emailResult}</p>}
      </form>

      {/* 비밀번호 재설정 섹션 */}
      <form onSubmit={handleReset} className="forgot-password-form">
        <label>비밀번호 재설정</label>
        <input
          type="email"
          placeholder="ID(이메일)를 입력하세요."
          value={inputEmail}
          onChange={(e) => setInputEmail(e.target.value)}
        />
        <div className="button-group">
          <button type="button" onClick={handleCancel}>
            취소
          </button>
          <button type="submit">임시 비밀번호 발송</button>
        </div>
      </form>
      <div className="login-redirect">
      <button onClick={() => navigate('/')}>로그인 화면으로 이동</button>
      </div>
    </div>
  );
};

export default FormForgotPassword;

