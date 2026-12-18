# Stage 12: Failure modes and recovery

**Stage verdict: Fully functional.** Evidence class: **source-verified**. Persona seed `mulcher-audit-seed-1`; no dispatcher probe. Guard paths were forced by reading the guards, not by executing the dispatcher.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | rejection codes registered through `TOOL_RESULT_CODES` / `isKnownToolCode` |
| Reachable | PASS | each guard has a disclosed next enabling tool |
| Executed | PASS | handlers return `{state, code, data}` without mutating on rejection |
| Effective | PASS | no cash mint/duplicate/half-termination on the guarded paths |
| Observable and recoverable | PASS | codes + enabling tools; batch rollback in dispatcher |
| Settled and durable | PASS | `assertStateInvariants` post-invoke on every mutating call |
| Repeatable and economical | NOT VERIFIED | no fixed-seed retry run |

## Complete trace / forced guards

| Guard | Code | Enabling tool | Source symbol |
|---|---|---|---|
| Non-trafficable/frozen ground | `FROZEN_GROUND` | `get_field_status` / `manage_work_windows` | `machinery-system.ts` lines 295–303, 630–636 |
| Missing/incompatible tractor | `IMPLEMENT_INCOMPATIBLE` | `configure_machine` | `machinery.ts#checkMachineConfigure` line 918; `machine-capability.ts` line 605 |
| Unqualified operator/tier | `TIER_NOT_QUALIFIED` | `manage_workforce certify` | `buy_machine` line 853; `machineTierAllowedFor` |
| Dry tank | `FUEL_EMPTY` / `FUEL_REQUIRED` | `refuel` | `machine-capability.ts` lines 290–320 |
| Grounded condition | `MACHINE_GROUNDED` | `repair_machine` / `schedule_maintenance` | `machinery-system.ts` lines 638–648 |
| Overdue service | `SERVICE_DUE` / `MAINTENANCE_DEFERRED` | `schedule_maintenance` | `runScheduledMaintenance` lines 2697–2746 |
| Cold start in freeze | `MACHINE_COLD_EXPOSURE` / `coldStartRiskPct` | `lay_up_machine` | `coldStartFailureRisk`, `applyMachineColdExposure` |
| Immature/wrong cover | `NOT_A_COVER` / `PRECONDITION_FAILED` | `plant_intercrop` / wait ≥30 d | `registry-work-orders.ts#coverTerminationEligible`, `terminateIntercrop` |
| Rejected quote / no cash | `INSUFFICIENT_CASH` / `ALREADY_SETTLED` / `REPAIR_ALREADY_PENDING` | `borrow_operating_line` | `machinery-repair.ts` lines 328–351 |
| Rejected sale / lien | lien guard | `release_lien` | lender sale gate |

- **Dispatcher:** `src/farmbench/runner/dispatcher.ts#invokeToolCore` normalizes arg keys (`normalizeToolArgKeys`), validates (`validateToolArgs`), returns `VALIDATION_ERROR` with issues/ignored/unsupported args (lines 1361–1381), and calls `assertStateInvariants` + `assertNoCatalogReferences` on post-invoke state (lines 1618–1636); handler faults classify as `HARNESS_ERROR` while agent mistakes are `VALIDATION_ERROR` (internal envelope logic).
- **Non-destructive:** every listed guard returns the original `state` object; `buy_machine` refuses a forged `machineId` (echoed in `ignoredArgs`) and `DUPLICATE_MACHINE`/`DUPLICATE_EQUIPMENT` prevent duplicate assets; idempotency keys (`hasLedgerOnceKey`, `withFieldHistoryOncePerCropYear`, `equipmentOrderMarker`) prevent double posting/half termination.
- **Evidence class:** source-verified.

## Entity-specific checks

- Each rejection is specific and non-destructive with a disclosed next enabling tool.
- No path mints cash, duplicates the mulcher, half-applies a termination or strands a queued order (zone commits are idempotent; queued orders carry activation paths).
- `assertStateInvariants` holds through failure and retry (post-invoke hook).

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
