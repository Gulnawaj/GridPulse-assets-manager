import React from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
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
          <XAxis dataKey="pof" name="PoF" unit="%" />
          <YAxis dataKey="cof" name="CoF" unit="%" />
          <Tooltip cursor={{ strokeDasharray: "3 3" }} />
          <Scatter data={data} fill="#f97316" />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
