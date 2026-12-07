# Findings and fixes

Ranked by severity. Every finding is **source-verified**; none is runtime-probed.

## F-33-1 (Low) — Spot sale result does not echo the applied cap

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  (result payload around `:876`); cap defined at
  `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`.
- Why: `market-advice.ts` documents that the sale "must echo the applied
  multiplier in its result" and delivered signals publish `capBps`. The sale
  result echoes `advicePriceMultiplier` only when it differs from 1, and never
  echoes `capBps`. An agent cannot see from the *sale* result what ceiling was
  applied, only the multiplier.
- Exact fix: add `capBps: signalDecision?.ok === true ? Math.min(ADVICE_SALE_PRICE_CAP_BPS, Math.max(0, signalDecision.signal.capBps ?? ADVICE_SALE_PRICE_CAP_BPS)) : undefined`
  to the success `data` in `sellSpotToolEntries`.
- Positive regression: a fresh price signal sale returns `capBps: 100` beside
  `advicePriceMultiplier`.
- Negative regression: a non-price signal returns no `capBps` and multiplier 1;
  a forged ref still returns `UNKNOWN_ID` with no pricing fields.

## F-33-2 (Low) — Legacy `lastPriceSignal` outlives bounded-map eviction

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/market-advice.ts#adviceSaleDecision`
  (`:481-486`), `#MAX_DELIVERED_ADVICE_SIGNALS` (`:58`).
- Why: delivered signals are evicted from the 24-entry map, but
  `lastPriceSignal` is a separate pointer that `adviceSaleDecision` still
  resolves. Eviction therefore does not actually retire the newest signal, and
  the "bounded map" guarantee is weaker than documented.
- Exact fix: in `advanceAdviceNight`, also drop `lastPriceSignal` when its
  `signalRef` is no longer a key of `boundedSignals`; or have
  `adviceSaleDecision` consult only `deliveredSignals`.
- Positive regression: after 24 newer signals, the oldest ref returns
  `UNKNOWN_ID`.
- Negative regression: the most recent signal still resolves and stays saleable.

## Counts

Critical 0, High 0, Medium 0, Low 2.
