import React from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { getAsset } from "../api/client.js";
import RiskBadge from "./RiskBadge.jsx";
export default function AssetTable({ assets }) {
  const queryClient = useQueryClient();
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>Asset</th>
            <th>Type</th>
            <th>Condition</th>
            <th>Health</th>
            <th>Risk</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {!assets.length && (
            <tr>
              <td colSpan="6">No assets match the current filters.</td>
            </tr>
          )}
          {assets.map((a) => (
            <tr key={a.id} onMouseEnter={() => queryClient.prefetchQuery({ queryKey: ["asset", String(a.id)], queryFn: () => getAsset(a.id) })}>
              <td>
                <Link to={`/inventory/${a.id}`}>{a.name}</Link>
                <small>{a.substation?.name}</small>
              </td>
              <td>{a.type.replaceAll("_", " ")}</td>
              <td>{a.condition}</td>
              <td>{a.score.healthIndex}</td>
              <td>{a.score.riskScore}</td>
              <td>
                <RiskBadge action={a.score.action} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
