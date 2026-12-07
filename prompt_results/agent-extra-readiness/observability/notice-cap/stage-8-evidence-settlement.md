# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that truncation and sorting stay honest, or is the mechanic cosmetic?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| notices are settlement-inert observation | Pass | read-only projection `observe-views.ts:3495-3542` | source-verified |
| cap/sort logic is deterministic | Pass | pure function of state and constants | source-verified |
| 365-day burst evidence | Not verified | no run executed | runtime |

## Stage trace

- Tool/schema: observation notices.
- Handler: pure projection.
- Engine mutation: none.
- Scheduler/Night caller: emitters run in ticks; the projection does not.
- Persisted state/invariants: notice ids unique.
- Observation/alert: cap and sort apply every build.
- Ledger/NAV: n/a.

**Stage verdict: not verifiable for the 365-day claim; the deterministic mechanics are source-verified.** Runtime was not re-probed.

