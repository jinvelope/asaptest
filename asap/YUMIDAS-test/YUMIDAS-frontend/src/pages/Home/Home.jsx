import React from 'react';
import { Link } from 'react-router-dom';
import './Home.css'; // 필요하면 스타일 파일 추가

export default function Home() {
  return (
    <div className="home-container">
      {/* 상단 네비게이션 */}
      <nav className="navbar">
        <div className="logo">ASAP</div>
        <div className="nav-links">
          <Link to="/smartfarm">Smart Farm</Link>
          <Link to="/market">ASAP Market</Link>
          <Link to="/forecast">가격 예측</Link>
          <Link to="/" className="login-btn">Log out</Link>
        </div>
      </nav>

      {/* 메인 환영 섹션 */}
      <section className="welcome-section">
        <h1>WELCOME! <span className="to-asap">TO ASAP</span></h1>
        <div className="main-image">
          <img
            src="../../icons/lucide/profileIcon.svg" // public 폴더에 이미지 추가
            alt="Vegetables"
          />
        </div>
      </section>

      {/* 기능 카드 섹션 */}
      <section className="feature-cards">
        <div className="card">
          <h3>Smart farm</h3>
          <p>농작물 상태를 한 눈에 확인하고 제어까지! 편리하게 관리하세요.</p>
        </div>
        <div className="card">
          <h3>ASAP Market</h3>
          <p>수확한 작물을 이웃과 손쉽게 거래할 수 있어요.</p>
        </div>
        <div className="card">
          <h3>가격 예측</h3>
          <p>AI가 가격 변동을 예측하여 최적의 농작물 가격을 알려드립니다.</p>
        </div>
      </section>
    </div>
  );
}
