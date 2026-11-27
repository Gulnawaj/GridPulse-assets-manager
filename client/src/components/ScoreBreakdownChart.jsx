import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
export default function ScoreBreakdownChart({ breakdown }) {
  const data = Object.entries(breakdown || {}).map(([name, value]) => ({
    name: name.replace("Score", ""),
    value: +(value * 100).toFixed(0),
  }));
  return (
    <div className="chart">
      <ResponsiveContainer>
        <BarChart data={data}>
          <XAxis dataKey="name" tick={{ fontSize: 10 }} />
          <YAxis />
          <Tooltip />
          <Bar dataKey="value" fill="#38bdf8" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
