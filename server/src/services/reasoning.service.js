export function buildReasoning(asset, score, rank) {
  // Work out whether the maintenance interval has been exceeded.
  const overdue = Math.max(0, score.monthsSinceMaintenance - score.interval);
  const agePercentage = Math.round(
    (score.ageYears / asset.expectedLifeYears) * 100,
  );
  const customerCount = (asset.customersServed || 0).toLocaleString();
  const backupText = asset.hasBackup ? "with backup" : "with no backup";
  const overdueText = overdue ? ` (overdue by ${overdue} months)` : "";

  // Build a short plain-English explanation of the ranking and risk score.
  return `Rank #${rank} (${score.action}): ${Math.round(score.ageYears)} yrs old vs ${asset.expectedLifeYears} yr expected life (${agePercentage}%), condition ${asset.condition}, last maintained ${score.monthsSinceMaintenance} months ago${overdueText}, feeds ${customerCount} customers ${backupText}. PoF ${score.pof.toFixed(2)} x CoF ${score.cof.toFixed(2)} = Risk ${score.riskScore.toFixed(1)}.`;
}
