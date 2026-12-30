# Best and worst field conditions.

## Scope

Best is a trafficable, dry forage stand cut just before the premium window with a dry forecast for windrow curing; worst is mud, frost, a wet stand, rain on the windrow or a pass forced through a trafficability gate. Verify `weatherWearMultiplier` applies ×2.5 mud, ×1.6 frozen and ×1.5 forced, with cold-season wearFactor 4 against 0.5 in season. Confirm `machineGrounded` and `machineWorkRateFactor` (1 at condition ≥70, 0.8–0.9 at 40–69, grounded under 40) use persisted condition, and that trafficability, stand stage and forecast reach `buildObservation` before the agent commits.

## Evidence class and reference run

- Evidence class: **source-verified**. No runtime probe was run.
- Reference run if probed: seed `farmbench`, `standard` ruleset, canonical opening state, 365-day horizon.

## Verdict for this stage

**Fully functional (source-verified).** Every described field-condition multiplier, condition band and pre-commit observation is present and live.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Mud wear ×2.5 | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (`waterFraction >= MUD_WEAR_WATER_FRACTION` 0.85 → 2.5) | source-verified | Confirmed |
| Frozen wear ×1.6 | `#weatherWearMultiplier` (`freezing` or `temperatureC < FROZEN_WORK_TEMPERATURE_C` 2 → 1.6) | source-verified | Confirmed |
| Forced-work wear ×1.5 | `#weatherWearMultiplier` (`trafficOverride === true` multiplies base by 1.5) | source-verified | Confirmed (e.g. mud forced = 3.75) |
| Cold-season wearFactor 4 vs 0.5 | `src/farmbench/engine/machinery-system.ts` createMachinerySystem wearFactor `(freezing ? COLD_WEAR_MULTIPLIER : 0.5) * …`; `#COLD_WEAR_MULTIPLIER` = 4 | source-verified | Confirmed live on per-tick wear |
| Condition-based grounding | `src/farmbench/engine/machinery.ts#machineGrounded` (`condition < GROUNDED_CONDITION` 40) | source-verified | Grounded work paused and refused |
| Work-rate bands | `#machineWorkRateFactor`: 0 below 40; 1 at >=70; `0.8 + (condition-40)/30*0.1` → 0.80–0.90 in 40–69 | source-verified | Matches prompt |
| Trafficability gate | `src/farmbench/engine/soil.ts#isTrafficable` / `#soilTrafficabilityReason`; scheduler dispatch/resume requires `field.trafficable` unless `trafficOverride`; `workWindowGateForOrder` | source-verified | Frozen/wet ground blocks or pauses |
| Weather context sources | `machinery-system.ts#workWeatherContext` reads `soil.waterMm/fieldCapacityMm`, `soil.temperatureC` (fallback `weatherForRunDay`), `soilTrafficabilityReason` | source-verified | Persisted soil truth, not caller label |
| Observations before commit | `src/farmbench/engine/observe.ts#buildObservation` `FieldObservation` publishes `trafficable`, `trafficabilityReason`, `soilTemperatureC`, `weatherOutlook` (p10/p50/p90 via `publishedForecastBand`); forage block publishes `cutWindow`, `windrows` (rain risk), `earlyCutPremium`, `rainPriceFactor` | source-verified | Reachable through `get_field_status` before the mower is booked |
| Forecast/stand stage | `dailyWeather`, `projectForageWindrows#rainRiskDays`, `forageCutWindow` (3-day dry window) | source-verified | Pre-commit |

## Full trace

- Public tool: `get_field_status` (predicate: read-only), `manage_work_windows` (`read`), `manage_forage` `status`.
- Engine mutation: `createMachinerySystem` reads weather/soil each tick for wear/fuel arithmetic; no direct state mutation from observations.
- Scheduler: `workWindowGateForDispatch` → `workWindowGateForOrder` pauses with codes `LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`, `TRAFFICABILITY`; frozen ground pauses `frozen_ground`.
- Persisted: machine `condition`, `mudWorkHours`, `weatherWearDeltaPct`, `appliedWearMultiplier`.
- Observation/alert: `machine:mud:*` alerts in `observe-alerts.ts`, `MACHINE_GROUNDED`.

## Notes

- The prompt's "trafficable, dry forage stand cut just before the premium window" is an economic best case, not a code path; the source-verified mechanisms (dry cut window, early-cut factor 1.08, rain risk) are covered in stage 10.
- Best-case wet/rain consequences are consequential (quality and price drop), not refusals.
