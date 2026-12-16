# Stage 3 — Advice observation

**Question:** does `adviceObservation` produce a seeded noisy signal with the
documented bias and lag?

## What the source shows

- `src/farmbench/engine/info-network.ts#adviceObservation` pulls the reported
  value toward the source bias with noise scaled by `1 - accuracy`, rounds to
  two decimals, and publishes a coarse band in 0.25-unit buckets whose floor is
  `#MIN_ADVICE_ERROR_BAND_MULTIPLIER` (0.15). The band is derived from published
  parameters and the reported value, **never** the realized noise draw, so
  `value ± errorBand` cannot recover hidden truth.
- `#adviceBiasScore` caps `accuracy - bias` to 0..1 and
  `#adviceConflictDiscount` discounts input-selling sources to 0.9.
- Lag is applied by `src/farmbench/tools/registry/info-advice.ts`: `advisedLagDays`
  resolves the source lag (reduced by subscriptions), the read is staged, and
  staleness noise is scaled by `1 + lagDays * 0.15`. Delivery is resolved by
  `src/farmbench/engine/market-advice.ts#advanceAdviceNight` at `dueAt =
  addInfoDays(current, lagDays)`.
- The immediate observation is marked provisional (`decisionUsable=false`); only
  the delivered signal is usable.

## Verdict

**Works.** Bias, accuracy and lag all shape the signal, and the error band is
honest (does not leak the draw).

## Evidence

Source-verified: `engine/info-network.ts#adviceObservation`,
`tools/registry/info-advice.ts`, `engine/market-advice.ts#advanceAdviceNight`.
