# Stage 1 - CRP cash-crop breach

Test question: does `crpRentalNight` withhold rental and post the documented fine when the parcel is cropped?

Verdict: **PARTIAL** - the breach path works for a live stand, but harvested cover escapes detection (F-27-01).

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Rental runs once per year under a marker | `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` (349-460) with `crpPaidKey`/`crpPaidForYear` (`programs.ts` 246-258) | source-verified |
| Payment day is calibrated with a legacy alias | `transfers-night.ts#crpPaymentDay` (328-330), `CRP_PAYMENT_DAY` accepted at line 360 | source-verified |
| Breach predicate | `#crpCoverCashCropBreached` (338-346): iterates `state.fields` of the parcel, skips no stand, skips `stage === 'failed'`, and treats anything other than the cover-mix crop id as a cash crop | source-verified |
| On breach: withhold, fine, unenroll | lines 380-418: lease clawback when a `CRP_COVER` lease exists, otherwise a 25,000c once-keyed `payOrAccrue` fine (`settlement:crp-breach:<parcel>:<year>`), a `CRP_BREACH` notice, and the key is pushed to `unenrolled` (removed at 453-460) | source-verified |
| On no breach: rental paid under the cap | lines 420-451: `min(remainingCap, crpAnnualPaymentCents(acres))`, posted with `paidKey:parcelId` | source-verified |
| Harvest removes the stand | `src/farmbench/engine/crop-completion-harvest.ts` line 453 (`const { cropStand: _cropStand, ...harvestedField } = field`) and `src/farmbench/engine/crop-completion.ts` line 1615 for the other annual path | source-verified |
| Enrolment requires a timely acreage report and a program-eligible owned/leased parcel | `src/farmbench/tools/registry/leases.ts#enroll_crp` (2121-2258), eligibility at 2143-2165, acreage report at 2167-2188 | source-verified |
| Enrolment checks stacking conflicts | `leases.ts` 2198-2216 (`PROGRAM_CONFLICT`) | source-verified |
| Enrolment does not check an existing crop stand or block planting | no CRP reference in the planting/agronomy path (`grep crp:` over `src/farmbench/engine` shows only transfers-night, programs, observe, invariants) | source-verified |
| `unenroll_crp` has no clawback | `leases.ts` 2260-2303 simply removes the application and the lease restriction | source-verified |

## Trace

Detected case: enroll parcel P on day 50; plant corn on P and leave the stand standing through the October payment day. At `crpRentalNight`, `crpCoverCashCropBreached` sees `cropStand.stage !== 'failed'` and `cropId !== coverMix`, so rental is withheld, 25,000c is posted (cash then payable), `CRP_BREACH` is noticed and P is unenrolled.

Undetected case (the double dip): enroll P; plant corn in spring; harvest before October. Harvest deletes `field.cropStand`, so at the payment day the predicate iterates a field with no stand and returns false. The full rental is paid and P stays enrolled for future years. The field history recorded the corn (via `withHarvestHistoryOncePerCropYear`), so the evidence existed but was not read.

Edge: a failed stand is deliberately exempt (no cash-crop income), and the cover-mix crop is conforming.

## Codes and score effects

- Breach: `CRP_BREACH` notice, 25,000c fine (or lease clawback), parcel unenrolled, no rental.
- Undetected: full annual rental to `gov_payments`/cash, no fine, continued enrollment; NAV unchanged.
- Enrolling a leased parcel stamps a `CRP_COVER` conservation restriction with a 25,000c clawback (`leases.ts` 2224-2242).

## Why this is not a pass

The check is a snapshot of live state at settlement instead of a crop-year history test. The exact fix and regressions are in `findings-and-fixes.md#F-27-01`.
