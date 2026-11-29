import React from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

function RiskTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;

  const { name, pof, cof, risk } = payload[0].payload;
  return (
    <div className="panel">
      <strong>{name}</strong>
      <div>PoF: {pof.toFixed(1)}%</div>
      <div>CoF: {cof.toFixed(1)}%</div>
      <div>Risk score: {risk.toFixed(1)}</div>
    </div>
  );
}

export default function RiskMatrix({ assets }) {
  const data = assets.map((a) => ({
    name: a.name,
    pof: a.score.pof * 100,
    cof: a.score.cof * 100,
    risk: a.score.riskScore,
  }));
  return (
    <div className="chart">
      <ResponsiveContainer>
        <ScatterChart>
          <XAxis dataKey="pof" name="PoF" unit="%" type="number" domain={[0, 100]} />
          <YAxis dataKey="cof" name="CoF" unit="%" type="number" domain={[0, 100]} />
          <Tooltip cursor={{ strokeDasharray: "3 3" }} content={<RiskTooltip />} />
          <Scatter data={data} fill="#f97316" />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
