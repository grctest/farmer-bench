# Stage 7 - Repair and parts

## Stage question

Does `repair_machine` quote through the engine helpers with the downtime/parts rules, express 1.5x, yard half-price requiring parts and a skilled worker, and NAV debited once?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `repair_machine` registered. |
| Reachable | Pass | source-verified | Cash/parts/worker gates actionable. |
| Executed | Pass | source-verified | Handler prices and schedules. |
| Effective | Pass | source-verified | Condition/resale update. |
| Observable & recoverable | Pass | source-verified | Quote + `readyTick`. |
| Settled & durable | Pass | source-verified | Idempotency key. |
| Repeatable & economical | Pass (technical) | source-verified | `applyIdempotentRepair`. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Downtime | `src/farmbench/engine/machinery.ts:994-1022` | source-verified | Confirmed |
| Parts 0/5/2 | `machinery.ts:980-986` | source-verified | Confirmed |
| Express 1.5x | `machinery.ts:977,1025-1037` | source-verified | Confirmed |
| Net NAV | `machinery.ts:1082-1090` | source-verified | Confirmed |
| Idempotent | `machinery.ts:2410-2485` | source-verified | Wired |

## Full trace

- Public tool: `repair_machine`.
- Engine mutation: `applyIdempotentRepair` -> `withRecomputedResale`.
- Scheduler/Night: `completeReadyRepairs`.
- Observation: quote, `partsStatus`.
- Ledger/NAV: one posting.

## Source-verified specifics

- Repair NAV gain uses the scoring haircut/hours basis.

## Gaps

- None material.
