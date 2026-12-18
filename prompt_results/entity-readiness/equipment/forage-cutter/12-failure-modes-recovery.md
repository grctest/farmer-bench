# Stage 12: Failure modes and recovery

**Stage verdict: Fully functional.** Evidence classes: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Each guard emits a registered code (`CANONICAL_TOOL_ERROR_CODES`/`DOMAIN_REJECTION_CODES`) with a specific reason and enabling tool. |
| Reachable | PASS | Guards run before any cash/condition/inventory write; dry-run previews available in the machinery/field-work domains. |
| Executed | PASS | Dispatcher classifies agent input as `VALIDATION_ERROR` (`harness: false`) and checks post-invoke invariants on every mutation. |
| Effective | PASS | Rejections consume nothing; retries are non-destructive; idempotent settlement keys prevent double posting. |
| Observable and recoverable | PASS | `buildObservation` alerts name next enabling tools; `paused_operator` order with `machine breakdown` names `repair_machine` + `activate_work_order`. |
| Settled and durable | PASS | `assertStateInvariants` post-invoke (dispatcher.ts line 1620) and daily/annual invariants hold on rejection and retry. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; guard paths verified statically. |

## Complete trace

- **Public tool/action & schema:** all cutter actions; `dry_run` injected by `withDryRunEntries` for machinery/labor/field_work/scheduler domains (`tool-domains#Dry run`); `cancel_machine_order`, `unlay_machine`, `draw_machine_from_layup`, `repair_machine`, `refuel`, `activate_work_order`, `sell_forage` are recovery tools.
- **Registration / availability:** dispatcher `invokeToolCore` applies guards in fixed order (call-id, JSON, size, hash/3-strike, phase, labor/dry-run flags, undefined, prerequisite domains, bankruptcy, closed schema) before `tool.invoke` (`tools.md#Dispatcher sessions`).
- **Handler / invariants:** every handler returns the original `state` object on a refusal (e.g. `buy_machine` lines 843–901, `lay_up_machine` lines 1545–1628, `manage_forage` lines 55–224). `postLedgerEntry` rejects unbalanced postings; `postOnceKeyedLedgerEntry`/`hasLedgerOnceKey` dedupe repair/spill/leak; `allocateWorkOrderId` prevents id reuse after rejection.
- **Scheduler / Night caller:** paused orders carry `pausedReason`; `autoResumeDecision` cancels past-cap/closed windows, holds operator pauses, and re-validates gates before resuming (`scheduler#Carry-over and resume`). Night wear pass pauses orders on dry tank, grounded machine, breakdown, fire or structural break (machinery-system.ts lines 531–601).
- **Persisted state / invariants:** state is immutable on rejection; `assertStateInvariants` plus `assertNoCatalogReferences` run after every invoked mutation; `toolStatusForCode` collapses codes to `rejected`/`queued`/`partial` without harness faults.
- **Observation / alert:** codes `LEAD_TIME_EXCEEDS_HORIZON`, `CROP_SCOPE_MISMATCH`, `MACHINE_LAID_UP`, `COLD_START_REFUSED`, `FUEL_EMPTY`, `STORAGE_FULL`, `DUE_SERVICE`, `MACHINE_OUT_OF_SERVICE`, `TRAFFICABILITY`, `WORK_WINDOW_CLOSED`, `SALE_REQUIRES_LIEN_RELEASE`, `UNKNOWN_ID`, `STALE_ADVICE`, `INSUFFICIENT_CASH`; `noticeEnablingTool` resolves hints fail-closed.
- **Ledger / NAV:** no cash move on a rejected quote or sale; no half-applied cut (failed bale posts a notice, leaves windrow ready); no stranded order without a disclosed enabling tool.

## Guard-by-guard (source-verified)

| Forced guard | Specific code | Enabling / recovery |
|---|---|---|
| 7-day lead not cleared | `LEAD_TIME_EXCEEDS_HORIZON` / `LEAD_TIME_AFTER_PLANTING_WINDOW` | `buy_machine {used:true}` or earlier order |
| Out-of-scope crop | `CROP_SCOPE_MISMATCH` / `UNKNOWN_PRODUCT` | `configure_machine` |
| Mud / frost | `FROZEN_GROUND` / `TRAFFICABILITY` | `get_field_status`; `trafficOverride` priced |
| Rain on windrow | rain haircut in `foragePriceFactor` + `forage:rain` alert | `manage_forage` cure/sell |
| Full storage | `STORAGE_FULL` with next storage / sell hint | `manage_forage`/`sell_forage` |
| Missing/unqualified operator | `NO_OPERATOR` / `OPERATOR_EXHAUSTED` / `TIER_NOT_QUALIFIED` | `hire_worker`/`rest_worker`/`manage_workforce` |
| Dry tank | `FUEL_EMPTY` + `'machine refuel — tank dry'` pause | `refuel` |
| Grounded machine | `MACHINE_OUT_OF_SERVICE` (grounded_until_serviced) | `repair_machine`/`schedule_maintenance` |
| Overdue service | `DUE_SERVICE` | `schedule_maintenance` |
| Cold start | `COLD_START_REFUSED` | `refuel` winter grade / `unlay_machine` |
| Rejected quote / sale | `PRECONDITION_FAILED`/`UNKNOWN_ID`/`SALE_REQUIRES_LIEN_RELEASE` | `pay_off_lien`/`release_lien`/`relist` |

## Findings

None at this stage. Back to the [pack index](README.md).
