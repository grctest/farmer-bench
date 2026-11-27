# Stage 4 — Observation shape

**Question:** which fields does `adviceObservation` publish, and which are concealed?

**Source-verified.** `src/farmbench/engine/info-network.ts#AdviceObservation` (lines 290-303) declares exactly: `sourceId`, `kind`, `value`, `errorBand`, `accuracy`, `bias`, `conflictOfInterest`. There is no `truth` or `realizedError` member. `#adviceObservation` (lines 315-354) computes:

- `value = round(truth × (1 + bias) + noise × (1 − accuracy) × |truth|, 2)` — the reported, biased read;
- `errorBand = ceil((|bias| + spread) × max(1, |value|) × 1.5 × fidelity × 4) / 4` — a **coarse 0.25-unit bucket** derived only from published source parameters and the reported magnitude, with fidelity floored at `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` (line 276);
- `accuracy`, `bias`, `conflictOfInterest` copied from the published catalog.

The source comment (lines 270-288) states the design intent explicitly: publishing an exact `error` would let a reader recover truth as `value ± error`. The realized noise draw is never stored in the observation.

Live callers: `src/farmbench/tools/registry/info-advice.ts:482` (immediate read) and `src/farmbench/engine/market-advice.ts:334` (delivered signal). Both publish only the observation object; `adviceSaleDecision` (`market-advice.ts:399-423`) returns the same shape.

**Verdict:** the withholding contract is real. The residual risk is that `value` itself carries a biased, noise-scaled version of truth (low), and that `topicData` publishes raw weather truth (stage 8, high).
