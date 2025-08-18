import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import "./Home.css";
import Img from '../../assets/image.png';

export default function Home() {
    const { user, logout } = useAuth();
  const navigate = useNavigate();

  const goSmartFarm = () => {
    if (!user) return navigate("/login", { state: { from: "/smartfarm" } });
    navigate("/smartfarm");
  };

  const goMarket = () => {
    navigate("/market");
  };

  return (
    <div className="home-wrap">
      {/* HERO */}
      <section className="hero container">
        <div className="hero-left">
          <h1 className="hero-title">
            WELCOME!
            <span className="hero-sub">TO <b>ASAP</b></span>
          </h1>
        </div>
        <div className="hero-right">
          <img src={Img} alt="농산물" className="hero-image" />
        </div>
      </section>

      {/* FEATURES */}
      <section className="features container">
        <div className="card" onClick={goSmartFarm}>
          <div className="card-icon">
            {/* Smart farm 아이콘 */}
            <svg viewBox="0 0 24 24" width="42" height="42" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6" />
            </svg>
          </div>
          <h3 className="card-title">Smart farm</h3>
          <p className="card-desc">농작물 상태와 환경 정보를 한눈에 확인하고 편리하게 관리하세요.</p>
        </div>

        <div className="card" onClick={goMarket}>
          <div className="card-icon">
            {/* Market 아이콘 */}
            <svg viewBox="0 0 24 24" width="42" height="42" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M3 7h18l-1.5 9a2 2 0 0 1-2 1.7H6.5A2 2 0 0 1 4.5 16L3 7z" />
              <path d="M8 7V4h8v3" />
            </svg>
          </div>
          <h3 className="card-title">ASAP Market</h3>
          <p className="card-desc">수확한 작물을 이웃과 손쉽게 거래할 수 있어요.</p>
        </div>

        <div className="card">
          <div className="card-icon">
            {/* 가격 예측 아이콘 */}
            <svg viewBox="0 0 24 24" width="42" height="42" fill="none" stroke="currentColor" strokeWidth="1.6">
              <polyline points="3 17 9 11 13 15 21 7" />
              <path d="M21 7h-4v4" />
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" strokeDasharray="0" />
            </svg>
          </div>
          <h3 className="card-title">가격 예측</h3>
          <p className="card-desc">AI가 가격 변동을 예측해 최적의 농산물 가격을 알려드립니다.</p>
        </div>
      </section>
    </div>
  );
}
