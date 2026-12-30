# Stage 3 — Advice generation and error band

Scope: verify `advisorAdvice`/`adviceObservation` and
`adviceQualityMultiplier` draw a seeded, bounded noisy recommendation with the
published accuracy and bias, and that `MIN_ADVICE_ERROR_BAND_MULTIPLIER` is
respected.

Evidence class: **source-verified**. Runtime probe: not performed.

## Generation path

Provisional (same-day) read:

1. Noise draw in `info-advice.ts` (lines 618–630):
   `uniform(seed, 'advice', day, rngPhaseCoordinate(year, phase, 'advice',
   source.id), 0) * 2 - 1` → `[-1, 1)`, multiplied by
   `fidelityMultiplier * stalenessMultiplier`.
2. `fidelityMultiplier = max(0.15, min(1, sensorMultiplier *
   subscriptionMultiplier * adviceQualityMultiplier(source.id) *
   adjustedRiskRate(1, knowledgeFlags)))` (lines 595–610).
3. `adviceQualityMultiplier('extension_bulletin')`
   (`info-network.ts` line 549) = `accuracy - bias = 0.78 - 0.02 = 0.76`
   (conflict discount is 1 because `sellsRecommendation` is false).
4. `stalenessMultiplier = 1 + lagDays * 0.15 = 1.45` (line 617).
5. `adviceObservation(sourceId, truth, noise, fidelity)` (line 432):
   `spread = 1 - accuracy = 0.22`;
   `value = truth * (1 + 0.02) + noise * 0.22 * |truth|`; rounded to 2 dp.

With no sensors/subscriptions/knowledge flags: `fidelity = 0.76`, so
`noise ∈ [-1.102, 1.102)`. `value/truth ∈ [1.02 − 0.2424, 1.02 + 0.2424] =
[0.7776, 1.2624]`.

## Error band

`MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` (line 405) is applied as a floor via
`fidelity = max(0.15, min(1, fidelityMultiplier))` (line 447). The published
band is
`bound = (|bias| + spread) * max(1, |rounded|) * 1.5 * fidelity`, rounded up to
0.25-unit buckets (`errorBand = ceil(bound*4)/4`). It derives from published
parameters and the reported value, never the realized noise draw.

For `extension_bulletin` near unit value: `bound = 0.24 * 1 * 1.5 * 0.76 =
0.2736` → `errorBand = 0.5`.

## Assessment

- Seeded and deterministic for a fixed seed and phase coordinate: yes.
- Bounded: yes (noise clamped by `fidelity <= 1`, band floored at 0.15).
- Published accuracy/bias consumed by both the value and the band: yes.
- **`EB-05` (High):** `accuracy` only scales the multiplicative noise width; it
  is not a directional probability. Because `1 + bias − spread*fidelity*staleness
  = 1.02 − 0.2424 = 0.7776 > 0`, `value` has the same sign as `truth` for every
  draw, so a read is directionally correct ~100% of the time rather than the
  published 0.78.
- **`EB-11` (Low):** the noise coordinate is phase-keyed
  (`rngPhaseCoordinate`) while the dedupe key is day-keyed, so the same day's
  read yields a different value in another phase.

## Gate: effective — PARTIAL

The value and band are produced and persisted, but the error model's advertised
meaning (0.78 directional accuracy) is not realized.
