# 08 — Cancellation, penalties and failure modes

Verdict: **Partially functional**. Cancellation is non-refundable and blocks later claims; a denied claim and a returned appeal have defined outcomes; rejection codes are mostly specific; and guard paths leave cash/NAV untouched. The cancellation/renewal path is nevertheless rejected at the schema boundary unless an unrelated `crop` argument is supplied (M-1), and the denial outcome a policy can experience at year end has no reachable appeal.

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| Cancel before claim | `enroll_insurance action=cancel` (`registry/insurance.ts:225-270`) | sets `status='cancelled'`, `refundCents: 0`; `PRECONDITION_FAILED` when a current-year claim exists | source-verified |
| Cancel after claim refused | `target.claimYearIndex === year || currentYearPreventedClaim` | `PRECONDITION_FAILED` | source-verified |
| Cancel boundary schema | `REQUIRED_TOOL_ARGS.enroll_insurance=[['crop']]` | rejected without `crop` (M-1) | source-verified |
| Cancelled policy cannot claim | `report_crop_loss` (`:590-598`); `cropPolicyCoversDay` | `PRECONDITION_FAILED` | source-verified |
| Cancelled policy cannot settle | `insuranceSettlementNight` (`:330-340`) | settles to 0 | source-verified |
| Premium remains charged after cancel | `insuranceBillingNight` ignores `status`; only `coverageYearIndex` matters | annual premium still bills (documented as non-refundable) | source-verified |
| Lapsed policy blocked | `coverageYearIndex !== yearIndex` (`report_crop_loss` :600-608) | `PRECONDITION_FAILED` | source-verified |
| Fraud penalty | `insurance-night.ts:238-290` | 25% of premium fine (cash then AP), notice `INSURANCE_FRAUD`, indemnity 0 | source-verified |
| No-planting fraud | `insurance-night.ts:214-234` | settled 0 + `INSURANCE_FRAUD` notice | source-verified |
| Denied claim outcome | `insurance-night.ts:400-430` | `settledYear` set, `settledCents 0`, `INSURANCE_CLAIM_BLOCKED` + denial notice | source-verified |
| Returned appeal outcome | `appeal_insurance_denial` `APPEAL_DENIED` | reason `no_denial`/`late`/`insufficient_evidence`/`not_denied`/`already_appealed`; state unchanged | source-verified |
| Failed claim leaves cash/NAV intact | all failure branches return the input `state` or a policy-only state without ledger edits | yes | source-verified |
| Premium billed, invalid claim | premium remains posted (no refund) | by design | source-verified |
| Indemnity without covered event | no path: readiness + coverage void + harvest/fraud gates | source-verified |
| Recovery-cap block | `insurance-night.ts:440-455` | `INSURANCE_CLAIM_BLOCKED` only, no denial notice; id lacks policyId (L-5) | source-verified |
| Rejection-code specificity | `PRECONDITION_FAILED` used for cancelled, lapsed, coverage-start, already-active | generic but with `reason` | source-verified |

## Trace

- **Tool/action & schema.** `enroll_insurance action=cancel|renew` (M/A/E); the schema requires `crop` from `REQUIRED_TOOL_ARGS` (`tools/registry.ts:597`), so a documented cancel/renew call without it fails at validation. The handler rejects a second cancel with `PRECONDITION_FAILED`.
- **Handler → engine.** `cropPolicyCoversDay` (`insurance-engine.ts:240`) gates cancelled/lapsed coverage; `insuranceSettlementNight` handles fraud/void/blocked branches; all failure branches return a state without ledger mutation except the premium already billed on day 168.
- **Scheduler/Night.** `insuranceBillingNight` charges the premium even after cancellation (documented non-refundable); `insuranceSettlementNight` writes settlement markers and notices.
- **Observation/alert.** `INSURANCE_FRAUD`, `INSURANCE_CLAIM_BLOCKED`, `INSURANCE_CLAIM_DENIED`, `INSURANCE_COVERAGE_VOID` notices; `get_insurance_status` exposes `status`/`settledCents`.
- **Ledger/NAV.** No clawback of the premium on cancel; fraud fines post to `fines` against cash/AP; a blocked claim posts nothing.
- **Invariants.** A paid claim requires a covered notice; a cancelled policy is fine; `settledCents` non-negative.

## Notes and gaps

- **M-1 (Medium):** the documented cancel/renew usage in the `enroll_insurance` description is not callable through the validated provider path without an arbitrary `crop` value. The handler itself does not need that value.
- **L-5 (Low):** a recovery-cap block writes `NOTICE-INS-RECOVERY-CAP-<year>` with no policy id and no `INSURANCE_CLAIM_DENIED` record, so an appeal cannot discover it through the blocked-notice fallback.
- Cancel is non-destructive to cash/NAV except the retained premium (documented).
