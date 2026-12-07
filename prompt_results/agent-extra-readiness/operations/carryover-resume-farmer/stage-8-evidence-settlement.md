# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the rules hold, or is it cosmetic?

**Verdict: Not verifiable at runtime; source-verified for structure.** Runtime **not re-probed** (no dispatcher probe authorized; bash not used).

| Trace field | Evidence |
|---|---|
| Tool/schema | n/a |
| Registration/availability | all carry-over paths are live from `createSchedulerSystem` and the scheduler tool group |
| Handler | `autoResumeDecision`, `overdueCancelDue`, `releaseStaleMachine` |
| Engine mutation | cancellations, priority bumps, operator rebinding, machine release |
| Scheduler/Night caller | Night pass `scheduler/index.ts:2134-2320` |
| Persisted state/invariants | paused age, bump budget, `stale`, ledger postings |
| Observation/alert | `CarryoverObservation`, `OVERDUE_ORDER`, `STALE_PAUSED_ORDER`, `WEATHER_WINDOW_CLOSED` |
| Ledger/NAV | sunk-cost posting only on `applyResumeCancel` |
| Source symbol | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Evidence class | source-verified; runtime not re-probed |

The rules are not cosmetic: they mutate order status, priority, bindings and (on the resume-cancel path) the ledger. But no executed fixed-seed year was available to observe an order crossing 21 days paused or overdue, so end-to-end behaviour is unverified.
