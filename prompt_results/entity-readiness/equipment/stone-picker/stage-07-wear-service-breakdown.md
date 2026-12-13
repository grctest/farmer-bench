# Stage 7: Wear, service and breakdown

Verdict: **Functional**, with finding **COLD-WEAR-VALUE** (brief says cold wear factor 2; source uses 4).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Wear authority | `src/farmbench/engine/machinery.ts#applyMachineWear` (`machinery.ts:301-331`): `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1 + overloadUplift))`; condition floors at 0 and `engineHours` increments. |
| Weather multiplier | `#weatherWearMultiplier` (`machinery.ts:218-241`): 2.5 mud, 1.6 frozen, ×1.5 forced. |
| Cold-season factor | `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:206`); `wearFactor = (freezing ? 4 : 0.5) × (1 + fuelQualityUpliftPct)` (`machinery-system.ts:453-456`). |
| Service interval | `#MACHINE_SERVICE_INTERVAL_HOURS` 100 and `#MACHINE_SERVICE_DISTANCE_KM` 500 (`machinery.ts:277`, `695`). |
| Service clock | `#machineHoursUntilService` (`machinery.ts:282-289`) counts from `lastServiceEngineHours`; `#machineServiceOverdue` also checks the odometer (`machinery.ts:783-791`). |
| Night service | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (`machinery-system.ts:2707-2838`): charges `machineMaintenanceCostCents` = 2% of machine value + 12,000¢, restores condition, resets hour and km clocks, or defers with `MAINTENANCE_DEFERRED` when cash is short. |
| Breakdown hazard | `#breakdownHazard` (`machinery.ts:342-352`): `min(0.25, 0.01 + 0.15 × (100−condition)/100 × min(1, hours/10))`; `#machineBreakdownProbability` (`machinery.ts:362-380`) layers neglect and cold uplift with a combined 0.6 cap. |
| Breakdown roll | `#rollBreakdown` (`machinery.ts:481-498`) on the `machinery` RNG stream; a breakdown sets `outOfService`, `readyTick` (2 days, 5 below 20 condition) and pauses the order. |
| Alert | `SERVICE_DUE` notice (`machinery-system.ts:2726-2748`), `MACHINE_GROUNDED` pause notice, `get_machinery_status` `hoursUntilService`/`dueInKm`. |
| Persisted state | `machine.condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `workshopJobId`, `mudWorkHours`, `weatherWearDeltaPct`. |
| Ledger / NAV | Routine service debits `repairs` / credits `cash`; condition writes recompute resale through `withRecomputedResale`. |
| Evidence class | source-verified. |

## Assessment

The picker wears on the same curve as every implement (it is a tractor-fed
machine, so `inRegime` is false and neglect uplift is zero, but weather and cold
factors still apply). Its hours clock starts null and becomes the worked hours
on the first pass, so the 100-hour service interval is reachable in one season
at 3 ac/h on enough acreage. Service is a real Night debit (2% of value +
12,000¢) that restores condition and resets both clocks. Breakdown probability
uses the published condition/hours hazard with a 0.6 combined cap, and a
breakdown pauses the stone-pick order.

## Finding: cold wear constant

The audit brief says the cold-season wear factor is 2 against 0.5 in season.
The source exports `COLD_WEAR_MULTIPLIER = 4` and uses it directly, so cold
work wears 8× the in-season factor, not 4×. Either the brief or the constant is
stale; the source value is the one the engine applies. No correctness claim is
made beyond that mismatch. See
[findings-and-fixes.md](findings-and-fixes.md#cold-wear-value-brief-says-cold-wearfactor-2-source-says-4).
