# Stage 7 — Frost, winterisation and burst pipe

## Result

**Functional and recoverable.** All hazard helpers are dated, persisted and have live callers.

## Evidence matrix

| Check | Source symbol | Verdict | Evidence |
|---|---|---|---|
| Deadline | `engine/water-rights.ts#WINTERISATION_DEADLINE_DAY` | pass | `280` |
| Cost | `#WINTERISATION_COST_CENTS` | pass | `6_000` |
| Winterisation status | `#winterisationStatus` | pass | `winterised = winterisedYearIndex === yearIndex && winterisedDay <= day`; `overdue = !winterised && day > 280` |
| Completion | `#applyWinteriseCompletion` | pass | live callers: `engine/crop-completion.ts:1778` and `tools/registry-work-orders.ts:2756` (doc drift in the prompt's caveat is refuted — it IS live) |
| Winterise tool | `tools/registry/field-work.ts` `winterise_irrigation` (order 15.15) → `registry-work-orders.ts#createWinteriseIrrigationWorkOrder` | pass | refuses `NO_IRRIGATION_SYSTEM`, `ALREADY_WINTERISED`, `ALREADY_BOOKED`, `INSUFFICIENT_FUNDS`; posts one `utilities`/`cash` 6,000 ¢ entry in both the direct and queued completion paths |
| Second winterise | same | pass | a non-terminal `winterise_irrigation` order blocks a second charge |
| Frost planting gate | `#frostPlantingGate` | pass | severe (`<= 0 °C`) → `failedStandRisk 0.65`, else `0.3`; `requiresOverride` unless `override: true` |
| Frost protection cost | `#FROST_PROTECTION_COST_CENTS` | pass | `18_000` |
| Frost protection outcome | `#frostProtectionOutcome` | pass | `lift = forecastMinC <= 0 ? 0.35 : 0.2`; `survivalFactor = min(1, 0.5 + lift)`; `costCents = 18_000` |
| Frost arming | `engine/water-operations.ts#armFrostProtection` | pass | charges 18,000 ¢, stores a dated `FrostArmRecord`; refuses `ALREADY_CONTAINED`, `CAPACITY_EXCEEDED` (4/night), `RECORD_CAP_EXCEEDED` (24), `INSUFFICIENT_FUNDS` |
| Frost night resolution | `#advanceWaterOpsNight` | pass | live callers `engine/labor-system.ts:578` and `engine/agronomy.ts:1294`; uses `frostGuardActiveOn` so a stronger previous-night guard is not overwritten |
| Frost guard predicate | `#frostGuardActiveOn` | pass | `guardOrdinal === yearIndex*365 + day − 1`; consumed by water operations, observe-views and the status tool |
| Burst outcome | `#burstPipeOutcome` | pass | failed only when `!winterised && overdue && coldSnap`; returns `repairCostCents: 65_000` and `burstUntilDay = absoluteDay + 21` |
| Burst constants | `#BURST_PIPE_REPAIR_COST_CENTS` / `#BURST_REPAIR_WINDOW_DAYS` | pass | `65_000` / `21` |
| Burst stamping | `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` → `agronomy.ts#applyBurstToField` | pass | Night-only; sets `burstUntilDay` and `burstCostPosted: true`; emits one `BURST_PIPE` notice per field-year |
| Burst bill | `engine/agronomy-charges.ts#settleAgronomyCharges` | pass | posts once per field-year via `burstIrrigationRepairOnceKey`; `repairs` debit / `cash` credit 65,000 ¢ |
| Burst gate | `#pipeBurstIrrigationGate` / `#applyBurstFromField` | pass | shared by `checkIrrigationFeasibility` and `applyIrrigateCompletion`; `PIPE_BURST_IRRIGATION_CODE = PIPE_BURST_ACTIVE` with `enablingTool: repair_burst_pipe` |
| Repair tool | `tools/registry/infrastructure.ts` `repair_burst_pipe` (order 59.98) | pass | `NO_IRRIGATION_NEEDED` when no stamp; reuses the Night-posted cost when `burstCostPosted`; `clearBurstFromField` removes both stamp and cost marker so a second call cannot charge twice |
| Winterisation readout | `get_winterisation_status` (59.97) | pass | deadline, days remaining, overdue, `burstActive`, `burstUntilDay`, `enablingTool` |
| Winterisation alert | `engine/observe-alerts.ts:1516` | pass | raises before the deadline (14-day window) and names the cost; gated on `hasIrrigationSystem` |
| `hasIrrigationSystem` | `#hasIrrigationSystem` | pass | true when `WR-<id>`/`WELL-<id>` exist or a pivot uniformity is tracked |

## Hazard loop

```
Night (agronomy-field-weather):
  hasIrrigationSystem && phase==night
  → winterisationStatus(yearIndex, day) → overdue when day > 280
  → burstPipeOutcome({ winterised, overdue, coldSnap: frost || tMinC < 0 })
  → BURST_PIPE notice + burstRepairs[] record
  → agronomy.ts applies applyBurstToField + burstCostPosted: true
  → settleAgronomyCharges posts 65,000¢ once (repairs/cash)
Next order: applyBurstFromField blocks with PIPE_BURST_ACTIVE until absoluteDay >= burstUntilDay
repair_burst_pipe: clears stamp; charges only when Night has not already posted
```

## Findings referenced

None open for this stage. (Doc drift in `lat.md` prose about `applyWinteriseCompletion` being
integration-owned is a note only; the code is live.)
