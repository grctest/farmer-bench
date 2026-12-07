# Stage 2 - Fee authority

Question: does `deferredPayStorageFeeCents` derive the charge from bushels and days, with a
caller fee argument ignored?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Fee helper | engine constant | `quantityBu x storageMonths x centsPerBuPerMonth`, zero after Jan 1 | `src/farmbench/engine/calibrated-finance.ts:107` |
| Published rate | `CONTRACT_FEE_BANDS.deferredPayStorage` | 5 cents/bu/month | `src/farmbench/engine/calibrated-finance.ts:44` |
| Callers | none in `src/` | exported only | grep over `src/farmbench` | source-verified |
| Contract fee field | none | deferred contract has only payment date and receivable | `src/farmbench/engine/marketing-contracts.ts:666` |

## What works

- The helper is pure and correct for its signature: it validates non-negative quantity and
  months, waives the fee for a post-Jan-1 payment, and rounds integer cents.

## What is broken or missing

- **No live caller.** The helper is never invoked by signing, delivery or collection, so no
  storage fee is ever charged or even quoted.
- There is no caller-facing fee argument to ignore or honour: the contract schema has no fee
  field, so the "cannot be waived by the caller" property is vacuously true but also yields no
  revenue.

## Fixes

- At deferred-pay signing or delivery, compute `deferredPayStorageFeeCents(quantity, months, paymentAfterJan1)`
  from the persisted delivery/payment dates, persist it on the contract, and deduct it from the
  receivable (or post it as a separate marketing debit).
- Add a regression asserting a caller-supplied fee is ignored and the state-derived fee is charged exactly once.
