# Stage 5 — Fee bands

**Question:** does `CONTRACT_FEE_BANDS` apply real, expiry-aware fees that reach
cash?

## What the source shows

- `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` prices
  marketing-contract services: `htaLock`, `htaRoll`, `htaShortfallCancellation`,
  `basisLock`, `minimumPricePremium` and deferred-pay storage, consumed by
  `src/farmbench/engine/marketing-contracts.ts` when signing/pricing/rolling
  those contracts.
- Futures and options trades instead pay
  `src/farmbench/engine/markets.ts#EXCHANGE_FEE_BPS` (1 bp of notional, minimum
  1 cent) through `#postExchangeFee`, once-keyed per side. That fee is **not**
  expiry-aware: a near and a deferred contract of equal notional pay the same.
- The `EXCHANGE_FEE_BPS` docstring itself calls it provisional.

## Verdict

**Gap (F1, Low).** The named `CONTRACT_FEE_BANDS` is real and reaches cash, but
only for contract rails, not for futures curve trades; there is no expiry-aware
fee on a futures entry. An agent cannot price the cost difference between near
and deferred trades beyond notional.

## Fix

If expiry-aware fees are intended, add a futures fee schedule keyed by days to
expiry and apply it in `buy_futures`/`close_position` through the same
once-keyed `postExchangeFee`; otherwise document that futures fees are flat and
`CONTRACT_FEE_BANDS` is contract-only.

## Evidence

Source-verified: `engine/calibrated-finance.ts#CONTRACT_FEE_BANDS`,
`engine/marketing-contracts.ts`, `engine/markets.ts#EXCHANGE_FEE_BPS`,
`#postExchangeFee`.
