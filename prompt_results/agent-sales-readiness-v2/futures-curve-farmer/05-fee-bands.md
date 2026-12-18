# Stage 5 - Fee bands

**Stage question:** does `CONTRACT_FEE_BANDS` apply real, expiry-aware fees
that reach cash?

## Design intent (docs)

- `lat.md/marketing-channels.md#Forward contracts and collections`: "Calibrated
  Plan 29 fee bands for HTA locks/rolls/shortfalls, basis, minimum-price
  premium/service and deferred-pay storage live in
  `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` ... exchange-traded
  brokerage stays out of scope."
- `lat.md/catalog-domains.md` (named by the audit prompt as the owner of
  contract fee bands) never mentions `CONTRACT_FEE_BANDS`; the real owners are
  `marketing-channels.md` and `finance.md`.
- `lat.md/events-markets.md#Contracts and futures`: each traded futures/option
  side pays `EXCHANGE_FEE_BPS` through `postExchangeFee`, once per side, on
  open, close and roll.

## Evidence (source-verified)

- `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` is documented
  in-file as elevator **forward-family** terms: "Exchange-traded options and
  futures are out of scope; only forward-family contracts are modeled"
  (lines 33-37). Its consumers are
  `src/farmbench/engine/marketing-contracts.ts#contractRollOutcome` (htaRoll
  band), `#contractCancelOutcome` (shortfall band), the HTA/basis/min-price
  helpers, `src/farmbench/engine/market-advice.ts` and
  `src/farmbench/engine/observe-views.ts`.
- The futures fee authority is separate:
  `src/farmbench/engine/markets.ts#EXCHANGE_FEE_BPS` -> `#exchangeFeeCents` ->
  `#postExchangeFee` (debit `marketing`, credit `cash`, once-keyed), called by
  `buy_futures` (`:open`), `close_position` (`:close`) and `roll_futures`
  (`:roll`).
- The band is calibrated and registered: `CALIBRATION_BANDS` carries
  `contract-hta-lock-fee` and `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` carry
  `contract-fee-bands` (scope: "elevator forward-family contracts; brokerage
  excluded").

## What works

- The fee bands are real for forward-family contracts and do reach cash
  through marketing-contract settlement.
- Futures fees do reach cash once per side on open and close, with a stable
  once-key.

## What is broken or missing

- **FC-04:** `roll_futures` charges only one side's exchange fee
  (`:roll`), although a roll is a close plus an open and the docs say each
  traded side pays.
- **FC-10:** the futures exchange fee (1 bp) and carry have no provisional or
  source-register row and no calibration band; `CONTRACT_FEE_BANDS` is not the
  futures fee authority at all (by design), and its
  `#deferredPayStorageFeeCents` helper has no production caller.
- No expiry-aware futures fee exists. That is the documented design, not a
  hidden bug: the fee is notional-based. The audit prompt's premise that
  expiry-specific futures quotes come with expiry-aware contract-fee bands
  does not match this checkout.

## Fixes

1. Post both sides of a roll (or document a one-side roll) (FC-04).
2. Register or document the exchange fee and carry constants; keep
   `CONTRACT_FEE_BANDS` explicitly forward-only (FC-10).
3. Give `deferredPayStorageFeeCents` a production caller in the deferred-pay
   path or delete it (FC-10).
