# Stage 5 — Rejection taxonomy — label-compliant applicator

## Stage verdict

Partially functional.

## Scope

Verify the current blocking reasons are exactly `PHI`, `REI`, `PLANT_BACK`, `BUFFER` for public spray booking, and trace rate, annual-rate, under-rate, wind, drift, inversion, rainfast, temperature, pollinator, stage, crop-window and RUP cuts to their booked/priced/rejected path.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `spray_field` phase M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | checker inputs via `ApplicationConditions` fallback keys | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `applySprayLabelChecks` `work-order-label-checks.ts:85`; `isBlockingLabelReason` `:230` | Real handler | source-verified |
| Engine mutation | `applicationViolationReasons` `:1097` enumerates all cuts | Mutates via BOOK | source-verified |
| Scheduler / Night caller | activation repeats standard blocks | Runs | source-verified |
| Persisted state / invariants | `LABEL_VIOLATION` is non-destructive; state unchanged | Guarded | source-verified |
| Observation | block list returned in result `data.blocks` | Observable | source-verified |
| Ledger / NAV / scoring | non-blocking cuts priced at completion (`crop-operations.ts`) | Settled | source-verified |

## Positive path

`BLOCKING_LABEL_REASONS` (`:226`) is `{PHI, REI, PLANT_BACK, BUFFER}`; `checkZoneSprayBlocks` and `checkStandardSprayBlocks` skip non-blocking reasons via `isBlockingLabelReason` (`:367`). `checkApplicationLabel` still returns the first refusal for any cut, so the pure checker and public policy are explicitly separated.

## Negative / guard path

A rate over the label ceiling, high wind, active pollinator notice or out-of-ladder stage does not refuse booking: those cuts are recorded and priced only. The persona cannot make the gate refuse on them, so the advertised "never-rejected" edge is narrower than the documented label law.

## Exact citations

- `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS` (`:226`)
- `src/farmbench/tools/work-order-label-checks.ts#isBlockingLabelReason` (`:230`)
- `src/farmbench/engine/application-constraints.ts#applicationViolationReasons` (`:1097`)
- `src/farmbench/engine/application-constraints.ts#LABEL_VIOLATION_CODE`
- `src/farmbench/engine/application-constraints.ts#stageAllowed` (`:219`)
- `src/farmbench/engine/application-constraints.ts#bufferMet` (`:173`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| L-01 | High | Blocking set excludes rate/annual-rate/wind/drift/inversion/rainfast/temperature/pollinator/stage/crop-window/RUP cuts. |
