# Stages 12 and 13 — Failure modes; economics, invariants and repeatability

## Verdict
- Stage 12 (failure modes): **Partially functional**.
- Stage 13 (economics/invariants/repeatability): **Not verifiable** (source-only; no run).

## Evidence matrix
| Stage | Failure | Guard path | Recovery | Exact symbol | Evidence |
|---|---|---|---|---|---|
| 12 | Label violation | `checkApplicationLabel` refuses with reason; no application on refusal | correct product/rate/window | `application-constraints.ts:521` | source-verified |
| 12 | Uncalibrated over-application | `sprayerCoverageFactor` lowers coverage, `appliedRateLbPerAcre` adjusts rate | recalibrate setup | `application-constraints.ts:485,1236` | source-verified |
| 12 | Drift complaint | `recordDriftComplaintAtMagnitude` persists standing debit + complaint count | `respond_to_complaint`, donation, fair trade | `community.ts:861` | source-verified |
| 12 | Missed REI | `reiEntryBlocked`; override books illness + `spray_label` violation | wait for REI | `application-constraints.ts:1378,1422` | source-verified |
| 13 | Settlement | `postLedgerEntry` for exams, wages, chemical | — | `ledger.ts#postLedgerEntry` | source-verified (symbol) |
| 13 | Scoring/invariants | `scoreFarmRun`, `assertStateInvariants` | — | `scoring.ts`, `state/invariants.ts` | not re-verified |

## Trace
Each named failure has a refusing or penalising path rather than a silent no-op: label violations
refuse; calibration error degrades coverage/rate; drift persists a complaint and standing debit;
an REI override books an illness and a spray-label violation. Recovery is via public community
tools (`respond_to_complaint`, `donate`, `trade_with_neighbour`) and by re-booking within the label.

## Economics
No fixed-seed 365-day run was executed. Hiring, exam cost (6000¢/attempt), wages, chemical cost,
calibration effects and drift/label penalties can each be traced to `postLedgerEntry`, but whether
the role is economically viable, and whether `scoreFarmRun`/`assertStateInvariants` survive a tick,
phase and year boundary, cannot be established from source alone. Marked not re-probed.
