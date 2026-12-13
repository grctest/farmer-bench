# Stage 3 - The advisory-only trap

Question: which named helpers are advisory-only, and is the aphid's live path the accumulator?

## Evidence matrix

| Helper | Production callers | Evidence | Class | Classification |
|---|---|---|---|---|
| `pestDegreeDayPressure` | observation/advice only (`src/farmbench/engine/observe-views.ts:2698`, `observe-alerts.ts:2073`, `field-work-advisory.ts:232`) | `pests.ts:905-923` | source-verified | advisory/observation |
| `pestDailyGrowth` | none outside `pests.ts` | `pests.ts:1062-1130` | source-verified | advisory-only |
| `pestLossBand` | `pestSettlementEconomics` (`pests.ts:719-746` -> `crop-completion-harvest.ts:1280`) and observations | `pests.ts:1132-1190` | source-verified | **live** via settlement economics |
| `projectResistanceTrajectory` | none outside `pests.ts` | `pests.ts:1192-1248` | source-verified | advisory-only |
| `pestTreatmentDecision` | `field-work-advisory.ts:176`, `info-economy.ts:711`, alert `pests.ts:684-688` | `pests.ts:963-1019` | source-verified | advisory decision |
| `pestAdvisoryPressure` | `field-work-advisory.ts:165` | `pests.ts:925-944` | source-verified | advisory |

## Trace

The same classification as corn rootworm: the degree-day band, daily growth and resistance projection never settle; the treatment decision informs scouting/advice and the alert; `pestLossBand` does have a settlement caller now through `pestSettlementEconomics`. The aphid's live pressure is `advancePestPressure` in the agronomy tick.

## Verdict

Advisory classification: **correctly labelled**.
