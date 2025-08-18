import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Sidebar.css';
import logoutButton from '../icons/lucide/logoutButton.svg';
import Clock from './Clock';

const Sidebar = () => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      const response = await fetch("http://43.201.68.69:5000/api/logout", {
        method: "POST",
        credentials: "include", // 세션 쿠키 포함
        headers: {
          "Content-Type": "application/json"
        }
      });

      const result = await response.json();

      if (result.success) {
        alert("로그아웃 되었습니다.");
        navigate('/'); // 로그인 페이지로 이동
      } else {
        alert("로그아웃 실패: " + result.message);
      }
    } catch (error) {
      console.error("Logout error:", error);
      alert("서버와 통신 중 오류가 발생했습니다.");
    }
  };

  return (
    <div className="sidebar">
      <ul>
        <li>
          <Link to="/DashBoard">실시간 대시보드</Link>
        </li>
        <li>
          <Link to="/DataStatistics">데이터 통계</Link>
        </li>
        <li>
          <Link to="/chat">챗봇</Link>
        </li>
        <li>
          <Link to="/Setting">설정</Link>
        </li>
        <div className="sidebar-clock">
          <Clock />
        </div>
      </ul>
      <div
        className="logoutbutton"
        onClick={handleLogout}
        style={{ cursor: 'pointer' }}
      >
        <img alt="logoutButton" src={logoutButton} />
      </div>
    </div>
  );
};

export default Sidebar;
