import React from "react";
export default function UsageStatus({ serial, lastTs }) {
  return (
    <div>
      <h3 style={{marginTop:0}}>제어장치 사용현황</h3>
      <ul style={{margin:0, paddingLeft:18, lineHeight:1.8}}>
        <li>대상: <b>{serial}</b></li>
        <li>마지막 업데이트: {lastTs ? lastTs.toLocaleTimeString() : "—"}</li>
        <li>연결: 실시간(소켓)</li>
      </ul>
    </div>
  );
}
