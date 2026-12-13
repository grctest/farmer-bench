# Stage 12: Failure modes and recovery

Verdict: **Functional**.

## Evidence matrix

| Forced guard | Rejection / consequence | Specific? | Non-destructive? | Next enabling tool | Source |
|---|---|---|---|---|---|
| 42-day lead not cleared | `MACHINE_NOT_DELIVERED` | yes | yes | wait | `machine-capability.ts:225-245` |
| Outside lifting window at buy/lease | `OUTSIDE_LIFTING_WINDOW` | yes | yes | order in-window | `machinery.ts:1011-1030` |
| Wrong crop scope | `CROP_SCOPE_MISMATCH` | yes | yes | harvest the right field | `machine-capability.ts:528-555` |
| Tier not certified | `TIER_NOT_QUALIFIED` | yes | yes | `manage_workforce` certify | `equipment-acquisition.ts:38-50` |
| No co-op contract | **Not a refusal**: settles at 0.8× fallback | no | n/a | sign a contract for a better price | `market-sale-paths.ts:655-658` |
| Full clamp | `BIN_FULL` only for bushel lots; **skipped for beet** | yes for grain, not root | stand intact | storage tools | `crop-completion-harvest.ts:448-500` |
| Clamp beyond 30 days / bad hold | `INVALID_CLAMP_HOLD_DAYS` | yes | yes | storage tool with a valid hold | `tools/registry/storage.ts:2798` |
| Clamp without frost protection | Frost loss 0.5%/degree capped 5% (consequence, disclosed) | n/a | n/a | protect the clamp | `crop-quality.ts:266-300` |
| Mud / frost | `TRAFFICABILITY`, `FROZEN_GROUND` pause, wear ×2.5/×1.6 | yes | yes | `manage_work_windows` | `registry-work-orders.ts:655-669` |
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
unchanged. No path mints cash, duplicates the asset, half-applies a lift or
strands a queued order. The two soft spots are BEET-01 (contract is a price
factor) and BEET-02 (the root clamp is not in the preflight).

## Gaps

- **BEET-01**, **BEET-02** (stages 10 and 6).
