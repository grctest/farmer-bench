# Stage 6 — Settlement

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Irrigation completion, sale and read tools resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Irrigation requires rights/capacity; sale requires grade/delivery/lien gates. | src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility; src/farmbench/engine/lender.ts#lienSaleGuard | source-verified | Pass |
| Executed | `applyIrrigateCompletion` posts soil water, energy and right usage once; `settleCropNutrientsAtHarvest` exports nutrients. | src/farmbench/engine/water-rights.ts#applyIrrigateCompletion | source-verified | Pass |
| Effective | `etDeficitYieldFactor`/`WATER_STRESS_KY` consume persisted water, but the zoned effective depth is understated (F27-01) while charges stay full. | src/farmbench/engine/yield.ts#etDeficitYieldFactor / #WATER_STRESS_KY | source-verified | Partial |
| Observable / recoverable | Water/soil observations and sale opportunities published; no hidden moisture. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Energy/ledger postings balanced; right usage and NAV persist at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Repeatable settlement; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: settlement posts once, but the paid depth and effective crop water diverge when zones are used.

## Findings touching this stage

- **F27-01 (High)** distorts the water-to-yield conversion relative to charges.

See [findings-and-fixes.md](findings-and-fixes.md).
