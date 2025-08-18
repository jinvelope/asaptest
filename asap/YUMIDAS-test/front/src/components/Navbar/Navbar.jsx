import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import "./Navbar.css";

export default function Navbar() {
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
    <header className="navbar">
      <div className="navbar-inner container">
        <div className="brand" onClick={() => navigate("/")}>ASAP</div>
        <nav className="navbar-nav">
        <button className="navbar-link btn-link" onClick={goSmartFarm}>Smart Farm</button>
        <button className="navbar-link btn-link" onClick={goMarket}>ASAP Market</button>
        <button className="navbar-link btn-link">가격 예측</button>
        </nav>

        {!user ? (
          <div className="auth-buttons">
            <Link to="/login" className="btn-login">Log in</Link>
            <Link to="/signup" className="btn-signup">Sign Up</Link>
          </div>
        ) : (
          <div className="auth-buttons">
            <button className="btn-ghost" onClick={() => navigate("/me")}>
              내 정보{user.username ? ` (${user.username})` : ""}
            </button>
            <button className="btn-logout" onClick={logout}>로그아웃</button>
          </div>
        )}
      </div>
    </header>
  );
}
