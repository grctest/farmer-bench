# Stage 2 - Fee authority

Question: does `deferredPayStorageFeeCents` derive the charge from bushels and days, with a
caller fee argument ignored?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Fee helper | engine | `quantityBu * months * 5` (0 after Jan 1) | `src/farmbench/engine/calibrated-finance.ts:107-120` | source-verified |
| Callers | none in production | grep over `src/` finds only the definition | `src/farmbench/engine/calibrated-finance.ts:107` | source-verified |
| Table | calibration | `CONTRACT_FEE_BANDS.deferredPayStorage` = 5c/bu/month | `src/farmbench/engine/calibrated-finance.ts:44` | source-verified |
| Fee at signing | `signForwardContract` | no storage-fee charge; only min-price fee posts | `src/farmbench/engine/marketing-contracts.ts:636-662` | source-verified |
| Fee at delivery | `deliverForwardContract` | receivable = `sale.revenueCents`, no fee deduction | `src/farmbench/engine/marketing-contracts.ts:1288-1300`, `:1460-1475` | source-verified |
| Fee at collection | `settleDueForwardContracts` | cash = receivable - default haircut only | `src/farmbench/engine/marketing-contracts.ts:843-900` | source-verified |
| Caller fee argument | tool schema | no storage-fee argument exists; `price` is rejected | `src/farmbench/tools/registry/markets.ts:490-512` | source-verified |
| Fee menu | read | `contractFeeBandMenu` omits the deferred band | `src/farmbench/engine/marketing-contracts.ts:57-90` | source-verified |

## What works

- The helper itself is correct and pure: it validates non-negative inputs, multiplies
  bushels by months by the calibrated 5c rate, rounds once, and returns zero for a payment
  after Jan 1 (`calibrated-finance.ts:107-120`). Its unit contract matches the table.
- A caller cannot waive or inflate the fee through a tool argument, because no fee
  argument exists on the contract tools; the only pricing arguments are rejected
  (`markets.ts:490-512`).

## What is broken or missing

- **No live caller.** `deferredPayStorageFeeCents` is referenced only by its definition and
  by unit tests (`tests/unit/engine/calibrated-finance.test.ts:63-64`). Nothing in the
  engine, registry or Night passes calls it, so the fee is never computed, charged,
  disclosed or posted. This is exactly the "published calculator with no live caller"
  hypothesis.
- **No storage months are derived anywhere.** The contract stores `paymentDay` and
  `paymentYearIndex`, but nothing computes the deferral length or the post-Jan-1 flag the
  helper expects.
- **The deferred-pay price is plain spot.** Other forward-family economics use
  `forwardOfferPriceCents` (4.5% premium) for `forward`, while `deferred_pay` uses
  `spotPrice` (`marketing-contracts.ts:609-611`). Deferral therefore earns no premium and
  pays no fee: the seller gives up the cash for free.
- **The fee table has no consumer in the fee menu** (stage 1), so even the published
  schedule is invisible.

## Verdict for this stage

Not functional: the fee authority exists as a calibrated helper but has no caller, so the
deferred-payment storage fee is never charged.

## Fixes

1. At delivery (or signing), compute `storageMonths` from the contract's delivery date to
   its payment date and call `deferredPayStorageFeeCents(quantity, months,
   paymentInNextYear)`; persist the resulting `storageFeeCents` on the contract.
2. Deduct the fee from the receivable (or post it as a separate marketing debit at
   collection) exactly once, and show it in `get_contract_settlement`.
3. If the fee is intended to be waived after Jan 1, derive the flag from
   `paymentYearIndex > deliveryYearIndex` rather than from a caller argument.
4. Add the fee band to `contractFeeBandMenu`.

## Regression scenarios

- Positive: 1,000 bu delivered day 200 and paid day 290 charges `1000 x 3 x 5 = 15,000c`,
  shown in settlement and removed from cash once.
- Negative: a payment dated in the next year (after Jan 1) charges zero; a caller-supplied
  fee argument is ignored and echoed.
