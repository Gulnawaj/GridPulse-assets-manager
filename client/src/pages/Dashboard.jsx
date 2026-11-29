// Shows the network's current risk summary and highest-risk assets.
import React, { lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { getSummary, getAssets } from "../api/client.js";
import AssetTable from "../components/AssetTable.jsx";
import Skeleton from "../components/Skeleton.jsx";
const RiskMatrix = lazy(() => import("../components/RiskMatrix.jsx"));

function DashboardSkeleton() {
  return (
    <>
      <Skeleton className="skeleton-title" />
      <div className="kpis">
        {[1, 2, 3, 4].map((item) => (
          <Skeleton className="skeleton-kpi" key={item} />
        ))}
      </div>
      <Skeleton className="skeleton-panel" />
      <Skeleton className="skeleton-panel" />
    </>
  );
}

export default function Dashboard() {
  const { data: summary, isError: isSummaryError, error: summaryError, refetch: refetchSummary } = useQuery({ queryKey: ["summary"], queryFn: getSummary });
  const { data: assets, isError: isAssetsError, error: assetsError, refetch: refetchAssets } = useQuery({ queryKey: ["assets", {}], queryFn: () => getAssets({}) });

  if ((isSummaryError && !summary) || (isAssetsError && !assets)) {
    const error = summaryError || assetsError;
    return <section className="panel"><h1>Could not load dashboard</h1><p>{error.message}</p><button onClick={() => { refetchSummary(); refetchAssets(); }}>Retry</button></section>;
  }

  if (!summary || !assets) {
    return <DashboardSkeleton />;
  }

  const highestRiskAssets = assets.slice(0, 5);

  return (
    <>
      <h1>Network risk overview</h1>
      <p className="muted">
        Prioritize intervention by probability {"\u00D7"} consequence of
        failure.
      </p>
      <section className="kpis">
        <div>
          Total assets<strong>{summary.totalAssets}</strong>
        </div>
        <div className="replace">
          Replace<strong>{summary.counts.REPLACE}</strong>
        </div>
        <div className="maintain">
          Maintain<strong>{summary.counts.MAINTAIN}</strong>
        </div>
        <div>
          Average health<strong>{summary.averageHealthIndex}%</strong>
        </div>
      </section>
      <section className="panel">
        <h2>Risk matrix</h2>
        <Suspense fallback={<Skeleton className="skeleton-panel" />}><RiskMatrix assets={assets} /></Suspense>
      </section>
      <section className="panel">
        <h2>Highest-risk assets</h2>
        <AssetTable assets={highestRiskAssets} />
      </section>
    </>
  );
}
