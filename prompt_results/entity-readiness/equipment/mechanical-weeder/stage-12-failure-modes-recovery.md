# Stage 12: Failure modes and recovery

Verdict: **Functional**.

## Evidence matrix

| Forced guard | Rejection / consequence | Specific? | Non-destructive? | Next enabling tool | Source |
|---|---|---|---|---|---|
| Non-trafficable soil | `TRAFFICABILITY` at booking; `FROZEN_GROUND` pause; wear ×2.5/×1.6 | yes | yes | `manage_work_windows` / `install_tile` | `registry-work-orders.ts:655-669`; `machinery-system.ts:282-322` |
| Missing/underpowered tractor | `IMPLEMENT_INCOMPATIBLE` | yes | yes | `configure_machine` | `machine-capability.ts:556-585`, `:785-805` |
| Unqualified operator | `OPERATOR_EXHAUSTED` / specialty refusal | yes | yes | `manage_workforce` | `scheduler/index.ts#operatorQualifiedForOperation` |
| Dry tank | `FUEL_EMPTY`, `FUEL_RESERVE_INSUFFICIENT`, pause `machine refuel — tank dry` | yes | yes | `refuel` | `machine-capability.ts:290-305`; `registry-work-order-activation.ts:978-1020` |
| Grounded | `MACHINE_OUT_OF_SERVICE` + pause | yes | yes | `repair_machine` | `machine-capability.ts:187-198` |
| Overdue service | `DUE_SERVICE` | yes | yes | `schedule_maintenance` | `machine-capability.ts:261-273` |
| Cold start | `COLD_START_REFUSED` | yes | yes | `refuel` (winter diesel) | `machine-capability.ts:276-288` |
| Clean field | `WEED_PRESSURE_BELOW_THRESHOLD` | yes | yes | `scout_field` | `registry-work-order-activation.ts:910-921` |
| Large weeds | `WEED_TOO_LARGE_FOR_MECHANICAL` | yes | yes | `spray_field` | `registry-work-order-activation.ts:922-940`; `application-constraints.ts:936-946` |
| Hoe on broadcast / closed canopy / tight rows | `HOE_NON_ROW_CROP`, `CANOPY_CLOSED`, `ROW_SPACING_MISMATCH` | yes | yes | `spray_field`, `configure_machine` | `registry-work-order-activation.ts:843-900` |
| Rejected repair | `UNKNOWN_MACHINE`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH` | yes | yes | named tools | `machinery-repair.ts:90-350` |
| Rejected sale | `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` | yes | yes | `terminate_lease`, `release_lien`, cancel | `machinery.ts:1489-1530` |

| Trace element | Evidence |
|---|---|
| Invariants | `assertStateInvariants` on post-invoke state (`src/farmbench/runner/dispatcher.ts`). |
| Rollback | `invokeBatch` rolls back state and transcript on the first failure. |
| Idempotency | Content-hash call keys; once-keyed ledger/repair helpers. |
| Evidence class | source-verified. |

## Assessment

Each guard returns a specific code with an enabling tool and leaves state
unchanged. The wrong-tool completion is a deliberate consequence, not a hidden
failure: it raises the seedbank and books stand damage and a notice. No path
mints cash, duplicates the asset, half-applies a pass or strands a queued order.

## Gaps

None.
