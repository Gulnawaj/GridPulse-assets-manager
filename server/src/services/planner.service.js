import { scoringConfig as c } from "../config/scoring.config.js";

export function makePlan(ranked, budget) {
  // Keep only assets that need work and calculate each intervention's value.
  const actionableAssets = ranked.filter(
    (item) => item.score.action !== "MONITOR",
  );
  const candidates = actionableAssets.map((item) => {
    const action = item.score.action;
    const isReplacement = action === "REPLACE";
    const cost = isReplacement
      ? item.asset.replacementCost
      : Math.round(item.asset.replacementCost * c.maintenanceCostRatio);

    // Estimate the risk reduction delivered by the selected action.
    const riskReduction = item.score.riskScore * c.riskReduction[action];
    const value = cost > 0 ? riskReduction / cost : Infinity;

    return { ...item, action, cost, riskReduction, value };
  });

  // Spend the budget on interventions with the best risk reduction per cost.
  candidates.sort((a, b) => b.value - a.value);

  // Start with a valid non-negative budget amount.
  let remaining = Math.max(0, Number(budget) || 0);
  const selected = [];
  const deferred = [];

  // Select affordable work in value order and defer the rest.
  for (const candidate of candidates) {
    if (candidate.cost <= remaining) {
      selected.push(candidate);
      remaining -= candidate.cost;
    } else {
      deferred.push(candidate);
    }
  }

  // Summarize the chosen work, total cost, and risk reduction.
  const planBudget = Math.max(0, Number(budget) || 0);
  const totalCost = selected.reduce((sum, item) => sum + item.cost, 0);
  const totalRiskReduction = selected.reduce(
    (sum, item) => sum + item.riskReduction,
    0,
  );

  return {
    selected,
    deferred,
    summary: {
      budget: planBudget,
      totalCost,
      riskReduced: +totalRiskReduction.toFixed(1),
      remaining,
    },
  };
}
