# Stage 12: Failure modes and recovery

Verdict: **Functional**.

## Evidence matrix

| Forced guard | Rejection / consequence | Specific? | Non-destructive? | Next enabling tool | Source |
|---|---|---|---|---|---|
| Saturated / frozen ground | `TRAFFICABILITY` (order time) or `FROZEN_GROUND` pause; a completed pass still adds compaction with a notice | yes | yes (no mutation on refusal; pause keeps order) | `manage_work_windows`, `install_tile` | `registry-work-orders.ts:655-669`; `machinery-system.ts:282-322`, `:582-600` |
| Missing / underpowered power unit | `IMPLEMENT_INCOMPATIBLE` ("implement needs 75 hp…") | yes | yes | `configure_machine` / `buy_machine` | `machine-capability.ts:785-805`; `machinery.ts:949-975` |
| Dry tank | `FUEL_EMPTY` at activation; pause reason `machine refuel — tank dry`; no wear/hours on the dry tick | yes | yes | `refuel` | `machine-capability.ts:290-305`; `machinery-system.ts:521-528`, `:598-608` |
| Grounded machine (< 40) | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`) and a `MACHINE_GROUNDED` pause | yes | yes | `repair_machine`, `schedule_maintenance` | `machine-capability.ts:187-198`; `machinery-system.ts:390-404`, `:700-716` |
| Overdue service | `DUE_SERVICE` | yes | yes | `schedule_maintenance` | `machine-capability.ts:261-273` |
| Cold start | `COLD_START_REFUSED` (`summer diesel cannot start a cold machine`) | yes | yes | `refuel` (winter diesel) | `machine-capability.ts:276-288` |
| Field below stone ceiling | `BELOW_STONE_CEILING` with stone load and ceiling | yes | yes (nothing committed) | wait for a higher load or a different field | `registry-work-orders.ts:516-529` |
| Rejected repair quote | `UNKNOWN_MACHINE`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `OPERATOR_EXHAUSTED` before any write | yes | yes | `manage_workforce`, `order_parts`, `borrow_operating_line` | `machinery-repair.ts:90-350` |
| Rejected sale | `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` | yes | yes | `terminate_lease`, `release_lien`, cancel order | `machinery.ts:1489-1530` |
| Laid-up machine | `MACHINE_LAID_UP` | yes | yes | `unlay_machine` | `machine-capability.ts:171-186` |

| Trace element | Evidence |
|---|---|
| Invariant guard | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state in `src/farmbench/runner/dispatcher.ts`; a failed check rejects the replacement state. |
| Transaction boundary | `src/farmbench/runner/dispatcher.ts#invokeBatch` rolls back state and transcript together on the first failure. |
| Idempotency | Content-hash call keys plus `postOnceKeyedLedgerEntry` / `applyIdempotentRepair`. |
| Persisted state | No guard mutates on its refusal path; pauses persist `pausedReason`, `pausedDay`, `pausedYearIndex`. |
| Evidence class | source-verified. |

## Assessment

Every listed guard is specific and returns the input state unchanged (or a
pause record with the enabling tool named). No path mints cash, duplicates the
asset, half-applies a pass or strands a queued order: the dispatcher commits
only after the guard chain, and batch invocation rolls back atomically. The
one deliberate "consequence even on success" is the wet/frozen compaction at
completion, which is disclosed by notice rather than hidden.

## Gaps

None.
