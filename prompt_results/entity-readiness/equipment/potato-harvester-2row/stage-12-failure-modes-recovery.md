# Stage 12: Failure modes and recovery

Verdict: **Functional**.

## Evidence matrix

| Forced guard | Rejection / consequence | Specific? | Non-destructive? | Next enabling tool | Source |
|---|---|---|---|---|---|
| 35-day lead not cleared | `MACHINE_NOT_DELIVERED` with availability | yes | yes | wait | `machine-capability.ts:225-245` |
| Too late for the horizon | `LEAD_TIME_EXCEEDS_HORIZON` | yes | yes | earlier order | `machinery.ts:995-1010` |
| Wrong crop scope | `CROP_SCOPE_MISMATCH` | yes | yes | harvest the right field | `machine-capability.ts:528-555` |
| Tier not certified | `TIER_NOT_QUALIFIED` | yes | yes | `manage_workforce` certify | `equipment-acquisition.ts:38-50` |
| Full store | `BIN_FULL` re-queue with `sell_grain`/`build_structure` for bushel lots; **skipped for potato** | yes for grain, not for cwt | stand intact | `sell_grain` / `build_structure` | `crop-completion-harvest.ts:448-500` |
| Mud / frost | `TRAFFICABILITY`, `FROZEN_GROUND` pause, wear ×2.5/×1.6 | yes | yes | `manage_work_windows` | `registry-work-orders.ts:655-669` |
| Stones | Priced dockage + seeded strike (consequence, not refusal) | n/a | n/a | stone pick / earlier lift | `crop-completion-harvest.ts:269-315`, `:690-710` |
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
unchanged; a full bushel bin re-queues the order with the stand intact. No path
mints cash, duplicates the asset, half-applies a lift or strands a queued order.
The exception is the cwt store: it is not checked before lifting (HARV-02), so a
full root store fails later rather than at the guard.

## Gaps

- **HARV-02** (stage 6) is the only guard-coverage gap.
