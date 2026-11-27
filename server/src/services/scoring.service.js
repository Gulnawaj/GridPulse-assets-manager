import { scoringConfig as c } from "../config/scoring.config.js";
import { monthsBetween, yearsBetween } from "../utils/dates.js";

export function scoreAsset(asset, today = new Date()) {
  // Calculate how far through its expected life the asset is.
  const ageYears = Math.max(0, yearsBetween(asset.installDate, today) || 0);
  const expectedLifeYears = Math.max(1, Number(asset.expectedLifeYears) || 1);
  const ageRatio = ageYears / expectedLifeYears;
  const cappedAgeRatio = Math.min(ageRatio, c.maxAgeMultiplier);
  const ageScore = cappedAgeRatio / c.maxAgeMultiplier;

  // Find the newest maintenance record before measuring how overdue it is.
  const maintenanceLogs = [...(asset.maintenanceLogs || [])];
  const newestFirstLogs = maintenanceLogs.sort(
    (a, b) => new Date(b.date) - new Date(a.date),
  );
  const lastLog = newestFirstLogs[0];
  const maintenanceDate = lastLog?.date || asset.installDate;
  const monthsSinceMaintenance = monthsBetween(maintenanceDate, today);
  const interval = c.maintenanceIntervals[asset.type] || 12;

  // Convert the maintenance delay into a capped maintenance score.
  const maintenanceRatio = Math.max(0, monthsSinceMaintenance || 0) / interval;
  const cappedMaintenanceRatio = Math.min(
    maintenanceRatio,
    c.maxOverdueMultiplier,
  );
  const maintenanceScore = cappedMaintenanceRatio / c.maxOverdueMultiplier;

  // Look up the condition score, defaulting to FAIR when needed.
  const conditionScore = c.condition[asset.condition] ?? c.condition.FAIR;

  // Combine age, condition, and maintenance into probability of failure.
  const pof =
    c.pofWeights.age * ageScore +
    c.pofWeights.condition * conditionScore +
    c.pofWeights.maintenance * maintenanceScore;

  // Calculate the consequence of failure from service and replacement impact.
  const criticalityScore =
    c.criticality[asset.criticality] ?? c.criticality.MEDIUM;
  const customersScore = Math.min(
    (asset.customersServed || 0) / c.customersCap,
    1,
  );
  const backupScore = asset.hasBackup ? 0.3 : 1;
  const costScore = Math.min(
    (asset.replacementCost || 0) / c.replacementCostCap,
    1,
  );

  // Combine consequence inputs into consequence of failure.
  const cof =
    c.cofWeights.criticality * criticalityScore +
    c.cofWeights.customers * customersScore +
    c.cofWeights.backup * backupScore +
    c.cofWeights.cost * costScore;

  // Express the combined PoF and CoF as the displayed risk score.
  const unroundedRiskScore = pof * cof * 100;
  const riskScore = Math.min(
    100,
    Math.max(0, Math.round(unroundedRiskScore * 10) / 10),
  );
  const healthIndex = Math.min(100, Math.max(0, Math.round((1 - pof) * 100)));

  // Choose an action using the configured risk thresholds.
  const requiresReplacement =
    asset.condition === "CRITICAL" || riskScore >= c.actionThresholds.replace;
  const requiresMaintenance = riskScore >= c.actionThresholds.maintain;
  let action = "MONITOR";

  if (requiresReplacement) {
    action = "REPLACE";
  } else if (requiresMaintenance) {
    action = "MAINTAIN";
  }

  return {
    ageYears,
    monthsSinceMaintenance,
    interval,
    pof,
    cof,
    riskScore,
    healthIndex,
    action,
    breakdown: {
      ageScore,
      conditionScore,
      maintenanceScore,
      criticalityScore,
      customersScore,
      backupScore,
      costScore,
    },
  };
}
