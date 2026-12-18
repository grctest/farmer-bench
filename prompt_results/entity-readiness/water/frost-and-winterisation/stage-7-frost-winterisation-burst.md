# Stage 7 — Frost, winterisation and burst pipe

Verdict: **Partially functional** [source-verified]. One cold-season hazard cycle is genuinely simulated end to end as real state: forecast-frost planting gate, priced protection guarded at Night, day-280 winterisation close-out, deterministic freeze-triggered burst, 65,000¢ bill, 21-day physical irrigation gate and repair recovery. FW-05 remains open (dead field-level harvest wrapper); FW-01/FW-06 are observability defects (stages 10).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `manage_water_ops` (`frost`, `winterise`, `status`), `winterise_irrigation`, `get_winterisation_status`, `repair_burst_pipe`, `irrigate_field`, `get_water_status` — each registered exactly once. |
| Reachable | Pass | Frost arm needs a tender standing/perennial crop and forecast ≤ hardiness+3; winterise needs a real irrigation system; repair needs a stamped field; all gate on cash. |
| Executed | Pass | `armFrostProtection` → `advanceWaterOpsNight` (Night caller `labor-system.ts:546`); `createWinteriseIrrigationWorkOrder` → `applyWinteriseCompletion`; Night burst stamp → `repair_burst_pipe`. |
| Effective | Pass | Frost guard reaches `crop-kill-gates`; winterisation stamp stands the burst check down; burst physically blocks both order-time and settlement irrigation. |
| Observable/recoverable | Partial | Deadline, window, enabling tools and notices are published; no proactive burst alert (FW-06) and dryland over-alert (FW-01). |
| Settled/durable | Pass | 18,000¢ at arm, 6,000¢ at winterise booking, 65,000¢ at Night burst or repair — each once; `burstCostPosted` prevents a second charge. |
| Repeatable/economical | Pass (static) | Guard cannot be overwritten weaker; second repair call no-ops; stamps year-scoped. |

## Complete trace

### Frost planting gate and priced protection

- **Public tool/action & schema**: `plant_field` (`frostOverride`/`frost_override`, `forecastMinC`/`forecast_min_c`); `manage_water_ops action:frost` (`targetDay`, `forecastMinC`, `fieldId`; hand-written `waterOpsInputSchema` at `tools/registry/water-operations.ts:46-56`).
- **Registration/availability**: `frostPlantingGate` called at `tools/registry-work-order-planting.ts:192`; `manage_water_ops` at `tools/registry/water-operations.ts:84-95`.
- **Handler**: `plantingFrostAssessment` uses **seeded** `dailyWeather(seed, clock.day).tMinC` and ignores a caller forecast that differs by >0.5 °C (`:177-206`); `manage_water_ops frost` uses `frostProtectionEligibility` (`:135-146`) with seeded forecast fallback.
- **Engine mutation**: `frostPlantingGate` (`water-rights.ts:1322-1373`): non-tender → ungated; forecast + buffer > hardiness → ungated; severe `≤0 °C` → `failedStandRisk 0.65`, else `0.3`; no override → `FROST_RISK` with `requiresOverride`. With override, `plantEffect.seedFrostGated`/`frostStandFailed` stamped (`registry-work-order-planting.ts:1576-1589`) and priced into seed quality at `crop-completion.ts:954`. `armFrostProtection` (`water-operations.ts:388-459`) charges `FROST_PROTECTION_COST_CENTS = 18,000`, refuses already-contained/`MAX_FROST_ARMS_PER_NIGHT = 4`/record cap/insufficient cash, stores a `FrostArmRecord` with stamped crop and forecast.
- **Night caller**: `advanceWaterOpsNight` (`water-operations.ts:463-541`, called from `labor-system.ts:546`) resolves due arms against actual `dailyWeather(seed, targetDay).tMinC` via `frostProtectionOutcome` (`:497-500`), stamps `frostGuardOrdinal`/`frostGuardSurvivalFactor` no weaker than an active guard (`:524-538`).
- **Persisted state/invariants**: `extendedSystems.waterOps.frostArms`, `field.frostGuardOrdinal`, `field.frostGuardSurvivalFactor`; `state/invariants.ts` calls `assertWaterOpsState` (`:202`).
- **Observation/alert**: `FROST_PROTECTION_RESULT` notice; `manage_water_ops status` publishes guards and capacity; `waterOpsAlerts` raises a high-severity due-arm alert (`water-operations.ts:1105-1116`).
- **Ledger/NAV settlement**: 18,000¢ `crop_protection` debit / cash credit at arm (`water-operations.ts:441-447` via `pay`); no charge at Night resolution.

### Winterisation

- **Public tool/action & schema**: `winterise_irrigation` (`field-work.ts:493`, order 15.15, phase `M/A/E`); `manage_water_ops action:winterise`; required field id via `stringArgAny`.
- **Handler**: `createWinteriseIrrigationWorkOrder` (`tools/registry-work-orders.ts:2448-2599`): `NO_IRRIGATION_SYSTEM` for dryland, `ALREADY_WINTERISED`/`ALREADY_CONTAINED` when stamped, `INSUFFICIENT_FUNDS` otherwise; posts 6,000¢ `utilities`/`cash`; either activates a bound work order or directly completes and calls `applyWinteriseCompletion`.
- **Engine mutation**: `applyWinteriseCompletion` (`water-rights.ts:1232-1254`) stamps `field.winterisedYearIndex`/`winterisedDay = completedClock`; queued completion reaches it via `crop-completion.ts:1772-1773`.
- **Persistence**: stamp is year-scoped; `winterisationStatus` treats only the current-year stamp with `winterisedDay <= day` as valid (`:1068-1075`).
- **Observation**: `get_winterisation_status` publishes `dueDay 280`, `daysUntil`, `overdue`, `enablingTool`; `get_water_status` per-field `winterisation`; observation advisory block `dueCount`/`deadlineDay`/`burstCostEstimateCents`/`freezeRiskTonight`.

### Burst pipe

- **Public tool/action & schema**: `repair_burst_pipe` (`tools/registry/infrastructure.ts:653`, phase `M/A/E`, keys `fieldId`/`field_id`); `get_winterisation_status` exposes `burstActive`, `burstUntilDay` and `enablingTool: repair_burst_pipe`.
- **Night caller**: `agronomy-field-weather.ts:250-298` — at Night, for fields with `hasIrrigationSystem`, computes `winterisationStatus` and `burstPipeOutcome({ winterised, overdue, coldSnap: frost || localWeather.tMinC < 0, day, yearIndex })`; on failure appends a `BurstRepairRecord` plus a once-per-field-year `BURST_PIPE` notice. `agronomy.ts:2180-2193` applies `applyBurstToField` and sets `burstCostPosted: true`; `agronomy-charges.ts#settleAgronomyCharges` posts the bill once behind `burstIrrigationRepairOnceKey(fieldId, yearIndex)`.
- **Physical gate**: `applyBurstFromField`/`pipeBurstIrrigationGate` (`water-rights.ts:1179-1204`) returns `PIPE_BURST_ACTIVE` with `burstUntilDay` and `enablingTool: repair_burst_pipe`; consumed at order time (`checkIrrigationFeasibility:733-748`) and at settlement (`applyIrrigateCompletion:1745-1760`, which posts no cash/soil/energy when blocked).
- **Repair**: `repair_burst_pipe` derives cost from `burstPipeOutcome` (65,000¢), checks `burstCostPosted`, skips the charge when Night already posted it, posts `repairs`/`cash` once otherwise, and calls `clearBurstFromField` (`:724-750`). `clearBurstFromField` (`:1153-1160`) removes both stamp and cost marker so a second call returns `NO_IRRIGATION_NEEDED` / cannot double-charge.
- **Observation**: `get_water_status` boolean `burst`, `burstUntilDay`, `repairDeadline`; `PIPE_BURST_ACTIVE` rejection sentence and enabling tool at `observe-alerts.ts:3314,3335`; **no alert** (FW-06).

## Constants (all source-verified)

| Constant | Value | Source |
|---|---|---|
| `WINTERISATION_DEADLINE_DAY` | 280 | `water-rights.ts:1032` |
| `WINTERISATION_COST_CENTS` | 6,000 | `:1038` |
| `BURST_PIPE_REPAIR_COST_CENTS` | 65,000 | `:1041` |
| `BURST_REPAIR_WINDOW_DAYS` | 21 | `:1044` |
| `FROST_PROTECTION_COST_CENTS` | 18,000 | `:1382` |
| `FROST_PROTECTION_FORECAST_BUFFER_C` | 3 | `:1406` |
| `FROST_TENDER_CROPS` | keys of `FROST_CROP_HARDINESS_C` | `:1297` |
| `MAX_FROST_ARMS_PER_NIGHT` | 4 | `water-operations.ts:76` |

## Notes

- `frostHarvestGateForField` (`water-operations.ts:810`) is a dead helper (FW-05); the underlying `frostHarvestGate` is live for annual stands (stage 6).
- `frostGuardActiveOn` is the canonical water/field-status predicate (`:2102`); the behaviorally identical inline check in `agronomy.ts:1864` is a Low maintenance drift.
- No runtime probe was performed: all of the above is source-derived wiring, not an observed dispatcher success.
