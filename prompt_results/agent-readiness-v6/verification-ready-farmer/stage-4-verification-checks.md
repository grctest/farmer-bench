# Stage 4 — Verification checks

`verify_field` (`action=verify`, phase `M/A/E`) supporting dig, stand, coverage, spray card, loss, bin probe, feed audit and calibration checks, with prior-order lookup, machine condition, operator skill, calibration, synthetic check-order completion and priced findings.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `verify_field` once (`src/farmbench/tools/registry/scheduler.ts:604`) |
| Reachable | Pass | phase `M/A/E`; operator/machine gates return `NO_OPERATOR`/`MACHINE_OUT_OF_SERVICE` |
| Executed | Pass | `evaluateVerificationCheck` (`src/farmbench/engine/verification.ts:264`); `recordVerificationOutcome` (`:757`, called at `scheduler.ts:1119`) |
| Effective | Partial | retention cap can erase an open issue (V-B) |
| Observable | Pass | findings, reasons, rework hours; `get_verification_status` (`records.ts:82`) |
| Settled | Pass | outcomes persisted with stable keys; clean-audit credit posts once (`verification.ts:805-838`) |
| Repeatable | Pass | same-day re-check is idempotent by key (`:782-785`) |

## Per-stage trace

- **Tool / schema:** `verify_field` with `checkKind`.
- **Registration / availability:** scheduler registry.
- **Handler:** scheduler verify handler (`scheduler.ts:740-804`, `:1119`).
- **Engine mutation:** `VerificationState.outcomes`, optional `traceabilityCreditCents` and `creditSettlementYearIndex`.
- **Scheduler / Night caller:** synthetic verify work order created and completed (`scheduler.ts:819-859`).
- **Persisted state / invariants:** capped outcomes (`MAX_VERIFICATION_OUTCOMES = 200`, `verification.ts:689`).
- **Observation / alert:** `verificationFieldsFor`, `get_verification_status`.
- **Ledger / NAV:** clean audit credit (5000c) posted once to cash/other_income.
- **Source symbols:** `[[src/farmbench/engine/verification.ts#evaluateVerificationCheck]]`, `[[src/farmbench/engine/verification.ts#recordVerificationOutcome]]`, `[[src/farmbench/engine/verification.ts#VERIFY_CHECK_OPERATIONS]]`, `[[src/farmbench/tools/registry/scheduler-verification.ts#priceMissingRecord]]`.
- **Evidence class:** source-verified.

## Key observations

- All eight advertised kinds evaluate in the switch: `dig_check`, `stand_count`, `coverage_check`, `spray_card`, `loss_check`, `bin_probe`, `feed_audit`, `calibration_check`.
- Evidence is state-derived at the tool (`verificationEvidenceForState`, `:215`) and `state` is passed at `scheduler.ts:803`, which closes the caller-claim branch (V-C).
- Machine condition below 50 and overdue calibration are findings; missing prior record is `missing_record:<action>`.

**Stage verdict: Partially functional.**
