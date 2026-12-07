# Stage 3 — Payable window

Check the short (~3-day) payable window and whether it is the only horizon used.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `NEAR_TERM_DEADLINE_DAYS` (observe-views.ts:29) |
| Reachable | Pass | applied in `publishedDeadlines` (observe-views.ts:3472) |
| Executed | Not re-probed | — |
| Effective | Pass | only `state.obligations` + `state.scheduled` are filtered to `<= 3` days |
| Observable/recoverable | Pass | entries carry `enablingTool` |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | pure |

- It is **not** the only horizon: named deadlines add a 60-day window (stage 4) and cashFlow uses 14 days (observe-views.ts:3593).
- The 3-day filter keeps entries whose `daysUntil <= 3`, including negative values (see F05-1).
- Source symbol: `src/farmbench/engine/observe-views.ts#NEAR_TERM_DEADLINE_DAYS`.
- Evidence class: source-verified.
