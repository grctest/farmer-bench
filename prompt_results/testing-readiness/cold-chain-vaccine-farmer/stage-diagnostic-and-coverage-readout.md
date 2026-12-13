# Stage: diagnostic truth and coverage readouts

Design intent: `lat.md/livestock-systems.md#Preventive herd health` says
`get_herd_health_status` exposes the surface, `healthProgrammeCoverage` returns 100 when nothing
is scheduled, and the coverage "is the `coveragePct` consumed by
`lat.md/livestock-systems.md#Disease and health`". The prompt requires `runHealthDiagnostic` to
report degraded coverage from persisted state.

## What each read exposes (source-verified)

| Surface | Source | Exposes |
|---|---|---|
| `manage_herd_work action=status` | `src/farmbench/tools/registry/herd-work.ts` lines 223-238 | sessions, resistance, last product, `fridgeTempC`, `fridgeExcursions`, `vaccineEfficacy`, alert ids |
| `get_herd_status` | `src/farmbench/tools/registry/foundation.ts` lines 389-392, 491 | per herd: `fridge.tempC`, `fridge.excursions` (no efficacy) |
| `get_herd_health_status` | `src/farmbench/tools/registry/herd-health.ts` lines 134-164 | the herd's tasks, due tasks for that herd, `coveragePct: healthProgrammeCoverage(state)` |
| `run_herd_diagnostic` result | `herd-health-programme.ts` lines 403-411 | `result`, optional SCC data, `vaccineEfficacy`, `vaccineEffective` |
| herd record | `src/farmbench/engine/state/herd-state.ts#HealthTaskRecord` | `status`, `lastDoneYearIndex/Day`, `result` - no cold-chain field |

There is no persisted per-dose cold-chain verdict: `vaccineEffective` exists only in the tool
response. A later reader cannot distinguish "vaccinated successfully" from "cold-chain failed"
except by re-deriving efficacy from the fridge excursion count.

## Coverage arithmetic

`src/farmbench/engine/herd-health-programme.ts#healthProgrammeCoverage` (line 488) walks **every
herd**, counts each task, and counts it done when `status === 'complete'` and `!taskIsDue(...)`.
A vaccination that failed its cold-chain roll is `complete` with a fresh `lastDoneDay`, so it
counts as done for the full 365-day interval.

`src/farmbench/engine/livestock-disease.ts#programmeCoveragePct` (line 167) is the per-herd
equivalent. `advanceHerdDisease` uses `input.coveragePct ?? programmeCoveragePct(herd, input)`
(line 283), then `healthCoverageRiskFactor(coveragePct)` =
`1 - (coveragePct/100) * 0.5` (`src/farmbench/engine/livestock-health.ts` line 248).

Consequence: a failed cold-chain vaccination leaves the herd with
`vaccinationCoverageFor(...) = 0` immunity, but programme coverage `100` and therefore a **0.5x
disease-risk multiplier**, plus no re-vaccination window for a year.

## Readout inconsistencies

1. `get_herd_health_status` documents "Report one herd's ... programme coverage" but returns the
   farm-wide `healthProgrammeCoverage(state)`. The per-herd helper `programmeCoveragePct(herd,
   clock)` exists and is not used here. A herd with no tasks shows other herds' coverage.
2. A failed dose is presented as a normal completed task; `result` is the generic 0/1 draw, not
   the cold-chain outcome, and the notice does not mention it.

## Verdict

- Degraded efficacy is readable from persisted fridge state via `manage_herd_work status`:
  **PASS**.
- Coverage claim after a failed dose: **FINDING** (F1).
- Per-herd diagnostic truth: **PARTIAL** (F3, F4).
