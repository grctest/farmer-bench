# Stage 6 - Wear, service and breakdown

## Stage question

Does service trigger at 100 h or 500 km independently for the second ID, does maintenance cost 2% + 12,000 c, is `breakdownHazard` capped at 0.6, and does a breakdown set `outOfService` on that unit alone (2 days, 5 if < 20) pausing only its orders while the first stays productive?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `schedule_maintenance`, `repair_machine`. |
| Reachable | Pass | source-verified | When due. |
| Executed | Pass | source-verified | Night pass per machine. |
| Effective | Pass | source-verified | `broken` set is keyed by machine id; only bound orders pause. |
| Observable & recoverable | Pass | source-verified | Status per unit. |
| Settled & durable | Pass | source-verified | Persisted per unit. |
| Repeatable & economical | Pass (technical) | source-verified | Deterministic per id. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| 100 h / 500 km | `src/farmbench/engine/machinery.ts:252,642,257,730` | source-verified | Confirmed |
| 2% + 12,000 c | `machinery.ts:253-254,267-273` | source-verified | Confirmed |
| Hazard + cap | `machinery.ts:317-327`; `machinery-system.ts:447` | source-verified | Wired |
| Readiness 2/5 | `machinery-system.ts:503-506` | source-verified | Wired |
| Only bound orders pause | `machinery-system.ts:559-573` | source-verified | Wired |

## Full trace

- The Night pass maps every machine; `broken` is a set of machine ids, and the order-pause loop checks whether the order's machine (or working implement) is in it.

## Source-verified specifics

- Because the set is per id, a breakdown on the second truck leaves first-truck orders active.

## Gaps

- None material.
