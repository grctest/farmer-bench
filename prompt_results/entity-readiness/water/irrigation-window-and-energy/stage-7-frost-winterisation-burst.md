# Stage 7 — Frost, winterisation and burst pipe

**Prompt scope.** Verify `WINTERISATION_DEADLINE_DAY = 280`, `winterisationStatus`,
`applyWinteriseCompletion`, `frostPlantingGate`, `frostProtectionOutcome` (18,000¢; lift 0.35/0.2),
`burstPipeOutcome`, `BURST_PIPE_REPAIR_COST_CENTS = 65,000`, `BURST_REPAIR_WINDOW_DAYS = 21`,
`pipeBurstIrrigationGate`, `applyBurstToField` / `clearBurstFromField` and `repair_burst_pipe` are live,
dated and recoverable.

## Evidence matrix

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Constants | day 280; 65,000¢; 21 days; winterisation fee 6,000¢; frost protection 18,000¢ | `engine/water-rights.ts` | source-verified |
| Winterisation status | `winterised` only when stamped for the current crop year at or before today; `overdue = !winterised && day > 280` | `engine/water-rights.ts#winterisationStatus` | source-verified |
| Forest planting gate | tender crops only; forecast ≤ hardiness → gated; `failedStandRisk = 0.65` at ≤0 °C else `0.3`; needs explicit override | `engine/water-rights.ts#frostPlantingGate` | source-verified |
| Frost protection | `survivalFactor = min(1, 0.5 + (≤0 °C ? 0.35 : 0.2))`, cost 18,000¢; eligibility needs tender crop and forecast ≤ hardiness + 3 °C | `engine/water-rights.ts#frostProtectionOutcome`, `#frostProtectionEligibility` | source-verified |
| Night arm resolution | `advanceWaterOpsNight` resolves due arms against `dailyWeather.tMinC`, applies the outcome unless a stronger previous-night guard exists (`frostGuardActiveOn`) | `engine/water-operations.ts#advanceWaterOpsNight`, `water-rights.ts#frostGuardActiveOn` | source-verified |
| Burst outcome | fires only when `!winterised && overdue && coldSnap`; sets `burstUntilDay = absDay + 21` | `engine/water-rights.ts#burstPipeOutcome` | source-verified |
| Night stamp | `agronomy-field-weather.ts` (night, irrigated system, freeze) + `agronomy.ts` applies `applyBurstToField` and sets `burstCostPosted: true`, charge once via `agronomy-charges.ts#settleAgronomyCharges` (`postOnceKeyedLedgerEntry`) | source-verified |
| Physical gate | `checkIrrigationFeasibility` and `applyIrrigateCompletion` call `applyBurstFromField`, returning `PIPE_BURST_ACTIVE` with `enablingTool: repair_burst_pipe` | `engine/water-rights.ts` | source-verified |
| Repair | `repair_burst_pipe` clears stamp + cost marker via `clearBurstFromField`; posts `repairCostCents` only when `burstCostPosted !== true`; refuses `INSUFFICIENT_FUNDS` | `tools/registry/infrastructure.ts#...` | source-verified |
| Winterise tool | `winterise_irrigation` and `manage_water_ops action=winterise` create the order, charge 6,000¢ once (ALREADY_WINTERISED / ALREADY_BOOKED guards), stamp via `applyWinteriseCompletion` | `registry-work-orders.ts#createWinteriseIrrigationWorkOrder` | source-verified |
| Observation | `get_winterisation_status` (deadline, daysUntil, overdue, burstActive, enabling tool), `get_water_status.fields[].winterisation/burst`, `waterOpsAlerts`, observation alerts near the deadline | `infrastructure.ts`, `water.ts`, `observe-alerts.ts` | source-verified |
| Invariants | `burstUntilDay` and `burstCostPosted` on `PersistedFieldState`; `applyBurstToField` no-ops without a failed outcome | source-verified |

## Liveness notes

- `applyWinteriseCompletion` has two live callers (`registry-work-orders.ts` direct completion and
  `crop-completion.ts` scheduled completion) — the prompt's "integration-owned" doc note is stale and
  the function is live.
- `pipeBurstIrrigationGate` has **no caller** (IEW-07); `applyBurstFromField` is the actual gate used by
  feasibility and settlement.
- The burst is deterministic (not seeded) and fires only at Night when the field is unwinterised, past
  day 280 and the night freezes (`frost` or `tMinC < 0`).

## Result

**Pass** with one Low doc/export drift (IEW-07). All hazard values are dated, gated, charged once and
recoverable through explicit repair/winterisation tools. No runtime probe executed.
