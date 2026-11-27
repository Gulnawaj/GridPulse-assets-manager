import React from "react";
import { NavLink } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { getAssets, getPlan } from "../api/client.js";

export default function Navbar() {
  const queryClient = useQueryClient();
  return (
    <nav>
      <span className="brand">{"\u26A1"} GridPulse</span>
      <NavLink to="/">Overview</NavLink>
      <NavLink to="/inventory" onMouseEnter={() => queryClient.prefetchQuery({ queryKey: ["assets", {}], queryFn: () => getAssets({}) })}>Inventory</NavLink>
      <NavLink to="/plan" onMouseEnter={() => queryClient.prefetchQuery({ queryKey: ["plan", 100000000], queryFn: () => getPlan(100000000) })}>Action Plan</NavLink>
    </nav>
  );
}
