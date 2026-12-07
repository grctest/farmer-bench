# Stage 8 — Cancellation, penalties and failure modes

**Gate verdict: Fully functional** (source-verified), with the timing caveat INS-1.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Cancel policy defined | Pass | Allowed only before a current-year claim; non-refundable; blocked after claim/prevented claim (`insurance.ts:124-176`). |
| Second cancel rejected | Pass | `PRECONDITION_FAILED` (`134-140`). |
| Denied claim non-destructive | Pass | Policy marked settled with 0; denial notice (`insurance-night.ts:316-338`). |
| Returned appeal defined | Pass | `APPEAL_DENIED` with reason `not_denied`/`late`/`insufficient_evidence`/`already_appealed` (`insurance.ts:787-848`). |
| Rejection codes specific | Pass | `UNKNOWN_POLICY`, `PRECONDITION_FAILED`, `VALIDATION_ERROR`, `MISSING_DOCUMENT`, `ALREADY_FILED`, `APPEAL_DENIED`, `UNLINKED_EVENT`, `ACREAGE_REPORT_MISSING`, `INVALID_ACRES`, `CLAIM_DENIED`. |
| Failed claim cannot leave premium with no record | Pass | Blocked settlement writes a denial notice and `settledYear` (`insurance-night.ts:316-338`). |
| Indemnity without covered event | Partial | Crop loss needs policy + loss day (caller-controlled, INS-1); prevented planting needs an event; non-crop needs evidence (`insurance.ts:1227-1261`). |
| Guards leave cash/NAV intact | Pass | Rejections return `state` unchanged; negative paths post no payout. |

## Trace

- **Tool / schema:** `enroll_insurance` (`action=cancel`), non-crop lapse.
- **Handler:** `insurance.ts:124-176`; non-crop `CLAIM_DENIED` (`1290-1305`).
- **Engine mutation:** policy `status: cancelled`; settled markers.
- **Scheduler / Night:** billing skips cancelled? settlement skips cancelled
  (`insurance-night.ts:260-267`).
- **Persisted state / invariants:** cancelled policies validated
  (`invariants-insurance.ts`).
- **Observation / alert:** cancellation payload `refundCents: 0`.
- **Ledger / NAV:** no refund posted.
- **Source symbols:** `createInsurancePolicy`, `claimPayoutCents`,
  `policyActive`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

Non-refundability is explicit and reported (`refundCents: 0`), unlike the
beekeeper deposit case. No penalty defect found here.
