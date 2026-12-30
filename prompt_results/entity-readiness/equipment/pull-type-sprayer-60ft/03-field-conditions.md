# 03 — Best and worst field and weather conditions

## Verdict

**Mostly functional (source-verified).** Trafficability, wind/drift, inversion,
rainfast, temperature, and mud/frozen/forced wear multipliers are live and
observable. The pollinator leg is coarse (global apiary, free unvalidated
notice) — PTS-60-07.

## Evidence matrix

| Gate | Source | Behaviour | Evidence |
|---|---|---|---|
| Trafficability refusal | `tools/work-window-gates.ts#workWindowBlock`, `engine/work-windows.ts#assessWorkWindow` | `verdict.code === 'TRAFFICABILITY'` → `PRECONDITION_FAILED` with enabling tool `install_tile` | source-verified |
| Weather run-day window | `engine/work-windows.ts` (smoke/lightning) | spray closed on lightning/smoke events | source-verified |
| High-wind drift refusal | `tools/registry/field-work.ts` `sprayDriftDecision(driftComplaintRisk(...))` → `PRECONDITION_FAILED / DRIFT_RISK_EXCEEDED` with `get_drift_risk` | live | source-verified |
| Wind speed label cut | `application-constraints.ts#checkApplicationLabel` (`WIND_SPEED`) / `DRIFT_OFF_TARGET` | strict blocks, standard records | source-verified |
| Inversion | `tools/work-order-label-checks.ts` (`inversion` when wind < 1.2 m/s, no rain, diurnal swing ≥ 12 °C) | `INVERSION` cut; blocks only in strict | source-verified |
| Rainfast | `hoursSinceRain` in label checks | `RAINFAST` cut | source-verified |
| Temperature band | `minTemperatureF`/`maxTemperatureF` on labels | `TEMPERATURE` cut | source-verified |
| Flowering + hives | `coloniesForaging = state.apiary.length > 0 && stage === 'flowering'` | `POLLINATOR` cut; blocks only in strict | source-verified (PTS-60-07) |
| Mud / frozen / forced wear | `machinery.ts#weatherWearMultiplier` | mud ×2.5, frozen ×1.6, forced ×1.5 (multiplicative on base) | source-verified |
| Wet-field pause after activation | `machinery-system.ts` `frozenPaused` for `soilTrafficabilityReason === 'frozen'` without override | order paused, notice `FROZEN_GROUND` | source-verified |
| Agent can see weather before commit | `observe-views.ts` field `windGate`/`driftBand`/`driftDecision`, forecast band; `buildObservation` weather series | wind, humidity, precipitation and leaf wetness are published | source-verified |
| Drift notice changes a decision | `spray_field` refuses on `DRIFT_RISK_EXCEEDED` before any booking | yes — the notice is a gate, not decoration | source-verified |

## Trace

`spray_field` → `workWindowBlock(state, fieldId, 'spray')` (uses cached Night
window + `field.trafficable`) → `sprayDriftDecision(driftComplaintRisk(state,
{windMs, windDirectionDeg}, cropId))` → refuses with
`PRECONDITION_FAILED` + inner `DRIFT_RISK_EXCEEDED` + `enablingTool:
get_drift_risk` → later `checkStandardSprayBlocks` evaluates all label reasons
(`WIND_SPEED`, `DRIFT_OFF_TARGET`, `INVERSION`, `RAINFAST`, `TEMPERATURE`,
`POLLINATOR`, …) via `applicationViolationReasons`; blocking set is
PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED (plus strict additions).

The Night machinery pass reads `workWeatherContext` and multiplies
`weatherWearMultiplier` into `applyMachineWear`; mud/frozen also add
`mudWorkHours` and `weatherWearDeltaPct` to the machine record and uplift fuel
through `terrainFuelUplift`.

## Findings

- **PTS-60-07 (Medium)** — `coloniesForaging` is `state.apiary.length > 0` (any
  hive anywhere), not hives near the field; the pollinator notification is free
  and unvalidated; standard mode only records a violation.

## Regression scenarios

- Positive: muddy field (`trafficable: false`) → `spray_field` refuses
  `PRECONDITION_FAILED`/`TRAFFICABILITY`, no work order; forcing with
  `trafficOverride` applies ×2.5 wear and +15% fuel.
- Negative: high wind toward a sensitive neighbour → `DRIFT_RISK_EXCEEDED` with
  `get_drift_risk` enabling tool and no chemical movement.

