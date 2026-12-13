# Stage 3 - Advice generation and error band

Verdict: **Partially functional**.

## Claim under test

`advisorAdvice`/`adviceObservation` and `adviceQualityMultiplier` draw a seeded, bounded noisy
recommendation with the published accuracy and bias, and `MIN_ADVICE_ERROR_BAND_MULTIPLIER` is
respected.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Seeded draw | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` 579-596: `uniform(seed, 'advice', day, rngPhaseCoordinate(...), 0) * 2 - 1` | source-verified |
| Bounded draw | same: uniform is in [0,1), mapped to [-1,1); multiplied by `fidelityMultiplier` and `stalenessMultiplier` (579-596) | source-verified |
| Accuracy/bias shape the value | `src/farmbench/engine/info-network.ts#adviceObservation` (445-484): `spread = 1 - accuracy` (458), `value = truth * (1 + bias) + noise * spread * |truth|` (460-461) | source-verified |
| Quality multiplier | `src/farmbench/engine/info-network.ts#adviceQualityMultiplier` (506-514) = clamp(biasScore * conflict, 0.15, 1); folded at 559-568 | source-verified |
| Error-band floor | `src/farmbench/engine/info-network.ts#MIN_ADVICE_ERROR_BAND_MULTIPLIER` (404) = 0.15, clamped in `adviceObservation` 465-468 and handler 559-568 | source-verified |
| Band uses published parameters, not the noise draw | 469-474: `bound = (|bias| + spread) * max(1,|rounded|) * 1.5 * fidelity`; rounded to 0.25 buckets | source-verified |
| Published accuracy/bias surfaced | handler 766-767 | source-verified |

## Arithmetic (seed-independent)

For `neighbour_coffee`: bias 0.08, spread 0.45, `adviceQualityMultiplier` = clamp((0.55-0.08)*1)
= 0.47, staleness = 1 + 1*0.15 = 1.15, sensors/subscriptions/flags can only reduce fidelity.
So the realized multiplier on truth is

    value / truth = 1.08 + draw * 0.45 * fidelity * 1.15,  draw in [-1, 1)
                   in [1.08 - 0.243, 1.08 + 0.243] = [0.837, 1.323]

for any truth != 0. The value can never change sign relative to truth.

## Findings

### NC-07 (High) - realized directional correctness is 100%, not the published 55%

`AdviceSource.accuracy` is documented as "Published probability that the source's read is
directionally right" (`info-network.ts` 28-29). The actual read is a bounded uniform perturbation
around `truth * (1 + bias)` (460-461) whose envelope (0.837..1.323 above) never crosses zero, so
the sign always matches truth for this source - including for negative weather truths. The
published 0.55 accuracy is therefore not the realized hit rate, and the same envelope argument
holds for every source (higher accuracy only narrows the envelope). This is a calibration
integrity defect: an agent comparing sources on the published accuracy is comparing numbers that
do not describe the read distribution.

Fix: shape the draw so the published accuracy is the actual probability of a directionally
correct read (e.g. a seeded Bernoulli miss that can flip the sign, with the published error band
covering the miss), or re-document `accuracy` as a noise-scale parameter and stop publishing it
as a hit probability. Owner: `src/farmbench/engine/info-network.ts#adviceObservation`.

Positive regression: across a fixed seed and 1,000 draws for a positive truth, the share of
non-negative values is ~0.55 (+/- sampling band) for `neighbour_coffee`. Negative regression: the
same check for `herd_veterinarian` (0.9) is ~0.9, and every value stays within the published
error band.

## Notes

The bias is applied with a fixed positive sign (8% upward for this source). The profile
publishes the bias magnitude but not its direction; an agent cannot tell that this source always
overstates. Recorded as part of NC-07's disclosure fix.
