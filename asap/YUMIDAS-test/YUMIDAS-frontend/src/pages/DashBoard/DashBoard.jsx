// src/pages/DashBoard/DashBoard.jsx
import React from 'react';
import { useParams } from 'react-router-dom';
import useSensorMonitor from '../../hooks/useSensorMonitor';

import Actuator from '../../components/DashBoardSection/Actuator';
import Weather from '../../components/DashBoardSection/Weather';
import UsageStatus from '../../components/DashBoardSection/UseStatus';
import SensorMonitor from '../../components/DashBoardSection/SensorMonitor';
import './DashBoard.css';

// App.js에서 <DashBoard isAuthenticated={isLoggedIn} />로 넘겨주면 사용.
// 안 넘겨줘도 에러 안 나게 기본값(false) 둠.
const DashBoard = ({ isAuthenticated = false }) => {
  // URL이 /smartfarm/:serial 형태라고 가정
  const { serial } = useParams();

  // ✅ 대시보드에서만 연결: enabled = true
  const { sensorData, isConnected } = useSensorMonitor({
    enabled: isAuthenticated && Boolean(serial),
    farmSerial: serial,
  });

  return (
    <div className="dashboard">
      <div className="dashboard-main">
        <div className="content-layout">

          {/* 상단: 연결 상태/현재 시리얼 간단 표시 (원하면 지워도 됨) */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <div className="page-title">
              <h2 style={{ margin: 0 }}>
                Dashboard {serial ? `(${serial})` : ''}
              </h2>
            </div>
            <div style={{ fontSize: 14 }}>
              {isConnected ? '🟢 실시간 연결됨' : '🔴 실시간 해제됨'}
            </div>
          </div>

          <div className="bottom-row">
            {/* 왼쪽 열: 센서카드 + 현재기온 */}
            <div className="sensor-weather-column">
              {/* SensorMonitor가 props를 사용하도록 해뒀지만,
                  기존 컴포넌트가 내부 훅을 쓰고 있다면 무시해도 문제 없음 */}
              <SensorMonitor sensorData={sensorData} farmSerial={serial} />

              <div className="weather-box">
                <Weather />
              </div>
            </div>

            {/* 오른쪽 열: 상태 + 제어 */}
            <div className="side-info">
              <UsageStatus />
              <Actuator farmSerial={serial} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 이름 통일
export default DashBoard;
