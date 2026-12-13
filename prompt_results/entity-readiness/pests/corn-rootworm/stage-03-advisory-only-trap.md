# Stage 3 - The advisory-only trap

Question: which named helpers are advisory-only, and is corn rootworm's live path the accumulator rather than the degree-day helper?

## Evidence matrix

| Helper | Production callers | Evidence | Class | Classification |
|---|---|---|---|---|
| `pestDegreeDayPressure` | observation-only: `src/farmbench/engine/observe-views.ts:2698` (harvest explain), `src/farmbench/engine/observe-alerts.ts:2073`; advisory forecast in `field-work-advisory.ts:232` | `pests.ts:905-923` | source-verified | advisory / observation, not settlement |
| `pestDailyGrowth` | none outside `pests.ts` | `pests.ts:1062-1130` | source-verified | advisory-only |
| `pestLossBand` | `pestSettlementEconomics` (`pests.ts:719-746`, called at `src/farmbench/engine/crop-completion-harvest.ts:1280`) and observations | `pests.ts:1132-1190` | source-verified | **live** via settlement economics (not advisory-only any more) |
| `projectResistanceTrajectory` | none outside `pests.ts` | `pests.ts:1192-1248` | source-verified | advisory-only |
| `pestTreatmentDecision` | advisory tools `field-work-advisory.ts:176`, `info-economy.ts:711`; alert `pests.ts:684-688` | `pests.ts:963-1019` | source-verified | advisory decision, not settlement |
| `pestAdvisoryPressure` | `field-work-advisory.ts:165` | `pests.ts:925-944` | source-verified | advisory |

## Trace

The advisory helpers are honestly advisory: `pestDegreeDayPressure` has no settlement caller, `pestDailyGrowth` and `projectResistanceTrajectory` have no production caller at all, and `pestTreatmentDecision` only informs scouting/advice and the threshold alert. `pestLossBand` is different from the prompt's older premise: it now has a live settlement caller through `pestSettlementEconomics`. For corn rootworm the live pressure is `advancePestPressure` inside `agronomy.ts#pestPressureComponents` (stage 4), exactly as the prompt's scope note says.

## Verdict

Advisory classification: **correctly labelled**, with the `pestLossBand` update noted.
