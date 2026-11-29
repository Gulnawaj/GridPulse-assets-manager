import { describe, it, expect } from "vitest";
import { makePlan } from "../src/services/planner.service.js";
const item = (id, action, risk, cost) => ({
  asset: { id, replacementCost: cost },
  score: { action, riskScore: risk },
});
describe("planner", () => {
  it("selects nothing with zero budget", () =>
    expect(makePlan([item("a", "REPLACE", 80, 100)], 0).selected).toHaveLength(
      0,
    ));
  it("prioritizes zero-cost risk reduction", () => {
    const plan = makePlan(
      [item("paid", "REPLACE", 100, 100), item("free", "REPLACE", 50, 0)],
      0,
    );

    expect(plan.selected.map((candidate) => candidate.asset.id)).toEqual(["free"]);
  });
  it("selects all affordable candidates and never duplicates action", () => {
    const p = makePlan(
      [item("a", "REPLACE", 80, 100), item("b", "MAINTAIN", 40, 100)],
      1000,
    );
    expect(p.selected).toHaveLength(2);
    expect(new Set(p.selected.map((x) => x.asset.id)).size).toBe(
      p.selected.length,
    );
  });
  it("keeps totals, deferred work, and the budget correct", () => {
    const plan = makePlan([item("a", "REPLACE", 90, 100), item("b", "MAINTAIN", 50, 1000), item("c", "REPLACE", 80, 100)], 150);
    expect(plan.summary.totalCost).toBeLessThanOrEqual(150);
    expect(plan.summary.totalCost + plan.summary.remaining).toBe(150);
    expect(plan.deferred.map((x) => x.asset.id)).toContain("c");
    expect(new Set([...plan.selected, ...plan.deferred].map((x) => x.asset.id)).size).toBe(3);
  });
});
