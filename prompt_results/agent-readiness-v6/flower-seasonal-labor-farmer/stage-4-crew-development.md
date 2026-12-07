# Stage 4 — Crew development

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `train_worker`, `coach_worker`, `promote_worker`, `get_worker_performance`; trace `performanceScore`, `advanceWorkerPerformanceNight`, `moraleBand`, `resignationRisk`; skill gains change cutting quality or speed and morale has a live effect.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `laborTrainingToolEntries` (`src/farmbench/tools/registry/labor-training.ts:22`), `laborPerformanceToolEntries` (`labor-performance.ts:19`) | source-verified |
| Reachable | Yes | requires employed workers | source-visible |
| Executed | Yes | `performanceScore` (`src/farmbench/engine/worker-performance.ts:52`), `advanceWorkerPerformanceNight` (line 232) | source-verified |
| Effective | Yes | `workerSkillFactor` (`workforce.ts:1127`) divides the flower cut labour charge (`crop-completion.ts:1602`); `moraleBand` (`crew-morale.ts:6`) and `resignationRisk` (`crew-morale.ts:13`) read fatigue/pay |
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

Because the flower cut labour line divides by `bookedHoursFactor` derived from the bound hand (`crop-completion.ts:1529`, `1602`), a better-skilled cutter materially lowers the labour charge for the same cut. That is a live effect on the cut, not a roster-only display.

**Result: functional.**
