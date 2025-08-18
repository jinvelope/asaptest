import React from "react";
import { useParams } from "react-router-dom";
import useFarmRealtime from "../../hooks/useFarmRealtime";
import FarmSwitcher from "../../components/FarmSwitcher";

import Actuator from "../../components/DashBoardSection/Actuator";
import Weather from "../../components/DashBoardSection/Weather";
import UsageStatus from "../../components/DashBoardSection/UseStatus";
import SensorMonitor from "../../components/DashBoardSection/SensorMonitor";

import "./DashBoard.css";

export default function DashBoard() {
  const { serial } = useParams();
  const { data, lastTs, loading, error } = useFarmRealtime(serial);

  return (
    <div className="dashboard">
      <div className="dashboard-main">
        <div className="content-layout">
          {/* 상단 좌측: 팜 선택 */}
          <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8}}>
            <h2 style={{margin:0}}>실시간 대시보드</h2>
            <FarmSwitcher />
          </div>

          <div className="bottom-row">
            {/* 왼쪽: 센서 + 날씨 */}
            <div className="sensor-weather-column">
              <SensorMonitor serial={serial} data={data} loading={loading} error={error} />
              <div className="weather-box box-common">
                <Weather serial={serial} />
              </div>
            </div>

            {/* 오른쪽: 상태 + 제어 */}
            <div className="side-info">
              <div className="usage-status box-common">
                <UsageStatus serial={serial} lastTs={lastTs} />
              </div>
              <div className="actuator box-common">
                <Actuator serial={serial} pumpactive={Number(data.pumpactive) || 0} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
