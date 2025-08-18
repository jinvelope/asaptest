import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

export default function FarmSwitcher() {
  const { serial } = useParams();
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const nav = useNavigate();

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/my-farms", { credentials: "include" });
        const j = await res.json();
        if (res.ok) setFarms(j.farms || []);
      } finally { setLoading(false); }
    })();
  }, []);

  if (loading) return null;
  const current = serial || (farms[0]?.serial ?? "");

  return (
    <select
      className="farm-switcher"
      value={current}
      onChange={(e) => nav(`/smartfarm/${e.target.value}`)}
    >
      {farms.map(f => (
        <option key={f.serial} value={f.serial}>
          {f.name || f.serial}
        </option>
      ))}
    </select>
  );
}
