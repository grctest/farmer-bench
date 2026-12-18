# Stage 2 — Source table

**Question:** does `PUBLISHED_ADVICE_SOURCES` carry real accuracy, bias and lag
values?

**Verdict: WORKS-WITH-CAVEATS.** The table is real, explicit and live, but the
numbers are uncalibrated and `accuracy` does not mean what its comment says.

## What the docs promise

`lat.md/information-programs.md` says eight sources publish accuracy 0.55–0.9,
bias 0.01–0.2, cost, lag and a conflict flag, and that lag schedules delivery
while scaling staleness noise. `lat.md/validity.md` records that the
`market-analyst-accuracy` and `market-analyst-bias` bands are unobserved blockers.

## What the code does

`src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` (info-network.ts:51–132)
holds eight rows:

| id | accuracy | bias | cost¢ | lag d | owner h | sells recommendation |
|---|---|---|---|---|---|---|
| neighbour_coffee | 0.55 | 0.08 | 0 | 1 | 0.25 | no |
| extension_bulletin | 0.78 | 0.02 | 0 | 3 | 0.25 | no |
| crop_consultant | 0.86 | 0.12 | 15 000 | 1 | 1 | yes |
| herd_veterinarian | 0.9 | 0.04 | 25 000 | 1 | 1.5 | no |
| farm_lender | 0.72 | 0.15 | 0 | 2 | 0.5 | no |
| equipment_dealer | 0.65 | 0.2 | 0 | 0 | 0.25 | yes |
| market_analyst | 0.6 | 0.1 | 50 000 | 1 | 0.25 | no |
| paid_weather_service | 0.82 | 0.01 | 2 000 | 0 | 0 | no |

Live callers: `#adviceSource` is read by `get_advice`, `market-advice.ts`,
`consultation.ts`, `equipment-advice.ts` and `quote.ts`; `#seededBriefingRumours`
uses `#rumourReliability`; `#adviceObservation` is called by `get_advice` and by
`#advanceAdviceNight` (`src/farmbench/engine/finance-system.ts:185`).

### Accuracy is documented as a hit probability but implemented as a noise scale

`AdviceSource.accuracy` is commented "Published probability that the source's read
is directionally right" (info-network.ts:25–26). Nothing in the engine draws or
checks a direction against that probability. `#adviceObservation` uses it only as
`spread = 1 - accuracy` to scale the noise term:

```
value = truth * (1 + bias) + noise * spread * |truth|        (info-network.ts:442–445)
```

So accuracy changes how noisy the value is, not whether it points the right way.
A high-accuracy source with the same bias is simply a tighter estimate of
`truth * (1 + bias)`.

### Bias is a one-way level shift

Every published bias is positive. Because the value is multiplied by
`(1 + bias)`, the price signal sits above the engine quote on average, and the
sale multiplier (`src/farmbench/engine/market-advice.ts#adviceBoundedMultiplier`,
market-advice.ts:533–555) clamps the drift to ±1%. A seed-1 pure-function probe
over 10,000 draws per source (`adviceObservation` → `adviceSalePriceMultiplier`
with each source's own lag and quality) produced:

```
source,accuracy,bias,lag,meanMult,pPlus1,pMinus1
neighbour_coffee,0.55,0.08,1,1.00329,0.664,0.335
extension_bulletin,0.78,0.02,3,1.00082,0.541,0.459
crop_consultant,0.86,0.12,1,1.01000,1.000,0.000
herd_veterinarian,0.9,0.04,1,1.00404,0.702,0.297
farm_lender,0.72,0.15,2,1.00723,0.861,0.138
equipment_dealer,0.65,0.2,0,1.01000,1.000,0.000
market_analyst,0.6,0.1,1,1.00435,0.717,0.282
paid_weather_service,0.82,0.01,0,1.00069,0.534,0.466
```

Every source has a positive expected multiplier, and the two most biased,
conflicted sources (`crop_consultant`, `equipment_dealer`) get the maximum +1%
on every draw. An agent that corrects the published bias by dividing the value by
`1 + bias` would get a symmetric, zero-mean multiplier and therefore a negative
expected return after fees.

### Lag is real

`lagDays` is used for `dueAt = addInfoDays(current, lagDays)`
(`market-advice.ts:328`) and for `stalenessMultiplier = 1 + lagDays * 0.15`
(`info-advice.ts:580`). A lag-1 read bought on day 1 was delivered on day 2 in the
seed-1 dispatcher probe; a lag-3 read from `extension_bulletin` arrives three
days later and is noisier.

## What works

- The table is explicit, immutable-by-convention and consumed by both the read
  and settlement paths.
- Lag reaches delivery and noise; bias reaches the signal; accuracy reaches the
  noise spread.
- The values are honestly tagged provisional and the two analyst bands are
  already tracked as blockers.

## What is broken or missing for an AI agent

- `accuracy` cannot be used as a hit probability; an agent that plans around
  "0.9 accurate" will be wrong.
- Bias systematically improves the mechanical sale multiplier, so the source
  ranking an agent sees is not the ranking it should follow.
- Seven of eight rows have no register or calibration band.

## Fixes

- Either rename the field to a noise parameter (`noiseSpread`) or implement it as
  a directional hit rate used by the sale decision.
- Bias-correct the value before it reaches `adviceSalePriceMultiplier`, or make
  bias reduce the applied multiplier.
- Register all eight rows; keep the two analyst blockers as they are.

Related findings: F3, F7.
