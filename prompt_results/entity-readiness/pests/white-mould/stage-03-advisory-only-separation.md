# Stage 3 — The advisory-only separation

## Scope

Verify from source which of `pestDegreeDayPressure`, `pestDailyGrowth`, `pestLossBand`, `projectResistanceTrajectory` and `pestTreatmentDecision` have production callers, and do not credit advisory helpers as working loss or resistance settlement. Confirm the live `white_mould` settlement authority and the separate Sclerotinia live path.

## Evidence matrix

| Helper | Classification | Production callers (`src/`, non-test) | Evidence |
|---|---|---|---|
| `pestDegreeDayPressure` (`pests.ts:1039`) | Advisory / observation (also the forecast path) | `observe-views.ts:4611` (field advisory `pestPressure`), `observe-alerts.ts:2499` (`pestForecastAlerts`), via `pestAdvisoryPressure` | source-verified |
| `pestAdvisoryPressure` (`pests.ts:1059`) | Advisory (scouting report) | `field-work-advisory.ts:171` (`pestEpidemiologyAdvice`) | source-verified |
| `pestDailyGrowth` (`pests.ts:1186`) | Advisory-only; **zero production callers** (tests only) | none | source-verified |
| `pestLossBand` (`pests.ts:1256`) | Live economics (threshold + settlement band) | `pests.ts:863` (`pestSettlementEconomics`), `pests.ts:1129` (`pestTreatmentDecision`) | source-verified |
| `projectResistanceTrajectory` (`pests.ts:1308`) | Advisory projection only | `observability.ts:3031` (`get_spray_stop_status` `resistanceTrajectory`) | source-verified |
| `pestTreatmentDecision` (`pests.ts:1097`) | Live decision (alerts, scouting, observation) | `pests.ts:808` (`pestObservationAlerts`), `observe-alerts.ts:4620`, `field-work-advisory.ts:184`, `info-economy.ts:825` | source-verified |
| `pestSettlementEconomics` (`pests.ts:852`) | Live harvest report + non-disease value factor; disease profiles delegate value loss to `diseaseSeverityYieldFactor` | `crop-completion-harvest.ts:1477`; `pests.ts:732` (`pestSettledValueFactor`) | source-verified |
| `sclerotiniaDiseasePressure` (`pests.ts:683`) | Live only for `dry_bean`/`sunflower` | `crop-completion-harvest.ts:336`, `observe-alerts.ts:1673/1687`, `quotes.ts` (`get_spray_stop_status` `sclerotiniaPressure`), `observe-views.ts` | source-verified |

## Trace

1. `white_mould` is a disease on soybean. Soybean is **not** a Sclerotinia host in this codebase (`sclerotiniaHostCropIds()` returns `dry_bean`/`sunflower`); its live path is the generic corn/soybean disease branch at `crop-completion-harvest.ts:1255-1285` and `crop-zone-commit.ts:625-650`.
2. `pestDegreeDayPressure` is reached only from read/observe paths (field advisory block and `pestForecastAlerts`); it changes no persisted state.
3. `pestDailyGrowth` has no production caller. It is a documented advisory helper, not a defect.
4. `pestLossBand` is live through `pestTreatmentDecision` (threshold) and `pestSettlementEconomics` (harvest report / non-disease value factor).
5. `projectResistanceTrajectory` is a hypothetical multi-season calculator surfaced only by `get_spray_stop_status`. The live resistance authority is `fieldMoaResistanceDetail` in `agronomy.ts`, which calls `resistanceFactorAfterSpray` on completed work orders. No audit might count the projection as settled resistance.
6. `pestObservationAlerts` (`pests.ts:749`) is the live threshold alert; `pestSettlementEconomics` is the harvest-report economics.

## Verdict

**Correct (source-verified).** The advisory/live split matches the intent: `pestDailyGrowth` is dead-by-design, `projectResistanceTrajectory` is advisory, and the live loss/resistance authority is `diseaseSeverityYieldFactor` (via `cropWeatherStress` infection pressure) and `fieldMoaResistanceDetail`. The one settlement nuance is that for disease profiles `pestSettlementEconomics.valueFactor` is deliberately not applied (the harvest branch computes `diseaseFactor` directly and forces `pestValueFactor = 1`), so the harvest report economics are informational for `white_mould`; this is the subject of F-04.

## No-open-finding notes

- `pestDailyGrowth` having zero callers is documented and expected.
- `projectResistanceTrajectory` being advisory-only is correct.
- `sclerotiniaDiseasePressure`/`sclerotiniaHarvestSettlement` are a separate live path for `dry_bean`/`sunflower` and do not apply to soybean white mould.
