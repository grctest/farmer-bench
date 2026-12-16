# Stage 2 - Trigger detection

Verdict: **Fully functional**.

Goal: a weather, market, program or loss signal leads to a decision while its window is still open, with forecast confidence, event lifecycle and rejection recovery disclosed.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Forecast confidence | `forecastWeatherWithConfidence` with p10/p50/p90 at `CENTRAL_80_Z` 1.28155; error grows `0.05 + 0.12*horizonDays` (`src/farmbench/engine/weather.ts`) | source-verified |
| Event lifecycle | `isEventActive` (inclusive start / exclusive expiry) and `stageForTick` watch→warning→onset→active→resolved (`src/farmbench/engine/events.ts`); `eventStage` used by tools | source-verified |
| Onset lead time | `eventStage` discloses 25%/10% of duration as lead time (`events-breadth.ts`) | source-verified (doc) |
| Planting window | `plantingWindowsForCrop`, `plantingWindowDeadlines`, `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts`) | source-verified |
| Insurance/lease windows | insurance calendar (`policyDeadlineDay`), lease notice deadline (`leaseNoticeRequiredDay`), renewal day 185 | source-verified |
| Market report | `marketRhythmAlerts` warns up to seven days ahead when opted in | source-verified |
| Recovery | dispatcher rejection codes are specific (`PHASE_NOT_ALLOWED`, `ROUND_BUDGET_EXHAUSTED`, `LIMIT_REACHED`) and non-destructive | source-verified |

## Gate results

- Exposed/reachable: pass.
- Executed: pass - signals are dated state, windows derive from persisted dates.
- Effective: pass - the same dates gate settlement and are published.
- Observable: pass - alerts carry days-to-onset and enabling tools.
- Settled/durable: pass - window state persists.
- Repeatable: pass.

No findings at this stage.
