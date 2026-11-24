# Stage 7 — Profit (v4)

**Context improved (F-10 PARTIAL).** `docs/reference/scripted-year-baseline.json` enforces `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts`): seeds 2/3 profitable (+945,707c / +1,469,650c), seed 1 −478,835c. `lat.md/validity-evidence.md:11` still defers a higher calibrated floor to external cost/yield data.

**Still-open.** Fuel decisions are real — bulk tiers and shocks now change work-order fuel cost (F-02/F-03) and multi-order refuels no longer crash (F-01) — but on seed 1 the run stays unprofitable, and no fuel-only fix should claim otherwise. No NEW/regressed profit defect. Source-verified, runtime not re-probed for a full-year fuel-comparison run.

**Fix.** Keep pass criteria at "fuel decisions change cost and work throughput"; leave the profitability sign to external calibration.
