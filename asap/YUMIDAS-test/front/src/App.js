import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import PrivateRoute from "./routes/PrivateRoute";
import Navbar from "./components/Navbar/Navbar";
import Home from "./pages/Home/Home";
import Login from "./pages/Login/Login";
import SignUp from "./pages/Register/SignUp";
import Me from "./pages/MyPage/MyPage";
import SmartFarmList from "./pages/Smartfarm/SmartFarmList";
import SmartFarmDashboard from "./pages/Smartfarm/SmartFarmDashboard";
import FindAccount from "./pages/Account/FindAccount";
import MarketList from "./pages/Market/MarketList";
import CreateListing from "./pages/Market/CreateListing";
import ListingDetail from "./pages/Market/ListingDetail";

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Navbar />
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/account/recovery" element={<FindAccount />} />
            <Route path="/market" element={<MarketList />} />
            <Route path="/market/new" element={<CreateListing />} />
            <Route path="/market/:id" element={<ListingDetail />} />
            <Route path="/me" element={<PrivateRoute><Me /></PrivateRoute>} />
            <Route path="/smartfarm" element={<PrivateRoute><SmartFarmList /></PrivateRoute>} />
            <Route path="/smartfarm/:serial" element={<PrivateRoute><SmartFarmDashboard /></PrivateRoute>} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
