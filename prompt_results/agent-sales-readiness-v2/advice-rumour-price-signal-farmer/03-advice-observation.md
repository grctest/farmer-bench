# Stage 3 — Advice observation

**Question:** does `adviceObservation` produce a seeded noisy signal with the
documented bias and lag?

**Verdict: WORKS, WITH AN INVERTED QUALITY FACTOR.** Bias, seeded noise, lag and
the coarse band are all real. The multiplier that folds source quality into
fidelity points the wrong way.

## What the docs promise

`lat.md/information-programs.md`: `adviceObservation` pulls the reported value
toward the source bias with noise scaled by `1 - accuracy`, rounds to two
decimals, and publishes a coarse band in 0.25-unit buckets floored by
`MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15`. The band comes from published
parameters, never the realized noise draw. `lat.md/scheduler.md` (Economy,
information and capacity) repeats that the band cannot algebraically recover
hidden truth.

## What the code does

`src/farmbench/engine/info-network.ts#adviceObservation` (info-network.ts:429–468):

- validates finite `truth` and `noise`;
- `spread = 1 - accuracy`;
- `value = truth * (1 + bias) + noise * spread * |truth|`, rounded to 2 dp;
- clamps the fidelity multiplier to `[MIN_ADVICE_ERROR_BAND_MULTIPLIER, 1]`;
- `errorBand = ceil((|bias| + spread) * max(1, |rounded|) * 1.5 * fidelity * 4) / 4`.

`get_advice` builds the noise from the `advice` RNG stream, scaled by the sensor,
subscription, source-quality and knowledge-flag factors and by
`stalenessMultiplier = 1 + lagDays * 0.15`
(`src/farmbench/tools/registry/info-advice.ts:560–603`). It records the
observation in an `AdviceRead` and stages a `PendingAdviceRequest` carrying the
noise and fidelity; `#advanceAdviceNight` materialises the delivered
`PriceSignal` with the same captured noise (`market-advice.ts:371–425`).

### The quality multiplier is inverted

`#adviceQualityMultiplier` returns `clamp(accuracy - bias) * (sells ? 0.9 : 1)`
clamped to `[0.15, 1]` (info-network.ts:490–498) — a *quality* score where higher
is better. It is then multiplied into the same chain as sensor, subscription and
knowledge-flag multipliers (info-advice.ts:560–569), where lower means *less
noise*, and the same number multiplies the published `errorBand`
(info-network.ts:453–458). So a better source gets more noise and a wider band.

The same helper is consumed by `src/farmbench/engine/equipment-advice.ts` as a
quality term (`quality = accuracy * fidelity * (1 - bias)`, equipment-advice.ts:47–53),
which only makes sense if higher is better. One helper cannot be both.

Seed-1 pure-function probe (`adviceObservation` at each source's actual quality
versus at fidelity 1):

```
source quality bandAtQuality bandAtFidelity1
neighbour_coffee 0.47 202 429.5
extension_bulletin 0.76 139.75 183.75
crop_consultant 0.666 145.5 218.5
herd_veterinarian 0.86 94 109.25
farm_lender 0.57 211.5 371
equipment_dealer 0.405 200.5 495
market_analyst 0.5 206.25 412.5
paid_weather_service 0.81 116.75 144
```

The worst-quality source (`equipment_dealer`, 0.405) gets its band cut by 59.5%;
the best (`herd_veterinarian`, 0.86) by only 14%. That is the opposite of the
function's own comment ("Biased or conflicted sources tighten the published error
band less than clean, accurate ones").

### The band is not a guaranteed bound but does cover in the probe

The `AdviceObservation` comment says the scale "is not a guaranteed upper bound".
A seed-1 probe at lag 1 over 10,000 draws found the band covered the realized
error 100% of the time for `neighbour_coffee`, `market_analyst` and
`herd_veterinarian` (worst error/band 0.65–0.67). That is honest: it is a coarse
scale, not a theorem.

## What works

- Seeded noise comes from a registered `advice` stream; no hidden truth or noise
  draw is published.
- Bias and lag reach the value; the band is derived from published parameters.
- The fidelity floor of 0.15 prevents a paid multiplier from narrowing the band
  to zero.

## What is broken or missing for an AI agent

- The published precision ordering is inverted: paying for a subscription or
  holding a knowledge flag narrows the band (correct), but choosing a
  higher-quality source widens it (wrong).
- `MIN_ADVICE_ERROR_BAND_MULTIPLIER` is applied as a floor on fidelity; because
  fidelity multiplies the band, the floor also caps how much the band can be
  narrowed by source quality, but in the wrong direction.
- The `AdviceRead` cap is 16 (`src/farmbench/engine/info-state.ts:205–245`); a
  busy advice day silently drops older reads.

## Fixes

- In `get_advice`, use a noise multiplier derived from `1 - adviceQualityMultiplier(source.id)`
  (or divide the noise by the quality) while keeping `equipment-advice.ts` on the
  quality scale.
- Multiply `errorBand` by the same noise multiplier, never by the raw quality.
- Add a unit guard: for two sources, the lower-quality one must not publish a
  smaller band at equal |noise|.

Related findings: F2, F3.
