# Stage 7 — Profit (grain dry-down and moisture farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Not verifiable.**

## Evidence matrix

| Item | Current source / evidence | Evidence class |
|---|---|---|
| Reference-year profitability | Root `README.md`: scripted driver unprofitable on seeds 1–3 | committed-artifact |
| Dry-vs-wet economics | `drying.ts#dryGrainLot/#grainNightShrinkLoss/#mycotoxinRiskIndex`; `harvest-moisture.ts#moistureCoupledHarvestLossPct` | source-verified |
| Scoring / invariants | `scoring.ts#computeNav/#scoreFarmRun`; `state/invariants.ts#assertStateInvariants` | source-verified |
| Fixed-seed 365-day persona probe | Not executed | not re-probed |

## Complete trace

- **Technical support:** source-supported. Fuel, shrink, dockage and spoilage reach real postings; the three residual findings are Low disclosure/helper seams, not core-loop blockers.
- **Economic viability:** **not verifiable from source alone.** No fixed-seed 365-day dispatcher run; committed reference year unprofitable on seeds 1–3 (committed-artifact) does not prove persona profitability.
- **Repeatability:** a second wet/dry cycle cannot be confirmed without a probe; guard paths source-supported.
- **Terminal state:** terminal lot quantities, ledger, NAV and invariants source-present but not runtime-probed.

**Conclusion:** Technical support partially functional (Low seams); persona economics not verifiable. No claim of seed-1 or reference profitability.
