# Stage 3 — Price effect

## Scope

Trace `reputationPriceMultiplier` and `counterpartySalePriceCents`; does
reputation change cash?

## The multiplier

`src/farmbench/engine/reputation.ts#reputationPriceMultiplier` (line 103) maps a
0..100 score to `0.95 + score/1000` (0.95 … 1.05), neutral 50 = 1.000. It is
never called directly by sale tools; it reaches settlement through
`buyer-standing.ts#getBuyerStanding` (line 189), which blends the score with
delivery standing and the regulator compliance factor
(`REGULATOR_COMPLIANCE_WEIGHT`, `buyer-standing.ts:113`):

```
priceMultiplier = reputationPriceMultiplier(blendedScore) * regulatorComplianceFactor
```

Probe `MULTIPLIERS`:

| Score | Band | price | terms |
|---|---|---|---|
| 0 | blacklisted | 0.95 | 0.90 |
| 25 | watch | 0.975 | 0.95 |
| 50 | neutral | 1.000 | 1.00 |
| 75 | good | 1.025 | 1.05 |
| 100 | trusted | 1.050 | 1.10 |

## `counterpartySalePriceCents` is dead

`src/farmbench/engine/market-system.ts#counterpartySalePriceCents` (line 1521)
applies `getBuyerStanding(...).priceMultiplier` to the engine market quote.
`rg counterpartySalePriceCents src/` finds **one** occurrence — its own
declaration. The only importer is
`tests/unit/engine/p2-observation-market-paths.test.ts`. No tool, engine path or
observation calls it.

## Where the multiplier actually reaches cash

| Path | Site | Reaches cash? |
|---|---|---|
| `sell_spot` elevator | `markets-tool-sell-spot.ts:473` (`destQuote = rawQuote * destStanding.priceMultiplier`) | **Only the downside** (see clamp below) |
| Forward contract delivery | `marketing-contracts.ts:1299-1302` (`reputationBasePrice = round(effectiveBasePrice * standing.priceMultiplier)`) | **Yes**, both directions |
| `sell_direct` | `market-channels.ts:1287` (`directSalePriceCents(base, premiumPct, standing)`) | Yes — scales the channel premium by `standing/100` |
| `sell_product` (finished goods) | `markets.ts:170-320` | No — pays the flat register price, never reads `getBuyerStanding` |
| `counterpartySalePriceCents` | `market-system.ts:1521` | **No caller** |
| `elevatorSettlementWithReputation` | `elevator.ts:1298` | Advisory only (documented, no live caller) |

## Fixed-seed evidence (`--seed 1`)

`run/probe-reputation-loop.ts` sells 5,000 bu of the same injected corn lot at
five elevator scores (fresh run per arm; the post-sale standing is shown so the
`+2` sale credit is visible):

| Seed score | Quote (`priceCentsPerUnit`) | Effective (`effectivePriceCentsPerUnit`) | Cash delta |
|---|---|---|---|
| 25 | 449 | **449** | 2,209,301 |
| 50 | 460 | **460** | 2,263,794 |
| 75 | 471 | **460** | 2,263,794 |
| 100 | 483 | **460** | 2,263,794 |
| 0 | — (`BUYER_SUSPENDED`) | — | 0 |

### Why the upside is clamped away

`markets-tool-sell-spot.ts:473-476` computes the standing-adjusted `unitPrice`
(483 at score 100) and passes it as `basePriceCentsPerUnit` **and**
`marketPriceCentsPerUnit` to `settledLotPriceCents`
(`src/farmbench/engine/market-sale-paths.ts:645`). That helper derives

```
settledValueCentsPerUnit = valueCents / quantity          // 4,600,000 / 10,000 = 460
gradeAdjustedMarketPriceCents = qualityAdjusted(483, grade)  // 483
payable = Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)  // 460
```

(`market-sale-paths.ts:822, 878`). A real harvested lot's `valueCents` is set
from `crop.base_price * settledValueFactor` at harvest
(`crop-completion-harvest.ts:1550`), which is at or below the base quote — so
`min(book, quote)` is the book value and the reputation premium above neutral is
discarded. The penalty side (score < 50) is paid because the lower quote wins
the `min`.

## Forward-delivery counter-example

`run/probe-contracts-default.ts` signs the same 1,000 bu corn forward with
`spot_elevator` at score 50 and 100 (no moisture shrink; dry lot). The signing
price is identical (481c, reputation-blind), but delivery applies the full
multiplier:

| Score | Status | `settlementCents` | Cash delta |
|---|---|---|---|
| 50 | settled | 423,000 | 280,697 |
| 100 | settled | 444,000 | 301,697 |

(+21,000c = +5% — the full `reputationPriceMultiplier`.) So the price authority
exists, but only the forward path pays the upside.

## Caller price rejection

`sell_spot` with `priceCentsPerUnit: 99999` returns
`INVALID_SALE / CALLER_PRICING_IGNORED` (`ignoredArgs: ["priceCentsPerUnit"]`,
`markets-tool-sell-spot.ts:242-255`). Confirmed in probe `CALLER_PRICE`.

## Verdict

**Partially live.** Reputation changes cash on the downside of `sell_spot`, on
`sell_direct` premiums, and both directions of a forward delivery; the upside of
`sell_spot` is clamped by the lot book value, `sell_product` ignores standing
entirely, and the named `counterpartySalePriceCents` helper is dead code.

See F1 and F2 in [findings-and-fixes.md](findings-and-fixes.md).
