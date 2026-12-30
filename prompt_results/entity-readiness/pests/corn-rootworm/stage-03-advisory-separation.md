# Stage 3 — The advisory-only trap

## Scope

Classify the production callers of `pestDegreeDayPressure`, `pestDailyGrowth`, `pestLossBand`, `projectResistanceTrajectory` and `pestTreatmentDecision`; confirm `pestLossBand` settles via `pestSettlementEconomics`, `pestTreatmentDecision` drives the threshold alert, and `pestDailyGrowth`/`projectResistanceTrajectory` remain advisory-only. For `corn_rootworm` the live pressure is `advancePestPressure`, not the degree-day helper.

## Evidence matrix

| Symbol | Production callers (excluding tests) | Classification | Evidence |
|---|---|---|---|
| `pestDegreeDayPressure` | `pests.ts:1070` (`pestAdvisoryPressure`), `field-work-advisory.ts:240` (forecast), `observe-alerts.ts:2499` (forecast alert), `observe-views.ts:4611` (advisory band) | **advisory** (not settlement) | `source-verified` |
| `pestAdvisoryPressure` | `field-work-advisory.ts:171` only | advisory | `source-verified` |
| `pestDailyGrowth` | none in `src/` (listed in `scripts/unused-exports-baseline.json:125`) | **dead / advisory-only** | `source-verified` |
| `pestLossBand` | `pests.ts:863` (`pestSettlementEconomics`), `pests.ts:1129` (`pestTreatmentDecision`), `observe-views.ts:4615` (advisory band) | **live via settlement + advisory** | `source-verified` |
| `pestTreatmentDecision` | `pestObservationAlerts` (`pests.ts:808`), `field-work-advisory.ts:184`, `info-economy.ts:825` (`scout_field_visit`), `observe-alerts.ts:4620` | advisory + alert | `source-verified` |
| `projectResistanceTrajectory` | `observability.ts:3031` (`get_spray_stop_status` read) only | **advisory-only** | `source-verified` |
| `advancePestPressure` | `agronomy.ts:966` (`pestPressureComponents`) — live | **live pressure** | `source-verified` |
| `pestSettlementEconomics` | `crop-completion-harvest.ts:1477` — live settlement | **live** | `source-verified` |
| `pestSettledValueFactor` | `crop-completion-harvest.ts:1448`, `crop-zone-commit.ts:679` — live settlement | **live** | `source-verified` |
| `pestCropValueCentsPerAcre` | `pests.ts:804`, `field-work-advisory.ts:144`, `info-economy.ts:824`, `crop-completion-harvest.ts:1481`, `observe-alerts.ts:4616`, `observation.ts:8395` | live (catalog authority) | `source-verified` |

## Trace

1. Rootworm live pressure: `agronomy.ts:1688/1789` -> `fieldPestQuality` -> `pestPressureComponents` (`agronomy.ts:915`) -> `advancePestPressure` (`pests.ts:87`). It is not the degree-day helper.
2. Advisory degree-day read: `scout_field` -> `pestEpidemiologyAdvice` (`field-work-advisory.ts:116`) -> `pestAdvisoryPressure` (`pests.ts:1059`) -> `pestDegreeDayPressure` (`pests.ts:1039`); the block is tagged `advisoryOnly: true` (`field-work-advisory.ts:275`).
3. Settlement: `pestSettlementEconomics` (`pests.ts:852`) -> `pestLossBand` (`pests.ts:1256`) and books profile cost/efficacy.

## Verdict

**Correct (source-verified).** The advisory and live paths are separated as the prompt expects. `pestDailyGrowth` and `projectResistanceTrajectory` are advisory-only and are not credited as settlement here.

## Findings

- None open in this stage. (Documentation drift noted in F-01: `lat.md/precision-agronomy.md` states only `pestDegreeDayPressure` and `pestDailyGrowth` stay advisory, while `pestDegreeDayShare` is in fact used live through the `degreeDays` option on the whole-field path.)
