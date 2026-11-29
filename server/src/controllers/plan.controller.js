// Builds prioritized maintenance plans and the dashboard risk summary.
import { prisma } from "../lib/prisma.js";
import {
  getCachedResponse,
  setCachedResponse,
} from "../lib/responseCache.js";
import { scoreAsset } from "../services/scoring.service.js";
import { buildReasoning } from "../services/reasoning.service.js";
import { makePlan } from "../services/planner.service.js";

const latestMaintenanceLog = {
  orderBy: { date: "desc" },
  take: 1,
  select: { date: true },
};
const scoredAssetSelect = {
  id: true,
  name: true,
  type: true,
  substationId: true,
  installDate: true,
  expectedLifeYears: true,
  condition: true,
  criticality: true,
  customersServed: true,
  hasBackup: true,
  replacementCost: true,
  manufacturer: true,
  substation: { select: { name: true } },
  maintenanceLogs: latestMaintenanceLog,
};

function rankAssets(assets) {
  const scoredAssets = assets.map((asset) => ({
    asset,
    score: scoreAsset(asset),
  }));
  const highestRiskFirst = scoredAssets.sort(
    (left, right) => right.score.riskScore - left.score.riskScore,
  );

  return highestRiskFirst.map((item, index) => ({
    ...item,
    rank: index + 1,
    reasoning: buildReasoning(item.asset, item.score, index + 1),
  }));
}

export async function getPlan(req, res) {
  const normalizedBudget = Math.max(0, Number(req.query.budget) || 0);
  const cacheKey = `plan:${normalizedBudget}`;
  const cachedPlan = getCachedResponse(cacheKey);

  if (cachedPlan) {
    return res.json(cachedPlan);
  }

  const assets = await prisma.asset.findMany({ select: scoredAssetSelect });
  const ranked = rankAssets(assets);
  const plan = makePlan(ranked, normalizedBudget);
  const rankedAssets = ranked.map((item) => ({
    ...item.asset,
    score: item.score,
    rank: item.rank,
    reasoning: item.reasoning,
  }));
  const response = { ranked: rankedAssets, ...plan };

  setCachedResponse(cacheKey, response);
  return res.json(response);
}

export async function dashboard(req, res) {
  const cacheKey = "dashboard:summary";
  const cachedSummary = getCachedResponse(cacheKey);

  if (cachedSummary) {
    return res.json(cachedSummary);
  }

  const assets = await prisma.asset.findMany({ select: scoredAssetSelect });
  const ranked = rankAssets(assets);
  const counts = { REPLACE: 0, MAINTAIN: 0, MONITOR: 0 };

  ranked.forEach(({ score }) => {
    counts[score.action]++;
  });

  const totalHealthIndex = ranked.reduce(
    (sum, item) => sum + item.score.healthIndex,
    0,
  );
  const averageHealthIndex = assets.length
    ? Math.round(totalHealthIndex / assets.length)
    : 0;
  const topRisks = ranked.slice(0, 5).map(({ asset, score }) => ({
    ...asset,
    score,
  }));
  const response = {
    totalAssets: assets.length,
    counts,
    averageHealthIndex,
    topRisks,
    riskDistribution: {
      replace: counts.REPLACE,
      maintain: counts.MAINTAIN,
      monitor: counts.MONITOR,
    },
  };

  setCachedResponse(cacheKey, response);
  return res.json(response);
}
