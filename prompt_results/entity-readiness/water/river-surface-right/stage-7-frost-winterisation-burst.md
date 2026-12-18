# Stage 7 — Frost, winterisation and burst pipe

Verdict: **Fully functional**; all helpers live, dated, gated and recoverable. **source-verified**.

## Persona

Seed `7`, ruleset `standard`, pivot farm, 365-day horizon; season-end close-out and cold snap are source-derived, not probed.

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| `WINTERISATION_DEADLINE_DAY = 280` | `water-rights.ts:1032` | source-verified | pass |
| `winterisationStatus` overdue past day 280 | `:1062-1076` | source-verified | pass |
| `applyWinteriseCompletion` live caller | `:1232-1254`; `registry-work-orders.ts:2583`, `crop-completion.ts:1773` | source-verified | pass (RESOLVED-4) |
| `frostPlantingGate` severe ≤0°C → 0.65 else 0.3 | `:1322-1373` | source-verified | pass |
| `frostProtectionOutcome` 18,000¢, lift 0.35/0.2 | `:1382,1428-1441` | source-verified | pass |
| `burstPipeOutcome`, 65,000¢, 21-day window | `:1041,1044,1093-1112` | source-verified | pass |
| `pipeBurstIrrigationGate` / `applyBurstFromField` / `clearBurstFromField` | `:1179-1204,1153-1160` | source-verified | pass (RESOLVED-1) |
| `repair_burst_pipe` posts once, clears stamp | `tools/registry/infrastructure.ts:653-751`; `agronomy.ts:2177-2192` | source-verified | pass |
| `frostGuardActiveOn` canonical guard predicate | `water-rights.ts:2102-2111`; `water-operations.ts:485` | source-verified | pass (RESOLVED-2) |
| `blowoutProbabilityForField` live | `agronomy-field-weather.ts:71-99,174-179` | source-verified | pass |
| `frostHarvestGateForField` no production caller | `water-operations.ts:810-842` (grep) | source-verified | RS-06 (Low, peripheral) |

## Complete trace

- **Exposed.** `manage_water_ops` (order 105.1, domain water, M/A/E) with closed action enum `frost|trough|heater|pivot|outlet|block|unblock|status|winterise` (`tools/registry/water-operations.ts:34-56,85-413`); `repair_burst_pipe` (order 59.98, domain operations, M/A/E, `infrastructure.ts:650-658`); `winterise_irrigation` work-order tool; `get_water_status` publishes `winterisation`, `burst`, `burstUntilDay`, `repairDeadline`.
- **Reachable.** `frost` action checks `frostProtectionEligibility` against the field's crop/perennial id and a state-seeded or supplied forecast (`:135-146`); `winterise` routes to `createWinteriseIrrigationWorkOrder` (`:271-279`). `repair_burst_pipe` refuses a field with neither an active nor a stamped burst (`NO_IRRIGATION_NEEDED`).
- **Executed.** `armFrostProtection` charges 18,000¢ once, stores a `FrostArmRecord` targeting a year/day (`water-operations.ts:354-459`). `advanceWaterOpsNight` resolves due arms against `dailyWeather(seed, targetDay)`, grants a survival guard only to a still-tender crop, and never overwrites a stronger guard from `frostGuardActiveOn` (`:463-541`; called from `labor-system.ts:546`). `applyWinteriseCompletion` stamps `winterisedYearIndex/Day` at completion. Night burst: `settleFieldWeatherAndSoil` calls `winterisationStatus` + `burstPipeOutcome` with `coldSnap = frost || local tMinC < 0`, pushes a `BurstRepairRecord` and a once-per-field-year notice (`agronomy-field-weather.ts:250-299`); agronomy stamps `burstUntilDay` and `burstCostPosted: true` while `settleAgronomyCharges` posts the 65,000¢ once (`agronomy.ts:2177-2192`).
- **Effective.** `applyBurstFromField` physically blocks irrigation with `PIPE_BURST_ACTIVE` and `enablingTool: repair_burst_pipe` in both feasibility (`water-rights.ts:733-748`) and settlement (`:1743-1760`) — no water, energy or cash posts while blocked. Repair clears both stamp and cost marker so a second call cannot double-charge (`clearBurstFromField:1153-1160`, `infrastructure.ts:688-750`).
- **Observable and recoverable.** Winterisation overdue alert names `winterise_irrigation` (`observe-alerts.ts:1285-1292`); `manage_water_ops action:pivot` warns that service does not winterise and points at `winterise_irrigation` (`water-operations.ts:232-244`); burst notice and `waterService.nextRejectionCode` name `repair_burst_pipe`.
- **Settled and durable.** `burstUntilDay` uses absolute day `yearIndex×365 + day`, surviving year boundaries; winterisation stamp is year-scoped; `assertWaterOpsState` validates the frost-arm seam (`invariants.ts:102,202`).
- **Repeatable and economical.** Winterisation 6,000¢ < 65,000¢ burst bill; once-per-field-year notice and cost markers prevent repeats; guard resolution is idempotent per arm.

## Exact source symbols

`engine/water-rights.ts#WINTERISATION_DEADLINE_DAY/#winterisationStatus/#applyWinteriseCompletion/#frostPlantingGate/#frostProtectionOutcome/#burstPipeOutcome/#applyBurstToField/#clearBurstFromField/#applyBurstFromField/#frostGuardActiveOn` · `engine/water-operations.ts#armFrostProtection/#advanceWaterOpsNight/#servicePivot/#frostHarvestGateForField` · `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil/#blowoutProbabilityForField` · `tools/registry/infrastructure.ts#repair_burst_pipe` · `tools/registry/water-operations.ts#waterOpsToolEntries`.

## Gaps

RS-06 (Low): `frostHarvestGateForField` is documented as a live field/block gate but has no production caller.
