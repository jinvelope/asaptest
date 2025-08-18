// src/contexts/AuthContext.jsx
import React, { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);  // { username } or null
  const [loading, setLoading] = useState(true);

  // 앱 시작 시 세션 체크
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("http://localhost:5000/api/check", { credentials: "include" });
        const data = await res.json();
        if (data.loggedIn) setUser({ username: data.username });
      } catch (_) {}
      setLoading(false);
    })();
  }, []);

  const logout = async () => {
    try {
      await fetch("http://localhost:5000/api/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (_) {}
    setUser(null);
  };

  const value = { user, setUser, logout, loading };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
