import React from "react";

export default function RiskBadge({ score, action }) {
  return (
    <span className={`badge ${action?.toLowerCase()}`}>
      {action || `${score?.toFixed(1)} risk`}
    </span>
  );
}
