# Stages 4-6: waterlogging & trafficability, condition/maintenance/decay, yield & uniformity

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime
not re-probed.

## Stage 4 - Waterlogging and trafficability

| Helper | Behaviour | file:line | Evidence |
|---|---|---|---|
| `drainedWaterloggingFactor` | WFPS onset 0.55, full 0.8; drained share = effective/design; relieved = wfps - 0.05*share | tile-drainage.ts:293-330 | source-verified |
| `drainageTrafficabilityGain` | `min(0.25, 0.25*effective/design)`, 0 when not tiled | tile-drainage.ts:368-380 | source-verified |
| `pondDepthMmForField` | ponding reduced by trafficability gain | tile-drainage.ts:275 | source-verified |
| `contractorTileWaterloggingRelief` | drained minus undrained factor | tile-drainage.ts:254 | source-verified |

An undrained control field (`tileInstalled:false`) yields `reliefShare = 0`, so it stays
at the unrelieved waterlogging factor - the helper is monotonic in drainage. The gain is
persisted on the field by `drainageNightEffects` (`decayed.trafficabilityGain`,
tile-drainage.ts:783-786) and read by `tileReopensField` (line 420).

## Stage 5 - Condition, maintenance and decay

- `decayTileCondition` (tile-drainage.ts:602): `-0.015/yr`, floor 0.35, no-op if not
  tiled.
- `tileAnnualMaintenanceCents` = acres x 250 (tile-drainage.ts:661).
- `waterwayAnnualMaintenanceCents` = acres x waterwayFraction x 1,200
  (tile-drainage.ts:668).
- Night caller: `advanceDrainageNight` in automation.ts:305-328 calls
  `drainageNightEffects` with `years: clock.day === 1 ? 1 : 0` (decay once per year),
  and posts `annualMaintenanceCents` on day 1 (automation.ts:332-334).

A degraded grid drains less because `effectiveDrainageCoefficientMmPerDay` multiplies
by `tileCondition` (tile-drainage.ts:190,197) - the nominal design coefficient is never
returned for a degraded grid. Verified. TD-04 (maintenance/decay writers live at Night)
confirmed resolved.

## Stage 6 - Yield effect and uniformity

- `pivotUniformityFactor` (water-rights.ts:883): `>=85` -> 1; else `max(0.5, 0.55+pct/200)`.
- `walkPivotInspection` (water-rights.ts:904) reached via `inspect_pivot`
  (field-work.ts:487).
- `setVariableIrrigation`/`variableIrrigationFactor` (variable-irrigation.ts) - bounded
  0.5-1.5 multipliers, duplicate-zone rejection.
- `sensorIrrigationAdvice` (sensor-irrigation.ts) - seeded noisy reading, never publishes
  exact moisture.
- Live yield path is `soil.ts#waterStress`; `yield.ts#waterStressFactor` is advisory.

Drainage improves waterlogging stress which feeds `waterStress`, so a drained field can
carry a better stand. The exact yield delta is a runtime quantity, not measured here.

## Stage verdicts
- Stage 4: fully functional.
- Stage 5: fully functional.
- Stage 6: fully functional.
