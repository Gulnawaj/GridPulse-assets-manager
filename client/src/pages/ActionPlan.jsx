// Builds a budget-based plan for replacement, maintenance, and monitoring work.
import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getPlan } from "../api/client.js";
import RiskBadge from "../components/RiskBadge.jsx";
import Skeleton from "../components/Skeleton.jsx";
import {
  formatCompactCurrency,
  formatCurrency,
} from "../utils/formatters.js";

const tabs = ["All", "Replace", "Maintain", "Monitor", "Deferred"];

function ActionPlanSkeleton() {
  return (
    <>
      <Skeleton className="skeleton-title" />
      <div className="plan-kpis">
        {[1, 2, 3, 4, 5, 6, 7].map((item) => (
          <Skeleton className="skeleton-kpi" key={item} />
        ))}
      </div>
      <Skeleton className="skeleton-controls" />
      <div className="plan-card-grid">
        {[1, 2, 3].map((item) => (
          <Skeleton className="skeleton-plan-card" key={item} />
        ))}
      </div>
    </>
  );
}

function createPlanItems(plan) {
  const selectedById = new Map(
    plan.selected.map((item) => [item.asset.id, item]),
  );
  const deferredById = new Map(
    plan.deferred.map((item) => [item.asset.id, item]),
  );

  return plan.ranked
    .map((asset) => {
      const selectedItem = selectedById.get(asset.id);
      const deferredItem = deferredById.get(asset.id);
      const plannedItem = selectedItem || deferredItem;
      const action = asset.score.action;
      const status = selectedItem
        ? "selected"
        : deferredItem
          ? "deferred"
          : "no-cost";

      return {
        asset,
        action,
        cost: plannedItem?.cost || 0,
        rank: asset.rank,
        reasoning: asset.reasoning,
        status,
      };
    })
    .sort((left, right) => left.rank - right.rank);
}

export default function ActionPlan() {
  const [budget, setBudget] = useState(100000000);
  const [debouncedBudget, setDebouncedBudget] = useState(budget);
  const [activeTab, setActiveTab] = useState("Replace");
  const [expandedAssetId, setExpandedAssetId] = useState();

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedBudget(budget);
    }, 400);

    return () => window.clearTimeout(timeoutId);
  }, [budget]);

  const { data: plan, isFetching: isPlanLoading, isError, error, refetch } = useQuery({
    queryKey: ["plan", debouncedBudget],
    queryFn: () => getPlan(debouncedBudget),
    placeholderData: (previousData) => previousData,
  });

  const planItems = useMemo(() => (plan ? createPlanItems(plan) : []), [plan]);
  const itemCounts = useMemo(
    () => ({
      All: planItems.length,
      Replace: planItems.filter((item) => item.action === "REPLACE").length,
      Maintain: planItems.filter((item) => item.action === "MAINTAIN").length,
      Monitor: planItems.filter((item) => item.action === "MONITOR").length,
      Deferred: planItems.filter((item) => item.status === "deferred").length,
    }),
    [planItems],
  );
  const visibleItems = planItems.filter((item) => {
    if (activeTab === "All") return true;
    if (activeTab === "Deferred") return item.status === "deferred";
    return item.action === activeTab.toUpperCase();
  });

  if (isError && !plan) {
    return <section className="panel"><h1>Could not load action plan</h1><p>{error.message}</p><button onClick={() => refetch()}>Retry</button></section>;
  }

  if (!plan) {
    return <ActionPlanSkeleton />;
  }

  const summary = plan.summary;
  const statusLabel = (item) => {
    if (item.status === "selected") return "Selected";
    if (item.status === "deferred") return "Deferred";
    return "No cost";
  };

  return (
    <>
      <div className="plan-header">
        <div>
          <h1>Budget action plan</h1>
          <p className="muted">
            {isPlanLoading ? "Updating plan\u2026" : "Prioritized by risk reduction."}
          </p>
        </div>
        <label className="budget-control">
          <span>Available budget</span>
          <strong>{formatCurrency(summary.budget ?? debouncedBudget)}</strong>
          <input
            type="range"
            min="0"
            max="250000000"
            step="1000000"
            value={budget}
            onChange={(event) => setBudget(+event.target.value)}
          />
        </label>
      </div>

      <section className="plan-kpis">
        <div className="plan-kpi">
          <span>Budget</span>
          <strong>{formatCurrency(budget)}</strong>
        </div>
        <div className="plan-kpi">
          <span>Used</span>
          <strong>{formatCurrency(summary.totalCost)}</strong>
        </div>
        <div className="plan-kpi">
          <span>Remaining</span>
          <strong>{formatCurrency(summary.remaining)}</strong>
        </div>
        <div className="plan-kpi">
          <span>Risk reduced</span>
          <strong>{summary.riskReduced}</strong>
        </div>
        <div className="plan-kpi replace">
          <span>Replace</span>
          <strong>{itemCounts.Replace}</strong>
        </div>
        <div className="plan-kpi maintain">
          <span>Maintain</span>
          <strong>{itemCounts.Maintain}</strong>
        </div>
        <div className="plan-kpi monitor">
          <span>Monitor</span>
          <strong>{itemCounts.Monitor}</strong>
        </div>
      </section>

      <div className="plan-tabs" role="tablist" aria-label="Plan categories">
        {tabs.map((tab) => {
          const label = tab === "Deferred" ? "Deferred (over budget)" : tab;

          return (
            <button
              className={activeTab === tab ? "active" : ""}
              key={tab}
              onClick={() => setActiveTab(tab)}
              role="tab"
              aria-selected={activeTab === tab}
            >
              {label} <span>{itemCounts[tab]}</span>
            </button>
          );
        })}
      </div>

      <section className="plan-card-grid">
        {visibleItems.map((item) => {
          const { asset } = item;
          const riskWidth = Math.min(100, Math.max(0, asset.score.riskScore));
          const isExpanded = expandedAssetId === asset.id;

          return (
            <article className="plan-card" key={asset.id}>
              <div className="plan-card-topline">
                <span className="rank">#{item.rank}</span>
                <div className="plan-card-badges">
                  <RiskBadge action={item.action} />
                  <span className={`status-badge ${item.status}`}>
                    {statusLabel(item)}
                  </span>
                </div>
              </div>
              <Link className="plan-card-link" to={`/inventory/${asset.id}`}>
                <h2>{asset.name}</h2>
                <p className="muted">
                  {asset.type.replaceAll("_", " ")}
                  {"\u00B7"} {asset.substation?.name || "No substation"}
                </p>
              </Link>
              <div className="risk-row">
                <span>Risk score</span>
                <strong>{asset.score.riskScore.toFixed(1)}</strong>
              </div>
              <div className="risk-progress" aria-label={`Risk score ${riskWidth}`}>
                <span style={{ width: `${riskWidth}%` }} />
              </div>
              <div className="cost-row">
                <span>Estimated cost</span>
                <strong title={formatCurrency(item.cost)}>
                  {item.status === "no-cost"
                    ? "No cost"
                    : formatCompactCurrency(item.cost)}
                </strong>
              </div>
              <button
                className="why-toggle"
                onClick={() =>
                  setExpandedAssetId(isExpanded ? undefined : asset.id)
                }
              >
                Why? {isExpanded ? "Hide" : "Show"}
              </button>
              {isExpanded && <p className="reasoning">{item.reasoning}</p>}
            </article>
          );
        })}
      </section>
      {!visibleItems.length && (
        <p className="muted">No assets in this category.</p>
      )}
    </>
  );
}
