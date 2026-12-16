# Stage 4 — Verification checks

**Verdict: partially functional.** All eight check kinds are routed and outcomes persist, but missing-record satisfaction still has an unbound-manual path and standalone checks can pass with a weak prior.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `verify_field` (`action=verify`, M/A/E) supports dig_check, stand_count, coverage_check, spray_card, loss_check, bin_probe, feed_audit, calibration_check (`VERIFY_CHECK_OPERATIONS`) | source-verified |
| Reachable | pass | prior-order lookup, machine/operator prerequisites, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `MACHINE_OUT_OF_SERVICE` | source-verified |
| Executed | pass | `evaluateVerificationCheck` (`verification.ts:259`) → synthetic `-V` work order → `recordVerificationOutcome` (752) | source-verified |
| Effective | partial | findings map to priced responses (`priceMissingRecord` at `scheduler.ts:953`); record check is bound when state is supplied, but `recordsDue` still accepts unbound rows (VR-1) | source-verified |
| Observable | pass | outcome reasons (`worn_machine`, `missing_record:*`, calibration findings), notices, follow-up orders | source-verified |
| Settled/durable | pass | bounded `MAX_VERIFICATION_OUTCOMES` = 200, year-scoped outcomes, credit settlement once | source-verified |

## Trace

- Tool: `verify_field` (`schedulerToolEntries`, `registry/scheduler.ts:740-860`).
- Engine: `VERIFY_CHECK_OPERATIONS` (34), `evaluateVerificationCheck` (259), `recordVerificationOutcome` (752), `verificationEvidenceForState` (213), `verificationFieldsFor` (841), `cleanAuditCreditCents` (911).
- Pricing: `priceMissingRecord` (`scheduler-verification.ts:23`) posts labour debit/cash credit and adds owner worked hours.
- Scheduler/Night: synthetic verification order completes through the scheduler; outcomes are Night-visible.
- Persisted state: `extendedSystems.verification.outcomes`, `traceabilityCreditCents`, `creditSettlementYearIndex`.
- Observation: reasons and notices; `auditReady` summary.
- Ledger/NAV: rework cost to `labor`/cash; clean-audit credit 5,000c when `auditReady`.
- Symbols: `VERIFY_MIN_CONDITION` = 50, `DIG_MIN_SKILL` = 0.5.

## Notes

- `auditReady` requires at least one outcome and every outcome PASS; a farm that never runs a check cannot be "audit ready", which is conservative.
- `verificationResourcesForOrder` reads the inspected order's machine/operator, falling back to the booked inspector, so quality is graded on the work's own resources where they survive.
