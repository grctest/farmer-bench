# Stage 4 — Decision reach

A gauge reading changes real scouting and intervention decisions through the public surface: the
0.72 multiplier scales the observation error that feeds pest/weed economics, and the moisture alias
scales irrigation advice. It is not merely a prettier prompt string.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Scouting band feeds observation | `scout_field_visit` computes `noiseMultiplier = max(0.15, sensor × subscription)` and passes it to `createScoutingRecord` (`info-economy.ts:646-672`) | source-verified |
| Band scales error | `scoutingObservation`: `standardDeviation = (absolute + |value| × relative) × multiplier`; values are `truth + normal(...)` (`src/farmbench/engine/scouting.ts:218-241`) | source-verified |
| Decision consumes observed values | treatment block reads `record.observation.values` and calls `pestTreatmentDecision` (`info-economy.ts:673-725`) | source-verified |
| Economic threshold | `pestTreatmentDecision` `src/farmbench/engine/pests.ts:963`, threshold from crop value per acre (`pestCropValueCentsPerAcre`, `pests.ts:600`) | source-verified |
| Second scouting path | pest advice in `field-work.ts:841-855` scales its own `noiseFor` by `scoutingSensorMultiplier` | source-verified |
| Irrigation decision | `sensorIrrigationAdvice` derives `errorMm` from `moistureNoiseMultiplier` and returns `advisedMm` (`sensor-irrigation.ts:197-220`) | source-verified |
| Weather truth excluded | `weatherSensorMultiplier` only counts `weather_station` (`info-sensors.ts:234-239`) | source-verified |
| Persisted decision record | scouting record appended to `info.scoutingHistory` and field `scoutingHistory` (`info-economy.ts:727-745`) | source-verified |

## Trace

- Public action: `scout_field_visit`, field pest advice, irrigation advice (`schedule_irrigation`
  path in `sensor-irrigation.ts`).
- Handler: `info-economy.ts:601-753`; `field-work.ts:826-855`.
- Engine mutation: appends scouting records; irrigation advice is a read.
- Scheduler/Night: none.
- Persisted state/invariants: scouting history bounded by `SCOUTING_HISTORY_LIMIT`
  (`scouting.ts:275-291`).
- Observation: `errorBand`, `precision`, and treatment `{treat, economicThreshold, currentPressure}`.
- Ledger/NAV: scouting visit cost and owner hours (`info-economy.ts:726-733`).
- Evidence: source-verified structural reach; the magnitude of the decision change is not
  re-probed (no runtime authorization in this batch).

## Findings

- **RG-01 (Medium, shared with stage 3):** the moisture decision path is inconsistent: the
  `scout_field_visit` moisture focus ignores the gauge while `sensorKindsForFocus` includes it and
  irrigation advice counts it. An agent cannot predict which moisture decision the purchased gauge
  sharpens.

## Verdict

**Fully functional for decision reach** in pest/weed/stand scouting and irrigation advice, with the
scope ambiguity RG-01. No finding blocks the reach itself.
