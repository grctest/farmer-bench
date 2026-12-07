# Stage 11 - Failure modes and recovery

## Stage question

Are breakdown of one unit while the other runs, empty tank, overweight axle, GVW breach, out-of-exemption distance, spring frost axle limit, shared queue delay, muddy approach, cold-start refusal, missing parts and lien-blocked sale each specific and actionable; and does a rejected haul roll back cleanly?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Named codes. |
| Reachable | Pass | source-verified | Real-state failures. |
| Executed | Pass | source-verified | Rejections return unchanged state. |
| Effective | Pass | source-verified | `enablingTool` where recovery exists. |
| Observable & recoverable | Pass | source-verified | See matrix. |
| Settled & durable | Pass | source-verified | No write on rejection. |
| Repeatable & economical | Pass (technical) | source-verified | No crash path found. |

## Evidence matrix

| Failure | Code | Location | Recovery |
|---|---|---|---|
| One-unit breakdown | per-id pause | `machinery-system.ts:559-573` | `repair_machine` |
| Overweight | `PAYLOAD_EXCEEDED` | `crop-haul.ts:409-415` | smaller load |
| GVW | `GVW_BREACH` | `crop-haul.ts:417-428` | smaller load |
| Axle frost | `SPRING_FROST_AXLE_LIMIT` | `crop-haul.ts:430-446` | wait / smaller load |
| Out-of-exemption | CDL gate | `registry-work-order-activation.ts:558` | shorter route |
| Empty tank | dry pause | `machinery-system.ts:591-603` | `refuel` |
| Mud/frozen | `FROZEN_GROUND` | `machinery-system.ts:629-640` | reschedule |
| Cold start | risk 0.25 | `machinery.ts:1494` | winter fuel / lay-up |
| Missing parts | `partsStatus` | `machinery-system.ts:507` | wait / shop |
| Lien sale | `SALE_REQUIRES_LIEN_RELEASE` | `registry/machinery.ts:1478` | `release_lien` |

## Full trace

- Rejected calls return `{ state, code, data }` with the original state.
- The order-pause set is per machine id, so one unit's failure does not pause the other's orders.

## Source-verified specifics

- A breakdown on one truck leaves the other truck's bound orders active.

## Gaps

- No runtime probe.
