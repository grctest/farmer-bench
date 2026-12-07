# Stage 7 - Repair and parts

## Stage question

Does `repair_machine` on the second ID quote through the engine helpers with the downtime/parts rules, express 1.5x, yard half-price requiring parts and a skilled worker, and NAV debited once against the correct truck?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `repair_machine` registered. |
| Reachable | Pass | source-verified | Gates actionable. |
| Executed | Pass | source-verified | Handler resolves by `machineId`. |
| Effective | Pass | source-verified | Condition/resale of that unit update. |
| Observable & recoverable | Pass | source-verified | Quote + `readyTick`. |
| Settled & durable | Pass | source-verified | Idempotency key per machine. |
| Repeatable & economical | Pass (technical) | source-verified | `applyIdempotentRepair`. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Downtime | `src/farmbench/engine/machinery.ts:994-1022` | source-verified | Confirmed |
| Parts 0/5/2 | `machinery.ts:980-986` | source-verified | Confirmed |
| Express 1.5x | `machinery.ts:977,1025-1037` | source-verified | Confirmed |
| Net NAV | `machinery.ts:1082-1090` | source-verified | Confirmed |
| Idempotent per machine | `machinery.ts:2410-2485` | source-verified | Wired |

## Full trace

- Public tool: `repair_machine {machineId}`.
- Engine mutation: `applyIdempotentRepair` -> `withRecomputedResale` on that machine.
- Ledger/NAV: one posting.

## Source-verified specifics

- The repair key includes the machine id, so repairing the second truck cannot settle the first.

## Gaps

- None material.
