# Stage 1: Illness onset

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Seeded Night roll | `labor-system.ts#rollWorkerIllness` (282-310) | source-verified | Guarded |
| Deterministic stream | `rngPhaseCoordinate(yearIndex, 'night', 'worker-illness', worker.id)` (294) | source-verified | Guarded |
| Duration draw | `rngPhaseCoordinate(..., 'worker-illness-duration', ...)` (298-304) | source-verified | Guarded |
| Bounded duration | `WORKER_ILLNESS_MIN_DAYS` 2 + floor(draw×3) → 2..4 (278-309) | source-verified | Guarded |
| No re-roll while ill | `if (worker.illness !== undefined) return undefined` (289) | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: no public onset tool; it is a Night engine roll.
- **Registration/availability**: runs inside the labour Night pass for each employed worker.
- **Handler**: `rollWorkerIllness` draws a uniform on the `labor` stream addressed by seed, day, year/phase coordinate and worker id.
- **Engine mutation**: sets `worker.illness = { daysRemaining }` when `draw < WORKER_ILLNESS_DAILY_RISK` (0.003).
- **Scheduler/Night caller**: `createLaborSystem` daily/Night cycle (call site 836-845).
- **Persisted state/invariants**: `WorkerIllnessState` persists on the worker seam; `assertStateInvariants` bounds `daysRemaining` to 1..4 (`invariants-foundation.ts:450-453`).
- **Observation/alert**: surfaced on worker status (`observe-views.ts:3112`).
- **Ledger/NAV**: no direct posting at onset.
- **Source symbol file:line**: `src/farmbench/engine/labor-system.ts:278-310,836-845`.
- **Evidence class**: source-verified.

For a fixed seed the draw is deterministic because the stream coordinate is derived only from seed, day, year/phase and worker id. Runtime not re-probed.
