# Stage 6 — Failure modes — hands-off delegator

## Stage verdict

Partially functional.

## Scope

Trace `advanceDelegationNight`, critical unreviewed failure, withheld pay, notices and performance scoring; exercise owner-unavailable recovery through `assign_task`, `delegate_work_order`, `rest_until_fit` and urgent hiring.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `rest_until_fit`, urgent hire tools M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | urgency/reason keys admitted | Admits keys | source-verified |
| Dispatcher validation | `OWNER_CAPABILITY_BLOCKED` guard `dispatcher.ts:1041-1074` | Enforced | source-verified |
| Handler | `advanceDelegationNight` `delegation.ts:232`; `failedReviewWithholdingCents` `labor.ts:170` | Real handler | source-verified |
| Engine mutation | withheld pay, notices, performance recompute | Mutates | source-verified |
| Scheduler / Night caller | `labor-system.ts:549`, `:605`, `:616` — single Night advance | Runs | source-verified |
| Persisted state / invariants | `assertDelegationState` | Guarded | source-verified |
| Observation | `ownerRecoveryGuidance` `wellbeing-system.ts:494` now wired in observe and dispatcher | Observable | source-verified |
| Ledger / NAV / scoring | `postWorkOrderCosts`, withheld wages | Settled | source-verified |

## Positive path

`advanceDelegationNight` fails critical unreviewed work closed once per Night; failed-review withholding is applied at payroll (`labor-system.ts:799`), and `ownerRecoveryGuidance` names enabling alternatives when the owner is unavailable. `OWNER_CAPABILITY_TOOLS` blocks disallowed tools with alternatives (`owner-exposure.ts:137-166`).

## Negative / guard path

No double Night advance is observed in source (`delegationAdvanced` guard at `labor-system.ts:549`). No runtime probe verified blocked-capability recovery or urgency premium settlement end-to-end.

## Exact citations

- `src/farmbench/engine/delegation.ts#advanceDelegationNight` (`:232`)
- `src/farmbench/engine/labor-system.ts` (`:549`, `:799`)
- `src/farmbench/engine/labor.ts#failedReviewWithholdingCents` (`:170`)
- `src/farmbench/engine/wellbeing-system.ts#ownerRecoveryGuidance` (`:494`)
- `src/farmbench/engine/owner-exposure.ts#OWNER_CAPABILITY_TOOLS` (`:137`)
- `src/farmbench/runner/dispatcher.ts` (`:1041`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| — | — | No failure-mode open finding in this stage; prior v4 owner-capability item is visibly fixed. |
