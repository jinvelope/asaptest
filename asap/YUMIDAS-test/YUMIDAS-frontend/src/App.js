// src/App.js
import './App.css';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

// 대시보드 컴포넌트
import DashBoard from './pages/DashBoard/DashBoard';
import Setting from './pages/Setting';
import SettingAccount from './pages/SettingAccount';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import DataStatistics from './pages/DataStatistics';
import SettingNetwork from './pages/SettingNetwork';
import SettingAdd from './pages/SettingAdd';
import Chatting from './pages/Chatting/Chatting';
import PersonalInformation from './pages/PersonalInformation';
import useSensorMonitor from './hooks/useSensorMonitor';

// 웹페이지 컴포넌트
import Homepage from './pages/webpage/Homepage';
import Detailpage from './pages/webpage/Detailpage';
import Sellingpost from './pages/webpage/Sellingpost';
import Paymentpage from './pages/webpage/Paymentpage';
import PaymentComplete from './pages/webpage/PaymentComplete';
import Mypage from './pages/webpage/Mypage';
import Market from './pages/webpage/Market';
import Chat from './pages/webpage/Chat';
import LoginPage from './pages/webpage/LoginPage';
import SignUpPage from './pages/webpage/SignUpPage';
import FindPWPage from './pages/webpage/FindPWPage';
import AdminPage from './pages/webpage/AdminPage';
import AiPrice from './pages/webpage/AiPrice';

function App() {
  const location = useLocation();

  // localStorage 의존 제거: 서버 세션을 기준으로만 로그인 상태 결정
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [checking, setChecking] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [dashboardAccess, setDashboardAccess] = useState(null);
  const { sensorData } = useSensorMonitor();
  // 대시보드 라우터 목록
  const dashboardPaths = [
    '/dashboard',
    '/setting',
    '/settingnetwork',
    '/settingaccount',
    '/settingadd',
    '/datastatistics',
    '/dashboard/chat',
    '/PersonalInformation',
  ];
  const isDashboardRoute = dashboardPaths.includes(location.pathname);

  // ✅ 앱 시작 시 로그인 세션 확인
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/auth/session', {
          credentials: 'include',
        });
        const data = await res.json();
        setIsLoggedIn(!!data.loggedIn);
      } catch {
        setIsLoggedIn(false);
      }
    };
    checkAuth();
  }, []);

  // 대시보드 세션 접근 확인 (homepage.js의 대시보드 진입 API와 별개 체크)
  useEffect(() => {
    const checkSession = async () => {
      if (isDashboardRoute) {
        setChecking(true);
        try {
          const res = await fetch('http://localhost:5000/api/check', {
            method: 'GET',
            credentials: 'include',
          });
          const data = await res.json();

          if (data.success && data.hasAccess) {
            setDashboardAccess(true);
          } else {
            setDashboardAccess(false);
          }
        } catch (error) {
          console.error('대시보드 세션 확인 실패:', error);
          setDashboardAccess(false);
        } finally {
          setChecking(false);
        }
      } else {
        setDashboardAccess(null);
        setChecking(false);
      }
    };

    checkSession();
  }, [isDashboardRoute, location.pathname]);

  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);

  // ✅ 로그인 성공 시점에서만 상태 갱신 (필요 시 서버 로그인 로직 내에서 호출)
  const handleLogin = () => {
    setIsLoggedIn(true);
    window.dispatchEvent(new Event('authchange'));
  };

  // ✅ 서버 로그아웃 호출 + 상태 초기화
  const handleLogout = async () => {
    try {
      await fetch('http://localhost:5000/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // 네트워크 오류여도 클라이언트 상태는 로그아웃 처리
    }
    setIsLoggedIn(false);
    window.dispatchEvent(new Event('authchange'));
  };

  //if (checking && isDashboardRoute) return <div>세션 확인 중...</div>;

  return (
    <div className={isDashboardRoute ? 'dashboard-layout' : ''}>
      {/* 대시보드 경로일 때만 Navbar & Sidebar 표시 */}
      {isDashboardRoute && <Navbar onToggleSidebar={toggleSidebar} />}
      <div className="layout-row">
        {isDashboardRoute && (
          <Sidebar isOpen={window.innerWidth <= 1024 ? isSidebarOpen : true} />
        )}
        <div
          className={isDashboardRoute ? 'main-content' : 'website-main-content'}
        >
          <Routes>
            {/*  웹페이지 라우터 */}
            <Route
              path="/"
              element={
                <Homepage
                  isLoggedIn={isLoggedIn}
                  onLogin={handleLogin}
                  onLogout={handleLogout}
                />
              }
            />
            <Route path="/detail/:id" element={<Detailpage />} />
            <Route path="/price" element={<AiPrice />} />

            {/* ✅ 로그인 필요: sellingpost */}
            <Route
              path="/sellingpost"
              element={
                isLoggedIn ? <Sellingpost /> : <Navigate to="/login" replace />
              }
            />

            <Route path="/payment/:id" element={<Paymentpage />} />
            <Route path="/paymentcomplete" element={<PaymentComplete />} />
            <Route path="/mypage" element={<Mypage />} />
            <Route
              path="/pagination"
              element={
                <Market
                  isLoggedIn={isLoggedIn}
                  onLogin={handleLogin}
                  onLogout={handleLogout}
                />
              }
            />

            {/* ✅ 로그인 필요: chat */}
            <Route
              path="/chat"
              element={isLoggedIn ? <Chat /> : <Navigate to="/login" replace />}
            />

            <Route
              path="/login"
              element={<LoginPage onLogin={handleLogin} />}
            />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/findpw" element={<FindPWPage />} />
            <Route path="/admin" element={<AdminPage />} />

            {/* 대시보드 라우터 */}
            <Route
              path="/dashboard"
              element={<DashBoard sensorData={sensorData} />}
            />
            <Route path="/setting" element={<Setting />} />
            <Route path="/settingnetwork" element={<SettingNetwork />} />
            <Route path="/settingaccount" element={<SettingAccount />} />
            <Route path="/settingadd" element={<SettingAdd />} />
            <Route path="/datastatistics" element={<DataStatistics />} />
            <Route path="/dashboard/chat" element={<Chatting />} />
            <Route
              path="/PersonalInformation"
              element={<PersonalInformation />}
            />
          </Routes>
        </div>
      </div>
    </div>
  );
}

export default App;
