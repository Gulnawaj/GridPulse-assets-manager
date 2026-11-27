import React from "react";
import { formatCurrency } from "../utils/formatters.js";

export default function MaintenanceTimeline({ logs = [], flashLatest = false }) {
  const newestFirstLogs = [...logs].sort(
    (left, right) => new Date(right.date) - new Date(left.date),
  );

  return (
    <div>
      {logs.length ? (
        newestFirstLogs.map((log) => (
          <div className={`log ${flashLatest && log.id === newestFirstLogs[0]?.id ? "flash" : ""}`} key={log.id}>
            <b>{log.type}</b> {"\u00B7"} {new Date(log.date).toLocaleDateString()}
            <br />
            <small>
              {log.notes} {"\u00B7"} {formatCurrency(log.cost)}
            </small>
          </div>
        ))
      ) : (
        <p className="muted">No maintenance history recorded.</p>
      )}
    </div>
  );
}
