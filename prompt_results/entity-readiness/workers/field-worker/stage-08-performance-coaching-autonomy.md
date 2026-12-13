# Stage 8 — Performance, coaching and autonomy

Coaching and warnings persist performance on the field worker's seam; performance feeds `workerSkillFactor` and the review score; `set_autonomy_policy` governs foreman review; ramp status and performance are distinct persisted concepts.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Tier | `workerPerformanceTier` (`worker-performance.ts:42-51`) |
| Coaching / warning | `coachWorker` (`139-167`), `warnWorker` (`170-195`) |
| Autonomy | `setAutonomyPolicy` (`198-245`), sole writer |
| Feeds skill | `workerSkillFactor` reads `performanceScore` (`workforce.ts:1174`) |
| Feeds review | `taskReviewScore` (`worker-performance.ts:86-106`) |
| Ramp vs performance | ramp is derived from `hiredDay`/`skill` (`labour-ramp.ts:33-64`); performance from `workerSeams` - separate stores |
| Recoverable | `reinstructTask` (`delegation.ts:627-683`), re-review releases withheld pay (`367-405`) |

## Trace

- Public action: `coach_worker`, `warn_worker`, `set_autonomy_policy`.
- Handler/engine: labor-performance.
- Engine mutation: `workerSeams`.
- Scheduler/Night: performance Night pass (`labor-system.ts:543`).
- Persisted state/invariants: `workerSeams`.
- Observation/alert: performance status.
- Ledger/NAV: withholding/release.
- Evidence: source-verified.

## Findings

None.

## Verdict

**Fully functional.**
