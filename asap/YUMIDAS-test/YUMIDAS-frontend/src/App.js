import './App.css';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import DashBoard from './pages/DashBoard/DashBoard';
import Setting from './pages/Setting';
import ChangePassword from './pages/ChangePassword';
import SettingAccount from './pages/SettingAccount';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import DataStatistics from './pages/DataStatistics';
import PersonalInformation from './pages/PersonalInformation';
import usePushNotification from './hooks/usePushNotification';
import SettingNetwork from './pages/SettingNetwork';
import SettingAdd from './pages/SettingAdd';
import Login from './pages/Login/Login';
import SignUp from './pages/SignUp/SignUp';
import FormForgotPassword from './pages/FormForgotPassword/FormForgotPassword';
import Chatting from './pages/Chatting/Chatting';
import { useEffect, useState } from 'react';
import useSensorMonitor from './hooks/useSensorMonitor';
import Home from './pages/Home/Home';
import MySmartFarm from './pages/Smartfarm/MySmartfarm';

function App() {
  const location = useLocation();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [checking, setChecking] = useState(true);

  // const { sensorData } = useSensorMonitor();

  // 공개 페이지 경로 목록
  const publicPaths = ['/', '/signup', '/findpassword', '/chat'];
  const isPublicRoute = publicPaths.includes(location.pathname);

  // 세션 확인
  useEffect(() => {
    fetch('http://localhost:5000/api/check', {
      credentials: 'include',
    })
      .then((res) => res.json())
      .then((data) => {
        setIsLoggedIn(data.loggedIn);
        setChecking(false);
      })
      .catch(() => setChecking(false));
  }, []);

  if (checking) return <div>세션 확인 중...</div>;

  return (
    <div>
      {/* 로그인한 사용자만 Navbar & Sidebar 표시 */}
      {isLoggedIn && !isPublicRoute && <Navbar />}
      <div className="layout-row">
        {isLoggedIn && !isPublicRoute && <Sidebar />}
        <div className="main-content">
          <Routes>
            {/* ✅ 공개 페이지 라우팅 */}
            <Route path="/" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/findpassword" element={<FormForgotPassword />} />
            <Route path="/chat" element={<Chatting />} />
            <Route path="/PersonalInformation" element={<PersonalInformation />} />

            {/* ✅ 로그인된 사용자만 접근 가능한 경로 */}
            {isLoggedIn ? (
              <>
                <Route
                  path="/smartfarm/:serial"
                  element={<DashBoard isAuthenticated={isLoggedIn} />}
                />
                <Route path="/home" element={<Home />} />
                <Route path="/smartfarm" element={<MySmartFarm />} />
                
                <Route path="/setting" element={<Setting />} />
                <Route path="/settingnetwork" element={<SettingNetwork />} />
                <Route path="/settingaccount" element={<SettingAccount />} />
                <Route path="/settingAdd" element={<SettingAdd />} />
                <Route path="/datastatistics" element={<DataStatistics />} />
		            <Route path="/ChangePassword" element={<ChangePassword />} />
              </>
            ) : (
              // ✅ 로그인 안 했는데 비공개 페이지 접근 시 → 로그인 페이지로 이동
              <Route path="*" element={<Navigate to="/" replace />} />
            )}
          </Routes>
        </div>
      </div>
    </div>
  );
}

export default App;

