import { PrismaClient } from "@prisma/client";
import { scoreAsset } from "../src/services/scoring.service.js";

const prisma = new PrismaClient();
const substations = [["North Gate", "Delhi", 220], ["Riverbank", "Pune", 132], ["Metro West", "Bengaluru", 220], ["Coastal Link", "Chennai", 110]];
const types = ["POWER_TRANSFORMER", "CIRCUIT_BREAKER", "SWITCHGEAR", "SURGE_ARRESTER", "PROTECTION_RELAY", "STATION_BATTERY"];
const profiles = {
  POWER_TRANSFORMER: { life: 40, interval: 12, cost: [24000000, 48000000], customers: [18000, 90000], notes: ["Oil sample and DGA test", "Bushing inspection", "Cooling system service"] },
  CIRCUIT_BREAKER: { life: 35, interval: 12, cost: [7000000, 18000000], customers: [7000, 45000], notes: ["Contact resistance test", "Mechanism lubrication", "Timing test"] },
  SWITCHGEAR: { life: 35, interval: 12, cost: [5000000, 14000000], customers: [5000, 35000], notes: ["Insulation resistance test", "Busbar inspection", "Panel cleaning and torque check"] },
  SURGE_ARRESTER: { life: 25, interval: 24, cost: [800000, 2800000], customers: [3000, 22000], notes: ["Leakage current measurement", "Visual inspection", "Earth connection test"] },
  PROTECTION_RELAY: { life: 20, interval: 24, cost: [250000, 900000], customers: [4000, 30000], notes: ["Secondary injection test", "Protection settings verification", "Trip circuit test"] },
  STATION_BATTERY: { life: 12, interval: 6, cost: [350000, 1600000], customers: [3000, 25000], notes: ["Battery capacity test", "Terminal cleaning", "Charger functional test"] },
};
const random = (seed) => ((seed * 9301 + 49297) % 233280) / 233280;
const daysAgo = (days) => new Date(Date.now() - days * 86400000);

async function main() {
  await prisma.maintenanceLog.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.substation.deleteMany();
  const sites = await Promise.all(substations.map(([name, location, voltageLevelKv]) => prisma.substation.create({ data: { name, location, voltageLevelKv } })));
  for (let index = 0; index < 50; index += 1) {
    const type = types[index % types.length];
    const profile = profiles[type];
    // Keep a useful, repeatable mix: 7 replace, 13 maintain, and 30 monitor candidates.
    const riskGroup = index < 7 ? "high" : index < 20 ? "medium" : "low";
    const band = riskGroup === "high" ? [1.2, 1.4] : riskGroup === "medium" ? [0.5, 1.0] : [0.05, 0.45];
    const ageRatio = band[0] + random(index + 11) * (band[1] - band[0]);
    const installDate = daysAgo(Math.round(ageRatio * profile.life * 365.25));
    const condition = riskGroup === "high" ? "CRITICAL" : riskGroup === "medium" ? "POOR" : "GOOD";
    const replacementCost = Math.round(profile.cost[0] + random(index + 31) * (profile.cost[1] - profile.cost[0]));
    const asset = await prisma.asset.create({ data: {
      name: `${type.replaceAll("_", " ")} ${String(index + 1).padStart(2, "0")}`,
      type, substationId: sites[index % sites.length].id, installDate, expectedLifeYears: profile.life, condition,
      criticality: riskGroup === "high" ? "HIGH" : riskGroup === "medium" ? "MEDIUM" : "LOW",
      customersServed: Math.round(profile.customers[0] + random(index + 47) * (profile.customers[1] - profile.customers[0])),
      hasBackup: riskGroup === "low", replacementCost,
      manufacturer: ["Hitachi Energy", "Siemens Energy", "GE Vernova", "Schneider Electric"][index % 4],
    } });
    const lastMonthsAgo = riskGroup === "high"
      ? profile.interval * (2.1 + random(index))
      : riskGroup === "medium"
        ? profile.interval * (0.75 + random(index) * 0.35)
        : 1 + (index % 3);
    const logCount = Math.min(4, Math.max(1, Math.floor((Date.now() - installDate) / (profile.interval * 30 * 86400000 * 1.4))));
    for (let logIndex = 0; logIndex < logCount; logIndex += 1) {
      const date = daysAgo(Math.round((lastMonthsAgo + logIndex * profile.interval * (0.85 + random(index + logIndex))) * 30.4));
      if (date < installDate) continue;
      await prisma.maintenanceLog.create({ data: { assetId: asset.id, date, type: ["INSPECTION", "TESTING", "REPAIR", "OVERHAUL"][logIndex % 4], notes: profile.notes[(index + logIndex) % profile.notes.length], cost: Math.round(replacementCost * (0.003 + random(index + logIndex) * 0.012)) } });
    }
  }
  const withLogs = await prisma.asset.findMany({ include: { maintenanceLogs: true } });
  const counts = { REPLACE: 0, MAINTAIN: 0, MONITOR: 0 };
  withLogs.forEach((asset) => { counts[scoreAsset(asset).action] += 1; });
  console.log(`Seeded ${withLogs.length} synthetic assets: REPLACE ${counts.REPLACE}, MAINTAIN ${counts.MAINTAIN}, MONITOR ${counts.MONITOR}`);
}

main().then(() => prisma.$disconnect()).catch(async (error) => { console.error(error); await prisma.$disconnect(); process.exit(1); });
