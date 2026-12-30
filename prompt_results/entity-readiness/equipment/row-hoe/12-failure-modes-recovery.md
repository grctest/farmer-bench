# 12. Failure modes and recovery

## Scope anchor

Each guard must be forced: mud, frost, misaligned rows, closed canopy,
unqualified operator, missing tractor, dry tank, grounded machine, overdue
service, cold start, rejected quote or sale. Each rejection must be specific,
non-destructive, disclose the next enabling tool, and never mint cash, duplicate
the asset, half-apply a pass or strand a queued order. `assertStateInvariants`
must hold across every failure and retry.

## Evidence matrix

| Guard | Source symbol / code | Non-destructive? | Enabling tool | Class |
|---|---|---|---|---|
| Mud / untrafficable | `soil.ts#soilTrafficabilityReason`; `createMachinerySystem` `frozenPaused`; `WORK_WINDOW_CLOSED` | Pauses order, sets `paused_weather`; no state loss | `advance_one_day` / `get_work_windows` | source-verified |
| Frost | `frozenPaused` + `NOTICE-FROZEN-GROUND`; `machine-capability.ts` cold start | Pause, not rejection; a `trafficOverride` continues with ×1.5 wear | `manage_work_windows` | source-verified |
| Misaligned rows | `ROW_SPACING_MISMATCH` (activation line 929) | Returns `state` unchanged | `get_field_status` | source-verified |
| Closed canopy | `CANOPY_CLOSED` (activation line 943) | Returns `state` unchanged | `get_field_status` / earlier pass | source-verified |
| Non-row crop | `HOE_NON_ROW_CROP` (activation line 914); completion `HOE_NON_ROW_CROP` | Refused at activation; completion books seed spread + injury | `spray_field` | source-verified |
| Large weeds | `WEED_TOO_LARGE_FOR_MECHANICAL` | Activation refused; completion books spread | `spray_field` | source-verified |
| Clean field | `WEED_PRESSURE_BELOW_THRESHOLD` | Refused | `scout_field` | source-verified |
| Unqualified operator | `equipmentOperationSafetyGate` → `NOT_CERTIFIED`; `operatorQualifiedForOperation` → `INSUFFICIENT_SKILL`/`SPECIALTY_REQUIRED`; `PPE_REQUIRED` | Order untouched | `manage_workforce` / `buy_ppe` | source-verified (F-01: `weed` not machine-mapped) |
| Missing tractor / incompatible | `IMPLEMENT_INCOMPATIBLE` (checkMachineConfigure, mountedOperation) | Order untouched | `configure_machine` / `buy_machine` | source-verified |
| Dry tank | `FUEL_RESERVE_INSUFFICIENT` at activation; `FUEL_EMPTY`; Night pause `machine refuel — tank dry` | No wear on the dry tick; reserved floor never breached | `refuel` | source-verified |
| Grounded | `machineGrounded` → `MACHINE_OUT_OF_SERVICE`; `NOTICE-GROUNDED` | Pause, no state corruption | `repair_machine` / `schedule_maintenance` | source-verified |
| Overdue service | `machineServiceOverdue` → `DUE_SERVICE`; `SERVICE_DUE` notice | Pause; service clears | `schedule_maintenance` | source-verified |
| Cold start | `COLD_START_REFUSED` | Refusal, no state change | `refuel` (winter grade) | source-verified |
| Rejected repair quote | `repair_machine` early returns (`REPAIR_ALREADY_PENDING`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `ALREADY_SETTLED`, `INSUFFICIENT_SKILL`) | Reads only; inventory not committed | `borrow_operating_line` / `manage_workforce` | source-verified |
| Rejected sale/auction | `LEASED_MACHINE`, `MACHINE_IN_USE`, `SALE_REQUIRES_LIEN_RELEASE`, `PRECONDITION_FAILED`, `AUCTION_CLOSED`, `NEEDS_RELIST`, `AUCTION_LIMIT_EXCEEDED` | No ledger or asset mutation | named in each rejection | source-verified |
| Double buy | `DUPLICATE_EQUIPMENT`, `DUPLICATE_MACHINE` | No ledger post | `sell_machine` | source-verified |
| Invariants on failure | `runner/dispatcher.ts` line 1660 | Every post-invoke state (including rejections) is validated; violation returns `VALIDATION_ERROR` `INVARIANT_VIOLATION` without committing | — | source-verified |
| Replay idempotency | `equipment_order:` marker; `postOnceKeyedLedgerEntry`; `repairLedgerOnceKey`; `auction` once-keys | A retried action returns the prior result; no double cash | — | source-verified |

## End-to-end trace

Each guard returns `{ state: <unchanged or paused>, code, data: { enablingTool } }`.
A paused order keeps its persisted field boundary, so a resume continues at the
stored progress; the dispatcher runs `assertStateInvariants` on every returned
state, so a malformed mutation is rejected rather than committed.

## Verdict

**Partially functional (source-verified)**: all listed guards exist and are
non-destructive with named enabling tools; F-01 means the unqualified-operator
gate for `weed` is narrower than for other machine operations (no
`machine_operator` specialty/PPE gate).

