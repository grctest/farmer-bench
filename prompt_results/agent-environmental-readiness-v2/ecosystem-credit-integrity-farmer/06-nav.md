# Stage 6 — NAV

Question: do credits enter NAV or remain off the balance sheet?

## What works

- **source-verified** `src/farmbench/engine/scoring.ts` imports `ecosystemCreditsNavCents` and prices it into the `ecosystemCredits` / `ecosystemCreditsNavCents` bucket with an explicit `basis` label and a registered producer seam. `ecosystemNavCents(record, program)` is the per-record net value (payment minus registry fee) for verified, unsettled records.
- **source-verified** forced liquidation applies the published haircut to the bucket, so the mark is not a free full-value asset.
- **source-verified** settled records leave NAV and become cash, so the same credit is not double-counted.

## Gaps

- The NAV bucket reads records but not clawback liability; a record that will be clawed back still marks at full value until cancelled (the pending clawback is only a readout).
- Registry fees are subtracted per record but no fee is guaranteed to have been paid, so NAV can include a net value whose fee was never settled.

## Fix

- Net the pending clawback liability into the bucket (or a paired liability bucket) and require the registry fee to be posted before a record can be `verified`.
