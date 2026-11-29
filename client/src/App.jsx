import React from "react";
import { Link, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Inventory from "./pages/Inventory.jsx";
import AssetDetail from "./pages/AssetDetail.jsx";
import ActionPlan from "./pages/ActionPlan.jsx";
import { apiConfigurationError } from "./api/client.js";
import "./styles.css";
export default function App() {
  return (
    <>
      {apiConfigurationError && (
        <div className="api-configuration-error" role="alert">
          {apiConfigurationError}
        </div>
      )}
      <Navbar />
      <main className="page-transition">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/inventory/:id" element={<AssetDetail />} />
          <Route path="/plan" element={<ActionPlan />} />
          <Route path="*" element={<section className="panel"><h1>Page not found</h1><Link to="/">Return to dashboard</Link></section>} />
        </Routes>
      </main>
    </>
  );
}
