# Stage 3 - Advice generation and error band

Verdict: **Partially functional**.

## Claim under test

`advisorAdvice`/`adviceObservation` and `adviceQualityMultiplier` draw a seeded, bounded noisy
recommendation with the published accuracy and bias, and `MIN_ADVICE_ERROR_BAND_MULTIPLIER` is
respected.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Seeded draw | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` 579-596 (`uniform(seed,'advice',day,...)*2-1`) | source-verified |
| Bounded | same; multiplied by `fidelityMultiplier` and `stalenessMultiplier` | source-verified |
| Accuracy/bias shape the value | `src/farmbench/engine/info-network.ts#adviceObservation` (445-484): `spread = 1 - accuracy` (458), `value = truth*(1+bias) + noise*spread*|truth|` (460-461) | source-verified |
| Quality multiplier | `#adviceQualityMultiplier` (506-514) = clamp(biasScore*conflict, 0.15, 1); folded at 559-568 | source-verified |
| Band floor | `#MIN_ADVICE_ERROR_BAND_MULTIPLIER` (404) = 0.15, clamped at 465-468 and 559-568 | source-verified |
| Band from published parameters only | 469-474 | source-verified |

## Arithmetic (seed-independent)

For `extension_bulletin`: bias 0.02, spread 0.22, `adviceQualityMultiplier` = clamp(0.78-0.02) =
0.76, staleness = 1 + 3*0.15 = 1.45. So

    value / truth = 1.02 + draw * 0.22 * fidelity * 1.45,  draw in [-1, 1)
                   in [1.02 - 0.2425, 1.02 + 0.2425] = [0.7775, 1.2625]

for any truth != 0: the sign always matches truth.

## Findings

### EB-05 (High) - realized directional correctness is 100%, not the published 78%

`AdviceSource.accuracy` is documented as the probability that the read is directionally right
(`info-network.ts` 28-29), but the bounded perturbation (460-461) never crosses zero (envelope
0.7775..1.2625), so the sign is always correct. The 0.78 figure does not describe the read
distribution; the same envelope argument holds for every source.

Fix: make a seeded miss able to flip direction at rate `1 - accuracy`, or re-document `accuracy`
as a noise-scale parameter. Owner: `src/farmbench/engine/info-network.ts#adviceObservation`.

Positive regression: fixed seed, 1,000 draws, share of non-negative values ~0.78 for this source.
Negative regression: `herd_veterinarian` (0.9) ~0.9 and every value inside the error band.

## Notes

Bias is applied with a fixed positive sign (2% upward) and only its magnitude is published;
an agent cannot know the direction. Part of EB-05's disclosure fix.
