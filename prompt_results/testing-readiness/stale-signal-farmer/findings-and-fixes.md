# Findings and fixes - stale-signal farmer

Ranked by severity; all evidence source-verified in this checkout. No runtime
probe was possible (Bun is not installed in this environment).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Low | `adviceObservation` (`src/farmbench/engine/info-network.ts`) computes the band from `max(1, |rounded|)`; when the reported value crosses zero the scale jumps from 1 to the value, so the band can widen discontinuously between adjacent days and make a cross-day intersection less informative than the published accuracy suggests. | Use a continuous scale such as `max(0.25, |rounded|)` in the bound and document it in `lat.md/information-programs.md#Advice and rumours`; no settlement change. |
| F2 | Info | `adviceSalePriceMultiplier` (`src/farmbench/engine/market-advice.ts:521`) trusts `signal.capBps` up to the published cap; the stored signal is clamped at projection time, so a hand-built `PriceSignal` from a direct engine caller could only ever be capped again by `min(ADVICE_SALE_PRICE_CAP_BPS, ...)`. No bypass exists, but the double clamp is implicit. | Add a one-line comment at `adviceBoundedMultiplier` stating the double clamp, or drop `capBps` from the signal and always use the constant. |

## What held

- `ADVICE_SALE_PRICE_CAP_BPS` (100 bps) bounds the sale multiplier; the signal's
  own cap is clamped to the same value.
- Forged references return `UNKNOWN_ID`; expired ones `STALE_ADVICE`; both
  before any cash moves. The three-day window is inclusive and only persisted,
  delivered signals resolve.
- Sensor stacking floors at 0.15 and the advice band multiplier floors at 0.15.
- The band is a function of published accuracy/bias/fidelity and the rounded
  value - never the hidden noise draw - and accuracy is never 1 in the catalog.
