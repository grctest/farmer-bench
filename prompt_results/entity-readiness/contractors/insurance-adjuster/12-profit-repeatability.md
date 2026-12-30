# 12 — Profit and repeatability

Verdict: **Partially functional**. Re-enrolling in a new crop year is possible (either a new policy or a renewal), and a new policy can claim; but the documented renewal path is broken when the prior year paid an indemnity (C-1). Economic viability cannot be claimed from source alone, and no fixed-seed run was executed.

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| Premium/indemnity arithmetic | `rmaInsurancePremiumCents`, `indemnityCentsFromPolicy`, `preventedPlantingCentsForCrop` | computable from state | source-verified |
| Static example | standard opening: 40 fam acres, corn profile APH 205, projected 462¢/bu, harvest 475¢/bu | e.g. 80% coverage, 40 insured acres: premium 51,400¢; a 0-bu harvest indemnity = 205×0.80×475×40 = 3,116,000¢ | source-derived arithmetic |
| Re-enrollment in new year | `enroll_insurance` (new policy) when `coverageYearIndex !== yearIndex` | allowed (one policy per crop/year) | source-verified |
| Renewal in new year | `enroll_insurance action=renew` (`registry/insurance.ts:271-399`) | allowed while `day ≤ 15`; sets new `coverageYearIndex`/`coverageStartDay` | source-verified |
| Renewal then new claim | `reportCropLossNotice` keeps the old `settledYear`/`settledCents`; sets `claimYearIndex=year` | state violates `assertInsuranceState` (C-1); dispatcher rejects with `INVARIANT_VIOLATION` | source-verified + handler-level corroboration |
| New policy then new claim | fresh policy has no `settledCents` | works | source-verified |
| Second-year loss exposure | `cropPolicyCoversDay` requires `coverageYearIndex === yearIndex` and `lossDay ≥ coverageStartDay` | earlier losses not covered | source-verified |
| Second year premium re-bills | `premiumBilledYearIndex !== clock.yearIndex` | yes | source-verified |
| Repeat payout guard | `settledYear === clock.yearIndex` | one per year | source-verified |
| Economic value | not established by source | **not verified** | source-only |

## Trace

- **Tool/action & schema.** Year 1: `enroll_insurance action=renew` (or new policy) then `report_crop_loss` etc.
- **Handler → engine.** Renewal stamps coverage year/day; the new claim should overwrite the claim clock. The settlement markers are not cleared, causing C-1.
- **Scheduler/Night.** New-year premium on `premiumDueDay` (168); indemnity at day 365.
- **Observation/alert.** The invitation/notification side is unchanged from year 0.
- **Ledger/NAV.** Year 2 premium/indemnity would post normally if the claim could be recorded.
- **Invariants.** C-1 is the blocker.

## Source-derived economics (illustrative only)

Using the calibrated `RMA_CROP_PROFILES.corn` (APH 205 bu/ac, projected 462¢/bu, harvest 475¢/bu, 80% producer premium 1,285¢/ac) and the `standard` opening (40 acres, cash 10,000,000¢):

- 80% coverage, 40 insured acres → `premiumCents = 1,285 × 40 = 51,400¢` ($514).
- If the 40 acres harvest 0 bu, `indemnityCents = (205×0.8 − 0) × 475 × 40 = 3,116,000¢` ($31,160).
- With a normal harvest of 200 bu/ac, `shortfall = 164 − 200 < 0` → no indemnity; the $514 premium is spent.

The loss-ratio arithmetic is coherent, but per the audit frame this is **not** a profitability claim and does not establish that a fixed-seed 365-day run reaches terminal state without harness faults.

## Notes and gaps

- **C-1 (Critical):** the documented renewal path makes a valid second-year claim impossible after a paid year-0 settlement. An agent can work around it only by enrolling a fresh policy id.
- This is the biggest threat to the "repeatable and economical" gate; a seasonal insurance program that cannot be renewed place-of-record is not repeatable on the documented path.
