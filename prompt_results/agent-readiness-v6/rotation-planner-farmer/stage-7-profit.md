# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Work-order costs | plant_field, harvest | createPlantingWorkOrder, harvest work orders | `postWorkOrderCosts` via scheduler | `runScheduler` | ledger postings | n/a | balanced cash | scheduler/index.ts:1691 | source-verified |
| Quality/yield to lot value | harvest completion | `settledLotPriceCents` | `harvestToInventory` -> graded lots | Completion | lot grade/value | n/a | dual-basis NAV | market-sale-paths.ts:205, scoring.ts:968 | source-verified |
| Four-season history and year boundary | end_day / year rollover | clock tools | `assertHistoryAndGradedLots`, `assertFarmPlanState` | fixed system order | bounded history | n/a | scoreFarmRun | invariants-extra.ts:1668,1750 | source-verified |
| Persona A/B | n/a | No diverse-vs-tight rotation A/B | n/a | n/a | n/a | n/a | committed reference unprofitable seeds 1–3 | README.md:3, v6-remediation.md:17 | committed-artifact |

## Complete source trace

Tight rotations change daily quality and (through field history) graded lot value; a second season is reachable and four-season history bounds are enforced. But diversity has no cash path of its own, the continuous-corn ceiling is unpriced at harvest, and no fixed-seed diverse-versus-tight A/B is published. Profitability for this persona is therefore not verifiable.

## Stage findings

- R-02/R-03: unpriced ceiling and advisory diversity; no persona A/B.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
