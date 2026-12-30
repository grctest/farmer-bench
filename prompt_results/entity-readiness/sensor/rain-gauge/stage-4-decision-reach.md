# Stage 4 — Decision reach

## Scope

A gauge reading changes at least one real scouting or intervention decision
through the public surface, not merely a prettier prompt string.

## Trace — where a rain gauge reading lands

| Public tool / action | Handler | What the gauge changes | Decision consequence |
|---|---|---|---|
| `scout_field_visit` (`action: scout_visit`) | `tools/registry/info-economy.ts` order 81 | `sensorNoiseMultiplier(info.sensors, ['field_sensor'], field.id, current)` for pest / weed / stand | Noisy `insects`/`disease`/`weedPressure` values; `pestTreatmentDecision` computes `treat`, `economicThreshold`, `currentPressure`, `profileId`; the treatment flag is persisted on `field.scoutingHistory` and returned to the agent |
| `scout_field` (`action: scout`) | `tools/registry/field-work.ts` order 17.5 | `scoutingSensorMultiplier(infoNetwork?.sensors, 'pest', fieldId, current)` | Same pest scouting noise band used by the pest epidemiology / resistance readout |
| `schedule_irrigation` | `tools/registry/crop-animal-expansion.ts` order 146.5 | `sensorIrrigationAdvice(...)` → `moistureNoiseMultiplier` | `advisedMm` (and therefore the proposed irrigation work order depth) changes with the noise draw; `confidencePct` changes |
| `get_observation` field block | `engine/observe-views.ts` | same `sensorIrrigationAdvice` + `moistureSensorCoverage` | `irrigationAdvice.sensorDerived` / `sensorCount` exposes that the reading was sensor-informed |
| `create_strip_trial` | `tools/registry/info-economy.ts` | `sensorNoiseMultiplier(info.sensors, ['field_sensor'], field.id, current)` | `stripTrials` plot noise; a less noisy trial reaches the `high` confidence band sooner |
| `create_spray_work_order` completion | `engine/crop-operations.ts#applySpray...` | **not the gauge**: `hasRecentScouting` checks recency only (`application-constraints.ts#hasRecentScouting`) and `scoutingEfficacyFactor` returns 1 or 0.7 | A paid scouting visit changes settled spray efficacy (0.7 → 1.0); the gauge only sharpens the read, it does not enter this settlement factor |
| weather advice (`get_advice` weather topics) | `tools/registry/info-advice.ts` | none — `weatherSensorMultiplier` selects only `weather_station` | gauge cannot change weather advice |
| market advice | `tools/registry/info-advice.ts` | none — `marketSensorMultiplier` | gauge cannot change price advice |

Downstream consumers of the scouting record (`field.scoutingHistory`) that
therefore inherit gauge-sharpened pressure:

- `engine/pests.ts#pestIncidentAdvisory` (observation-only pest incident read);
- `engine/observe-alerts.ts` field decision projection;
- `engine/observe-views.ts#fieldDecisionProjection` scouting read;
- `tools/registry/field-work-resistance.ts` latest scouting evidence.

## Booleans / thresholds affected

- `pestTreatmentDecision` returns `treat: boolean` from the observed pressure
  against a profile-specific economic threshold. A 0.72 multiplier moves the
  draw toward hidden pressure, so the treat/no-treat call becomes more likely to
  match reality — a genuine intervention decision, not a text change.
- `sensorIrrigationAdvice.advisedMm` is the depth handed to
  `createIrrigateWorkOrder`, so the gauge changes how much water is proposed.
- `stripTrialEstimate` confidence bands depend on the trial's persisted noise
  multiplier.

## What is *not* reached

- No settlement formula consumes the gauge band. Pest loss settlement uses the
  hidden pressure / `pestSettlementEconomics`; irrigation settlement uses
  persisted soil water (`lat.md/precision-agronomy.md#Variable rate` and
  `water-rights.ts` note). The gauge's effect on outcomes is indirect and
  mediated by the agent's choices.
- The moisture focus in `scout_field_visit` ignores the gauge (RG-04), so
  buying a gauge for a moisture scouting plan has a different, unpublished
  value than for a pest plan.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Gauge reduces noise in pest/weed/stand `scout_field_visit` | source-verified | `info-economy.ts` order 81 (`sensorNoiseMultiplier(..., ['field_sensor'], ...)`) |
| Gauge precision changes the treatment boolean | source-verified | `scout_field_visit` → `pestTreatmentDecision` |
| Gauge changes `schedule_irrigation` `advisedMm` | source-verified | `info-economy`/`crop-animal-expansion.ts` order 146.5 → `sensorIrrigationAdvice` |
| Gauge changes strip-trial noise | source-verified | `info-economy.ts` create-strip-trial path |
| Gauge cannot change weather or market advice | source-verified | `#weatherSensorMultiplier`, `#marketSensorMultiplier` |
| Spray-efficacy settlement uses scouting recency, not gauge precision | source-verified | `application-constraints.ts#hasRecentScouting`, `#scoutingEfficacyFactor` |
| Moisture scouting path ignores the gauge | source-verified | `info-economy.ts` order 81 inline focus map (RG-04) |

## Status

**Partially functional** (source-verified). The gauge does reach real decisions
(treatment, irrigation depth, trial confidence), but it is advisory-only at
settlement, its mirrored `soil_moisture` kind lets it act as an irrigation
sensor, and the moisture scouting contradiction means the advertised capability
is inconsistent across paths. Not runtime-probed.
