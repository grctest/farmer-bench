# Path 1 - Price cap on advice-led spot sales

Claim under test: `ADVICE_SALE_PRICE_CAP_BPS` must bound an advice-led spot
sale (`lat.md/marketing-channels.md#Advice-led spot decisions`).

## Source evidence (source-verified)

- `ADVICE_SALE_PRICE_CAP_BPS` = 100 (1%) in
  `src/farmbench/engine/market-advice.ts:65`.
- `adviceSalePriceMultiplier` (`market-advice.ts:521`) returns 1 for non-price
  topics; otherwise `adviceBoundedMultiplier(value, enginePrice, capBps)`:
  `cap = min(100, clamp(callerCap, 0, ...)) / 10_000`, `drift = (value -
  enginePrice)/enginePrice`, `bounded = clamp(drift, -cap, +cap)`, returning
  `round((1 + bounded) * 10_000)/10_000`.
- `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:703`)
  applies that multiplier only when `adviceSaleDecision` resolved a fresh price
  signal; the applied cap is echoed as `appliedCapBps`.
- The signal's own `capBps` is clamped to the published cap when the signal
  record is projected (`market-advice.ts:734-736`), so a forged stored cap
  cannot exceed 1%.

## Observed state changes

The sale settles at the engine quote times a factor in `[0.99, 1.01]`; the
ledger memo records the applied signal via `adviceSaleMemo`.

## Rejection codes

`UNKNOWN_ID`, `STALE_ADVICE`, `INVALID_SALE` (`ADVICE_SUBJECT_MISMATCH`) - a
signal grounded in another crop never reaches the multiplier.

## Score effect

At most a 1% improvement (or worsening) on one sale; the multiplier can never
be dialled by the caller.

## Verdict

PASS (source-verified).
