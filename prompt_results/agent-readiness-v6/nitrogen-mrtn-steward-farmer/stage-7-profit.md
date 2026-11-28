# Stage 7 — Profit (nitrogen-MRTN steward farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Not verifiable.**

## Evidence matrix

| Item | Current source / evidence | Evidence class |
|---|---|---|
| Reference-year profitability | Root `README.md`: scripted driver unprofitable on seeds 1–3 | committed-artifact |
| Right-rate/right-time economics | `fertilizer.ts#fertilizerNutrientApplication`, `nutrient-timing.ts#wetSpringRetention/#splitNitrogenEfficacy`, `crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified |
| Scoring / invariants | `scoring.ts#computeNav/#scoreFarmRun`; `state/invariants.ts#assertStateInvariants` | source-verified |
| Fixed-seed 365-day persona probe | Not executed | not re-probed |

## Complete trace

- **Technical support:** source-supported. Cost is charged per product/rate, over-application reduces margin, wet-spring/split-N and uptake/export effects reach quality and yield; mass balance is enforced. Residual seams V29-01/V29-03 are localized; no core-loop blocker source-verified.
- **Economic viability:** **not verifiable from source alone.** No fixed-seed 365-day dispatcher run; committed reference year unprofitable on seeds 1–3 (committed-artifact) does not prove persona profitability.
- **Repeatability:** a second application/harvest cycle cannot be confirmed without a probe; guard/rejection paths are source-supported.
- **Terminal state:** terminal nutrient mass balance, ledger, NAV and invariants are source-present but not runtime-probed.

**Conclusion:** Technical support partially functional (localized seams); persona economics not verifiable. No claim of seed-1 or reference profitability.
