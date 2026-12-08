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
- Re-verified: the success payload still echoes `advicePriceMultiplier` only
  when it differs from 1 and never echoes `capBps`
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:877`); the cap is
  `ADVICE_SALE_PRICE_CAP_BPS = 100` (`src/farmbench/engine/market-advice.ts:68`),
  and the delivered-signal view clamps and publishes `capBps`
  (`market-advice.ts:724-727`) (source-verified).
- Fix assessment: Valid as written. The suggested expression is
  state-derived (`signalDecision.signal.capBps`) and cannot be set by the
  caller. Regression to watch: omit the field entirely for non-price topics
  rather than emitting `capBps: 0`.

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
- Re-verified: `advanceAdviceNight` writes `lastPriceSignal: latest` but never
  clears it when that ref is evicted from `boundedSignals`
  (`src/farmbench/engine/market-advice.ts:442-468`), and `adviceSaleDecision`
  still resolves the legacy pointer by `signalRef` (`:481-486`) before the
  freshness check (`:494-496`) (source-verified). `MAX_DELIVERED_ADVICE_SIGNALS`
  is still 24 (`:58`).
- Fix assessment: Valid as written. Clearing the pointer in
  `advanceAdviceNight` is the smallest fix; making `adviceSaleDecision` consult
  only `deliveredSignals` also works but changes the legacy-read behaviour, so
  the pointer cleanup is preferred. Regression to watch: the delivered-signal
  view at `:702` also reads `lastPriceSignal`, so it must tolerate the cleared
  pointer.

## New findings (enhancement pass)

No new findings. Re-reading `market-advice.ts`, `info-network.ts`, `info-sensors.ts` and `markets-tool-sell-spot.ts` found no additional defect meeting the evidence standard; the two Low disclosure gaps above are the complete set.

## Counts

Critical 0, High 0, Medium 0, Low 2.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F-33-1 | Confirmed (source-verified); fix valid |
| F-33-2 | Confirmed (source-verified); fix valid (prefer clearing the legacy pointer) |

Counts: confirmed 2, corrected 0, invalidated 0, new 0. Runtime not re-probed.
