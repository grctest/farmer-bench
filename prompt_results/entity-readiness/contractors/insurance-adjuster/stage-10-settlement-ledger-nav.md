# Stage 10 - Settlement, ledger and NAV

Verdict: **Partially functional.** Premium and indemnity post once through the ledger and flow into cash/NAV, but the total-loss branch settles a real loss at zero (INS-04).

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Crop premium billed once per policy-year | `insurance-night.ts#insuranceBillingNight:63-120` (`premiumBilledYearIndex` stamp) |
| Premium posts the farmer-paid share only | `:76-100`; `insuranceSubsidyCents` | source-verified |
| Indemnity posts once at settlement | `insuranceSettlementNight` marks `settledYear`/`settledCents` before/with the post (`:355-375`) | source-verified |
| Prevented planting posts once per claim identity | `preventedPlantingPaidKey` + in-pass set (`:694-825`) | source-verified |
| Non-crop premium posts once per year | `nonCropPremiumPaidKey` (`non-crop-insurance.ts:356-364`, `settleDueNonCropPremiums`) | source-verified |
| Non-crop claim posts once | settled key checked before payout (`registry/insurance.ts:1551-1568`) | source-verified |
| Appeal posts once | `insuranceAppealAlreadyGranted` guard | source-verified |
| All postings are balanced ledger entries | `postLedgerEntry` with cash contra; `insurance`/`other_income` accounts | source-verified |
| Cash updated from the ledger in the same handler | `registry/insurance.ts:1080-1084`, `:1635-1641`; Night uses `applyEffects` | source-verified |
| Indemnity is income and premium is expense, so NAV reflects both | `other_income` / `insurance` accounts; `computeNav` reads ledger and cash | source-verified |
| Receivables counted by scoring | no new receivable is created by insurance; cash settles directly | source-verified |
| Claim state persists across ticks and years | policy fields are ordinary state; year-stamped keys; `settledYear` | source-verified |

## Trace

Premium: Night billing -> `insurance` debit / `cash` credit. Indemnity: settlement -> `cash` debit / `other_income` credit. PP: settlement -> same. Appeal: handler -> same. All read back into `cashCents` immediately.

## Notes

- No double-payment was found: settlement keys, PP paid keys, non-crop settled keys and appeal-granted notices each guard one payment.
- The fraud-zero branch (`insurance-night.ts:164-190`) still marks the year settled, so the outcome is durable but wrong for a total loss.
