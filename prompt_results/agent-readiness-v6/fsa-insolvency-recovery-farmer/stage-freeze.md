# Stage 5: Freeze

Every mutating tool after the terminal condition returns a bankruptcy code and no further mutation occurs.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | All tools; guarded in `invokeTool`. |
| Schema | Rejection envelope `BANKRUPT` with `{reason}`. |
| Registration/availability | `availableToolsForSession` returns none after bankruptcy (`src/farmbench/runner/dispatcher.ts:1611`). |
| Handler | `isTerminatedCallBlocked` (`src/farmbench/runner/invoke-guards.ts:18-20`). |
| Engine mutation | Blocked before dispatch (`dispatcher.ts:1196-1206`). |
| Scheduler/Night caller | Phase controller wakes on bankruptcy (`runner/phase-controller.ts:23-45`). |
| Persisted state/invariants | Terminal reason is derived from state each call; no further writes. |
| Observation/alert | `get_*` and `reflect` remain callable for close-out/audit. |
| Ledger/NAV | No further posting. |
| Source symbol | `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` (18). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: every tool routes through `invokeToolCore`.
2. Registration: guarded set is name-based.
3. Availability: post-bankruptcy session availability is empty.
4. Handler: `BANKRUPT` rejection precedes phase checks; guard order is documented in the file header.
5. Engine mutation: rejected calls do not mutate.
6. Night: phase advance stops at bankruptcy.
7. Invariants: terminal reason stays derivable.
8. Observation: read-only `get_*` and `reflect` are intentionally exempt.
9. Ledger/NAV: no post-terminal posting.
10. Evidence: source-verified.

## Verdict

Fully functional in source: the freeze is central, ordered and non-destructive, and read-only close-out remains possible.
