# Stage 11: Failure modes and recovery

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all rejection codes emitted by registered handlers |
| Reachable | PASS | failures are state-derived; no caller-supplied shortcut |
| Executed | PASS | handlers return before mutation on refusal; guards fire pre-commit |
| Effective | PASS | non-destructive: no cash/hours/inventory consumed on rejection |
| Observable and recoverable | PASS | specific code + `enablingTool` on every path |
| Settled and durable | PASS | once-keys and invariants keep retries safe |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Trace / failure catalogue

| Failure | Rejection code | Actionable next tool | Source symbol |
|---|---|---|---|
| Breakdown / grounding | `MACHINE_OUT_OF_SERVICE` / `MACHINE_GROUNDED` | `repair_machine`, `activate_work_order` | `machine-capability.ts:185-196`; `machinery-system.ts:638-649` |
| Empty tank / low reserve | `FUEL_EMPTY` / `FUEL_RESERVE_LOW` | `refuel` | `machine-capability.ts:290-305`; `machinery.ts#fuelBurnAgainstReserve:1493` |
| Frozen / untrafficable field | `FROZEN_GROUND`, work paused | `get_field_status`, `manage_work_windows` | `machinery-system.ts:278-304,626-637` |
| Cold start with summer diesel | `COLD_START_REFUSED` | `refuel` (winter grade) | `machine-capability.ts:270-289` |
| Overdue/stale calibration | `CALIBRATION_NOT_APPLICABLE`, overdue debit | `calibrate_equipment` | `machinery-logistics.ts:148-163`; `crop-completion.ts:931` |
| Missing parts / skill | `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL` | `manage_shop`, `train_worker` | `machinery-repair.ts:248-286,179-186` |
| Liened sale | `SALE_REQUIRES_LIEN_RELEASE` | `release_lien`, `pay_off_lien` | `machinery.ts:1489-1503`; `machinery-auction.ts:192-207` |
| Rejected configure / over-tier | `IMPLEMENT_INCOMPATIBLE` | `configure_machine`, `buy_machine` | `machinery-configure.ts:380-386`; `machinery.ts#checkMachineConfigure:918-926` |
| Failed auction reserve | `not_sold`, `NEEDS_RELIST` | `relist_machine_auction` | `machinery-auction.ts:234-290` |

A rejected work order never binds resources: `machineCapabilityVerdict` is computed before activation (`registry-work-order-activation.ts`) and at dispatch, and a mid-tick breakdown/grounding pauses rather than corrupts the order (`machinery-system.ts:531-602`). All money writes use once-keys (`postOnceKeyedLedgerEntry`, `repairLedgerOnceKey`) and `assertStateInvariants` runs post-invoke (`dispatcher.ts:1620`). ToolCodes classify agent input as `VALIDATION_ERROR` (harness false) and programming faults as `HARNESS_ERROR`; no tractor-specific handler throws on a documented bad input path found. Evidence class: source-verified.

## Entity-specific checks

- Every listed refusal leaves cash, inventory, hours, condition and work orders unchanged on the failed call.
- Recovery tools (`refuel`, `repair_machine`, `calibrate_equipment`, `lay_up_machine`/`unlay_machine`, lien release) are registered and provider-visible.
- A stale `repairResumeWorkOrderIds` list is rewritten on each repair, so a new job never resumes orders it did not pause.

## Findings

- No stage-specific open finding.

Back to the [pack index](README.md).
