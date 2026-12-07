# Stage 12 - Failure modes and recovery

**Verdict: Partially functional.**

## Evidence matrix

| Guard | Result | Evidence |
| --- | --- | --- |
| Insufficient cash | Specific `INSUFFICIENT_CASH`, no state change | `structures.ts:339-342` (source-verified) |
| Duplicate build | `DUPLICATE_STRUCTURE`, no state change | `structures.ts:332-338` (source-verified) |
| Over-capacity entry | `COOLER_FULL` with capacity data, non-destructive | `infrastructure-assets.ts:500-513` (source-verified) |
| Failed cooler entry | `COOLING_REQUIRED`, non-destructive | `infrastructure-assets.ts:432-445` (source-verified) |
| Warm hold | **Cannot be forced** - no setpoint action (F-C4) | `infrastructure-assets.ts:614-615` (source-verified) |
| Power/weather damage | Weather writes structure condition; `coldStore` misapplied (F-C6) | `infrastructure-assets.ts:1685-1745` (source-verified) |
| Rejected cull sale | `QUALITY_REFUSED` -> cull channel | `flower-enterprise.ts:317-329` (source-verified) |
| Stale structure after disposal | **Ghost asset remains** (F-C9) | `structures.ts:254-285` (source-verified) |
| Cash mint / duplicate asset | No path found: ledger post and asset append are atomic in one handler; duplicate is refused | source-verified |
| Half-applied cooling | `holdFlowers` writes the lot atomically; no partial write observed | `storage.ts:1348-1372` (source-verified) |

## Trace

Each guard returns the original state plus a specific code. The two missing guards
(warm hold, disposal cleanup) are state-shape gaps rather than destructive paths.
