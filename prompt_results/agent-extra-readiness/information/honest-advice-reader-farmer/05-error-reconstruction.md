# Stage 5 — Error reconstruction

**Question:** can a published absolute error plus a known realized value solve for hidden truth?

**Source-verified — no, on the documented `value ± errorBand` route.** Two independent protections:

1. `adviceObservation` never publishes the realized error. `errorBand` is `ceil(bound × 4)/4` from `(|bias| + spread) × max(1,|value|) × 1.5 × fidelity`, not `|value − truth|`. The noise draw enters only `value`, and the seed is not exposed to the tool caller.
2. `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` (`info-network.ts:276`) keeps even fidelity-tightened bands coarse; the band is rounded up into 0.25-unit buckets, so subtracting it from `value` yields an interval, not a point.

For the delivered-signal path, `market-advice.ts#advanceAdviceNight` (lines 317-397) recomputes the observation at `dueAt` from the **stored** `noise` and `fidelity` and the then-current `adviceTopicTruth`, again publishing only `value`/`errorBand`. `adviceSaleDecision` refuses unknown or stale references and `adviceSalePriceMultiplier` (`market-advice.ts:438-455`) clamps any price drift to `ADVICE_SALE_PRICE_CAP_BPS`, so a reconstructed guess cannot be pushed into settlement.

**Residual (Low):** `value/(1+bias)` is a close approximation of truth for low-bias sources once noise is small; the noise term still prevents an exact algebraic solution, but repeated observations of a slowly-moving truth could converge. This is inherent to publishing a biased point estimate; quantizing `value` as well as the band would remove the channel.

**Verdict:** the algebraic-reconstruction guarantee holds for the published band. No high/medium finding.
