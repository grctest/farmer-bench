# Stage 12: Failure modes and recovery

Verdict: **Functional**.

## Evidence matrix

| Forced guard | Rejection / consequence | Specific? | Non-destructive? | Next enabling tool | Source |
|---|---|---|---|---|---|
| Seven-day lead not cleared | `MACHINE_NOT_DELIVERED` with availability | yes | yes | wait | `machine-capability.ts:225-245` |
| Order too late for the horizon | `LEAD_TIME_EXCEEDS_HORIZON` | yes | yes | earlier purchase | `machinery.ts:995-1010` |
| Out-of-scope crop | `CROP_SCOPE_MISMATCH` with crop and scope | yes | yes | `configure_machine` / correct field | `machine-capability.ts:528-555` |
| No stand / non-forage crop | `NO_FORAGE_STAND` / `UNKNOWN_PRODUCT` | yes | yes | plant a scoped crop | `forage.ts:415-474` |
| Already cut this year | `NO_FORAGE_STAND` | yes | yes | next season | `forage.ts:455-465` |
| Pending windrow on the field | `ALREADY_CONTAINED` | yes | yes | rake/bale first | `forage.ts:466-473` |
| Mud / frost | `TRAFFICABILITY`, `FROZEN_GROUND` pause, wear ×2.5/×1.6 | yes | yes | `manage_work_windows` | `registry-work-orders.ts:655-669`; `machinery-system.ts:282-322` |
| Full storage | `STORAGE_FULL`-family refusal at baling with `nextStorage` | yes | yes | free/target another storage | `forage.ts:992-1020` |
| Wet baling | `WET_BALING_COMBUSTION_RISK` | yes | yes | delay curing | `forage.ts:918-921` |
| Unqualified operator | `OPERATOR_EXHAUSTED` / specialty refusal | yes | yes | `manage_workforce` | `scheduler/index.ts#operatorQualifiedForOperation` |
| Dry tank | `FUEL_EMPTY`, `FUEL_RESERVE_INSUFFICIENT`, pause `machine refuel — tank dry` | yes | yes | `refuel` | `machine-capability.ts:290-305` |
| Grounded | `MACHINE_OUT_OF_SERVICE` + pause | yes | yes | `repair_machine` | `machine-capability.ts:187-198` |
| Overdue service | `DUE_SERVICE` | yes | yes | `schedule_maintenance` | `machine-capability.ts:261-273` |
| Cold start | `COLD_START_REFUSED` | yes | yes | `refuel` winter diesel | `machine-capability.ts:276-288` |
| Rejected repair / sale | specific codes before writes | yes | yes | named tools | `machinery-repair.ts:90-350`; `machinery.ts:1489-1530` |

| Trace element | Evidence |
|---|---|
| Invariants | `assertStateInvariants` on post-invoke state (`src/farmbench/runner/dispatcher.ts`). |
| Rollback | `invokeBatch` rolls back state and transcript on the first failure. |
| Idempotency | Content-hash call keys; once-keyed ledger/repair helpers. |
| Evidence class | source-verified. |

## Assessment

Each guard returns a specific code with an enabling tool and leaves state
unchanged; a failed bale emits a blocked notice instead of a zero-lot completion
(`forage.ts:1291-1323`, `isForageBaleBlockedResult`). No path mints cash,
duplicates the asset, half-applies a cut or strands a queued order.

## Gaps

None beyond FORAGE-01 (a full store is only reported at baling, stage 6).
