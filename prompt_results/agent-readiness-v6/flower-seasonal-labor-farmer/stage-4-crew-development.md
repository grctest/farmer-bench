# Stage 4 — Crew development

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `train_worker`, `coach_worker`, `promote_worker`, `get_worker_performance`; trace `performanceScore`, `advanceWorkerPerformanceNight`, `moraleBand`, `resignationRisk`; skill gains change cutting quality or speed and morale has a live effect.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `laborTrainingToolEntries` (`src/farmbench/tools/registry/labor-training.ts:22`), `laborPerformanceToolEntries` (`labor-performance.ts:19`) | source-verified |
| Reachable | Yes | requires employed workers | source-visible |
| Executed | Yes | `performanceScore` (`src/farmbench/engine/worker-performance.ts:52`), `advanceWorkerPerformanceNight` (line 232) | source-verified |
| Effective | Partially (corrected) | `workerSkillFactor` (`workforce.ts:1127`) does **not** reach the flower cut charge - `crop-completion.ts:1601-1603` divides by `flowerCutHoursValueFactor`, and skill is applied only at `crop-completion-harvest.ts:1266`; `moraleBand` (`crew-morale.ts:6`) and `resignationRisk` (`crew-morale.ts:13`) still read fatigue/pay |
| Observable/recoverable | Yes | `get_worker_performance` exposes the score |
| Settled/durable | Yes | Night advance persists performance |
| Repeatable/economical | Yes | training is a priced action with a persistent effect |

## Stage trace

- Tool/schema: training/coaching/promotion/performance tools.
- Handler: labour training and performance entries → `trainWorker` (`src/farmbench/engine/labour-management.ts`).
- Engine mutation: worker skill, performance, morale inputs.
- Scheduler/Night: `advanceWorkerPerformanceNight` in the Night labour pass.
- Persisted state/invariants: worker seam validated by invariant hub.
- Observation/alert: performance view; resignation risk.
- Ledger/NAV: training cost posted.

## Notes

**Correction (enhancement pass, source-verified):** the flower cut labour line divides by `flowerCutHoursValueFactor(bookedHours)` (`crop-completion.ts:1527-1529`, `1601-1603`), and booked hours come from `FLOWER_CUT_HOURS_PER_ACRE` (`labor.ts:193-197`). Neither depends on the bound hand's skill: `workerSkillFactor` is applied only in the general harvest settlement (`crop-completion-harvest.ts:1266`). A better-skilled cutter therefore does not lower the flower cut charge in current source; training still moves performance/morale, but the cutting-speed link claimed here is absent.

**Result: partially functional (corrected).**
