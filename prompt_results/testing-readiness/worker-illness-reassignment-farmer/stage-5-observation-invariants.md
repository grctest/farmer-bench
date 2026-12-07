# Stage 5: Observation and invariants

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Illness surfaced on status | `observe-views.ts` (3112) | source-verified | Guarded |
| Duration bounds | `invariants-foundation.ts` (450-453) | source-verified | Guarded |
| Worker seam cap | `FOUNDATION_BOUNDS` (`state-seams.md:27`) | source-verified | Guarded |
| Assignment notices | `scheduler/index.ts` (1290-1301) | source-verified | Guarded |
| Pause reason | `scheduler/index.ts` (808-817) | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: `get_workforce_status`/`get_task_queue` read paths.
- **Registration/availability**: read-only.
- **Handler**: observation projects the worker seam.
- **Engine mutation**: none.
- **Scheduler/Night caller**: notice emission during dispatch.
- **Persisted state/invariants**: `assertStateInvariants` rejects a non-integer or out-of-range `daysRemaining`; the worker collection is capped at 32.
- **Observation/alert**: `illness` field, pause reason, `WORK_ORDER_REASSIGNED`.
- **Ledger/NAV**: none.
- **Source symbol file:line**: `src/farmbench/engine/observe-views.ts:3112`; `src/farmbench/engine/state/invariants-foundation.ts:450-453`.
- **Evidence class**: source-verified.

Across the illness and recovery ticks the state remains valid: a duration of 1 is legal at the boundary (invariant allows 1..4), and the seam is omitted rather than set to undefined when cleared. Runtime not re-probed.
