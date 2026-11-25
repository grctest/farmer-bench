# Stage 4 — Verification checks — verification-ready farmer

## Stage verdict

Partially functional.

## Scope

`verify_field` (`action=verify`, M/A/E) supports eight check kinds; trace prior-order lookup, machine condition, operator skill, calibration, logged actions, priced findings, follow-up orders, notices and persisted outcomes.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `verify_field` in `schedulerToolEntries` `registry/scheduler.ts:161`, M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | eight `checkKind` values admitted | Admits alternatives | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `evaluateVerificationCheck` `scheduler.ts:622`; `recordVerificationOutcome` `:898` | Real handler | source-verified |
| Engine mutation | `priceMissingRecord` `scheduler-verification.ts:22` called at `scheduler.ts:744` | Mutates cash | source-verified |
| Scheduler / Night caller | `withAutoRecordedWorkOrders` `scheduler.ts:897` | Runs | source-verified |
| Persisted state / invariants | verification outcome seam | Guarded | source-verified |
| Observation | finding notice with downstream code | Observable | source-verified |
| Ledger / NAV / scoring | extraCost/spoilage debit; clean-audit credit via `verificationFieldsFor` | Settled | source-verified |

## Positive path

`evaluateVerificationCheck` now always receives `loggedActionsFor(state)` (`scheduler.ts:646`), and `verification.ts:140-142` treats an empty log as `missing_record`, priced by `priceMissingRecord`. Findings produce follow-up orders/notices and a persisted outcome.

## Negative / guard path

Calibration is only evaluated when `machine.calibrationDays` exists (`scheduler.ts:626-632`); no in-year tool writes that stamp, so `calibration_check` is effectively inert. A stand_count finding creates a reseed work order with `seedUnits: 0` and no activation, so it remains proposed-only.

## Exact citations

- `src/farmbench/tools/registry/scheduler.ts` (`:622`, `:646`, `:744`, `:897`)
- `src/farmbench/engine/verification.ts#evaluateVerificationCheck` (`:118`)
- `src/farmbench/tools/registry/scheduler-verification.ts#priceMissingRecord` (`:22`)
- `src/farmbench/engine/verification.ts#recordVerificationOutcome` (`:511`)
- `src/farmbench/engine/verification.ts#VERIFY_CHECK_OPERATIONS` (`:30`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V-02 | Medium | Calibration check finds nothing without a written `calibrationDays` stamp. |
| V-03 | Medium | Stand-count reseed order remains proposed-only with `seedUnits: 0`. |
