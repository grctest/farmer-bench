# Stage 4: Recovery

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Night decrement | `labor-system.ts` (691-698) | source-verified | Guarded |
| Clear at zero | `remaining <= 0 ? undefined` (694-697) | source-verified | Guarded |
| Availability restored | `labor.ts#workerAvailable` (452-463) | source-verified | Guarded |
| Same-Night re-onset | `labor-system.ts` (836-845) | source-verified | **Edge case (WI-1)** |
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

## WI-1

The decrement runs at lines 691-698 and the new-onset roll at 836-845 in the same per-worker iteration. If `daysRemaining` reaches 0 and the independent 0.3% draw also fires that Night, the hand can go straight from recovered to ill again without an available day. The absence stays bounded and persisted, so this is a Low continuity/observability edge, not a duplication or loss of an order.

Runtime not re-probed.
