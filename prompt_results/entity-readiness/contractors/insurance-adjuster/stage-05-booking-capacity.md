# Stage 5 — Booking, lead time and capacity

**Gate verdict: Partially functional** (INS-4 duplicate re-report).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Enrollment idempotent | Pass | Duplicate `policyId` → `ALREADY_FILED` (`tools/registry/insurance.ts:282-292`). |
| Policy active before loss claimable | Pass | Cancelled / lapsed checks (`insurance.ts:376-401`); coverage-day check (`insurance-engine.ts:824-826`). |
| 7-day hold counted in integer days through `runTick` | Pass | Day arithmetic on integer `reportedDay` (`insurance-engine.ts:841`); clock day compare (`887-892`). |
| No invented capacity limit | Pass | No capacity cap in policy or claim tools. |
| Duplicate notice cannot double-file | Pass (same day) | Notice id embeds reported day (`insurance.ts:490-506`). |
| Duplicate report across days | Fail | A later report overwrites claim clock and extends the hold, appending another notice (`insurance.ts:542-568`; `insurance-engine.ts:835-844`). |
| Duplicate appeal cannot double-pay | Pass | `insuranceAppealAlreadyGranted` (`insurance.ts:799-810`; `insurance-engine.ts:741-750`). |
| Non-crop duplicate claim | Pass | `settledKey` guard (`insurance.ts:1243-1260`). |

## Trace

- **Tool / schema:** `enroll_insurance`, `report_crop_loss`, `appeal_insurance_denial`.
- **Handler:** inline closures.
- **Engine mutation:** policy list replace (`insurance.ts:542`).
- **Scheduler / Night:** hold is read at settlement.
- **Persisted state / invariants:** claim clock (`invariants-insurance.ts:68-101`).
- **Observation / alert:** hold flags.
- **Ledger / NAV:** no ledger change on re-report.
- **Source symbols:** `reportCropLossNotice`, `insuranceAppealAlreadyGranted`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

There is no per-year claim idempotency across different report days. See INS-4.
