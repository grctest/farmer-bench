# Stage 4: Recovery

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Night decrement | `labor-system.ts` (691-698) | source-verified | Guarded |
| Clear at zero | `remaining <= 0 ? undefined` (694-697) | source-verified | Guarded |
| Availability restored | `labor.ts#workerAvailable` (452-463) | source-verified | Guarded |
| Same-Night re-onset | `labor-system.ts` (835-845) + guard at `:289` | source-verified | Guarded (WI-1 invalidated: the roll sees the pre-decrement illness on `updated`) |
| Bounded duration | `invariants-foundation.ts` (450-453) | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: no public recovery tool; Night engine only.
- **Registration/availability**: the labour Night pass.
- **Handler**: decrements `daysRemaining` by one each Night and clears the illness at zero.
- **Engine mutation**: `worker.illness` becomes undefined when the last day elapses.
- **Scheduler/Night caller**: the same worker loop then evaluates the illness roll.
- **Persisted state/invariants**: the cleared seam is omitted canonically; invariants still bound any new value.
- **Observation/alert**: worker status stops reporting `illness`.
- **Ledger/NAV**: the hand becomes available for work again.
- **Source symbol file:line**: `src/farmbench/engine/labor-system.ts:691-698,836-845`.
- **Evidence class**: source-verified.

## WI-1 (invalidated in the enhancement pass)

The decrement runs at lines 691-698 and the new-onset roll at 835-845 in the same per-worker iteration, but the roll cannot fire for a worker recovering this Night: `rollWorkerIllness` returns early while `worker.illness !== undefined` (`labor-system.ts:289`), and the worker object it receives (`updated`, `:838`) is built by `updateWorkerDay` from the pre-decrement worker, which preserves the old illness (`labor.ts:186-190`). The hand is therefore available the next day; the absence stays bounded and persisted.

Runtime not re-probed.
