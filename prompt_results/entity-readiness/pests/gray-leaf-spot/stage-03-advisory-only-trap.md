# Stage 3 - The advisory-only trap

Question: which named helpers are advisory-only, and does the disease's live path use persisted infection pressure?

## Evidence matrix

| Helper | Production callers | Evidence | Class | Classification |
|---|---|---|---|---|
| `pestDegreeDayPressure` | observation/advice only (`src/farmbench/engine/observe-views.ts:2698`, `observe-alerts.ts:2073`, `field-work-advisory.ts:232`) | `pests.ts:905-923` | source-verified | advisory/observation |
| `pestDailyGrowth` | none outside `pests.ts` | `pests.ts:1062-1130` | source-verified | advisory-only |
| `pestLossBand` | `pestSettlementEconomics` (`pests.ts:719-746` -> `crop-completion-harvest.ts:1280`) and observations | `pests.ts:1132-1190` | source-verified | **live** via settlement |
| `projectResistanceTrajectory` | none outside `pests.ts` | `pests.ts:1192-1248` | source-verified | advisory-only |
| `pestTreatmentDecision` | `field-work-advisory.ts:176`, `info-economy.ts:711`, alert `pests.ts:684-688` | `pests.ts:963-1019` | source-verified | advisory decision |
| `diseaseInfectionPressure` | `crop-zones.ts:1944-1966` (persisted to the stand) | `pests.ts:869-902` | source-verified | **live** |

## Trace

The degree-day band, daily growth and resistance projection are advisory-only. `diseaseInfectionPressure` is the exception among the named helpers: `cropWeatherStress` calls it and persists the result on the stand, which harvest later reads. `pestLossBand` gained a settlement caller through `pestSettlementEconomics`.

## Verdict

Advisory classification: **correctly labelled**.
