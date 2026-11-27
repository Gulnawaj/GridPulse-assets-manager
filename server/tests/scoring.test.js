import { describe, it, expect } from "vitest";
import { scoreAsset } from "../src/services/scoring.service.js";
const base = {
  type: "POWER_TRANSFORMER",
  installDate: new Date("2010-01-01"),
  expectedLifeYears: 35,
  condition: "CRITICAL",
  criticality: "HIGH",
  customersServed: 80000,
  hasBackup: false,
  replacementCost: 40000000,
  maintenanceLogs: [],
};
describe("scoring", () => {
  it("keeps all normalized scores in range", () => {
    const s = scoreAsset(base, new Date("2025-01-01"));
    Object.values(s.breakdown).forEach((x) =>
      expect(x).toBeGreaterThanOrEqual(0),
    );
    Object.values(s.breakdown).forEach((x) => expect(x).toBeLessThanOrEqual(1));
  });
  it("scores an overdue critical asset for replacement", () => {
    const s = scoreAsset(base, new Date("2025-01-01"));
    expect(s.action).toBe("REPLACE");
    expect(s.riskScore).toBeGreaterThan(45);
  });
  it("scores a young, GOOD, recently maintained asset as low-risk MONITOR", () => {
    const score = scoreAsset({
      ...base,
      installDate: new Date("2024-01-01"),
      expectedLifeYears: 40,
      condition: "GOOD",
      criticality: "LOW",
      customersServed: 5000,
      hasBackup: true,
      replacementCost: 500000,
      maintenanceLogs: [{ date: new Date("2024-12-01") }],
    }, new Date("2025-01-01"));

    expect(score.riskScore).toBeLessThan(20);
    expect(score.action).toBe("MONITOR");
  });
  it("scores an old, CRITICAL, high-criticality asset without backup for replacement", () => {
    const score = scoreAsset({
      ...base,
      installDate: new Date("1970-01-01"),
      expectedLifeYears: 35,
      maintenanceLogs: [],
    }, new Date("2025-01-01"));

    expect(score.riskScore).toBeGreaterThan(70);
    expect(score.action).toBe("REPLACE");
  });
  it("uses one 0–100 scaling step: PoF 0.96 and CoF 0.92 produce risk 88.3", () => {
    const today = new Date("2025-01-01T00:00:00.000Z");
    const score = scoreAsset({
      ...base,
      installDate: new Date(today.valueOf() - 37.8 * 365.25 * 86400000),
      expectedLifeYears: 35,
      replacementCost: 23333333,
      customersServed: 100000,
      maintenanceLogs: [{ date: new Date("2023-01-01T00:00:00.000Z") }],
    }, today);

    expect(score.pof).toBeCloseTo(0.96, 8);
    expect(score.cof).toBeCloseTo(0.92, 8);
    expect(score.riskScore).toBe(88.3);
  });
  it("uses installation date when never maintained", () => {
    expect(
      scoreAsset(base, new Date("2012-01-01")).monthsSinceMaintenance,
    ).toBe(24);
  });
  it("never returns NaN, Infinity, or out-of-range risk for malformed edge inputs", () => {
    const score = scoreAsset({ ...base, installDate: new Date("2100-01-01"), expectedLifeYears: 0, maintenanceLogs: [], replacementCost: undefined, customersServed: undefined }, new Date("2025-01-01"));
    expect(Number.isFinite(score.riskScore)).toBe(true);
    expect(Number.isFinite(score.healthIndex)).toBe(true);
    expect(score.riskScore).toBeGreaterThanOrEqual(0);
    expect(score.riskScore).toBeLessThanOrEqual(100);
  });
  it("uses configured action thresholds exactly", () => {
    const maintain = scoreAsset({ ...base, condition: "FAIR", criticality: "LOW", installDate: new Date("2024-01-01"), expectedLifeYears: 40, customersServed: 0, hasBackup: true, replacementCost: 0 }, new Date("2025-01-01"));
    expect(["MONITOR", "MAINTAIN", "REPLACE"]).toContain(maintain.action);
    if (maintain.riskScore < 20) expect(maintain.action).toBe("MONITOR");
    if (maintain.riskScore >= 20 && maintain.riskScore < 45) expect(maintain.action).toBe("MAINTAIN");
  });
});
