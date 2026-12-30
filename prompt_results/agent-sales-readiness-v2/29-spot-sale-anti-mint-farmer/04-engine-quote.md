# 04 — Engine quote

**Stage question:** trace `sellSpotLot` and `counterpartySalePriceCents` to the
single authoritative per-unit price actually paid.

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-anti-mint-loop.ts`, `--seed 1`)

## The live price chain

1. `sell_spot` computes a base quote with `marketPrice(state.market,
   marketCropId)` and multiplies once by the destination buyer-standing
   multiplier (`markets-tool-sell-spot.ts:467-485`: `destQuote = round(rawQuote *
   destStanding.priceMultiplier)`).
2. For non-bushel lots it converts the catalog per-unit quote on test weight.
3. It calls `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:645`)
   with `basePriceCentsPerUnit: unitPrice` and `marketPriceCentsPerUnit:
   unitPrice`. That function may clamp the payable down to
   `gradeAdjustedMarketPriceCents` but never above it: the branch at
   `market-sale-paths.ts:871` takes
   `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` unless a
   state-derived factor > 1 applies. A booked lot value can only lower the
   quote, never raise it.
4. Certification premium and the bounded advice multiplier
   (`ADVICE_SALE_PRICE_CAP_BPS` = 100 bps) are applied to `effectivePrice`
   (`markets-tool-sell-spot.ts:667-692`).
5. `sellSpotLot` (`src/farmbench/engine/markets.ts:951`) is the single
   settlement function: it re-derives the canonical quote with
   `spotQuoteForLot` (`:1035`) and forces `settlementPriceCents =
   authoritativePriceCents` whenever `effectiveGradeForLot(lot) === 'sample'`
   or `priceIsStateDerived === false` (`:1057`). `sell_spot` passes
   `priceIsStateDerived = true` (`markets-tool-sell-spot.ts:769`) because
   `effectivePrice` already came from the canonical reader.
6. `sellSpotLot` is the settlement authority for every live outlet:
   `markets.ts:281`, `markets.ts:1329`, `markets-tool-sell-spot.ts:769`,
   `market-channels.ts:1373`, `logistics.ts:2051`, `advanced-systems.ts:813`,
   `community.ts:766`, `community.ts:1131`, `lease-engine.ts:1365`,
   `market-system.ts:2010` (limit fills) and `marketing-contracts.ts:1421`.
   Every one of them passes a state-derived price and `true`.

## Seed-1 probe evidence

- `ENGINE_QUOTE_SALE` (10,000 bu corn lot, sell 2,500 bu):
  `priceCentsPerUnit: 460`, `effectivePriceCentsPerUnit: 460`,
  `paidQuantity: 2483.125`, `grossRevenueCents: 1,142,238`,
  `dryingFeeCents: 7,500`, `revenueCents: 1,134,738`,
  `frictionCents: 2,840`, `netRevenueCents: 1,131,898`, and `cashDelta:
  1,131,898` — exactly the quote math, not a caller value.
- `SELL_SPOT_LOT_CLAMP` (direct engine call, `priceIsStateDerived` toggled):

  | caller price | flag | revenue for 100 bu |
  |---|---|---|
  | 9,999 | `false` | 46,000 (= 100 × 460 quote) |
  | 9,999 | `true` | 999,900 |

  So the clamp is real: a caller mark cannot settle unless the engine path
  asserts it is state-derived.
- `COUNTERPARTY_HELPER`: after the sale raised elevator standing, the unused
  helper returned `461` and `spotQuoteForLot` returned `461` — the two formulas
  agree, but only the latter is on the live path.

## What is broken

### Q-1 — `counterpartySalePriceCents` is a dead published helper (High)

The doc (`lat.md/events-markets.md#Markets and prices`) and the prompt name
`src/farmbench/engine/market-system.ts#counterpartySalePriceCents` as the
state-derived counterparty quote. It is defined at
`market-system.ts:1521` and referenced **only by a unit test**
(`tests/unit/engine/p2-observation-market-paths.test.ts:11,52,68,70`). No
`src/` code calls it. The live path uses
`marketPrice` + `getBuyerStanding` + `spotQuoteForLot` instead. It is therefore
a published function with no live caller — a defect to record per the prompt's
rule.

Fix: either wire `counterpartySalePriceCents` into the quote path
(`spotQuoteForLot` / `sell_spot` replacing the ad-hoc `destQuote` composition)
or delete the export and the doc citation. The prompt's audit should then cite
`spotQuoteForLot` as the single authority.

## Bottom line

The engine quote is real and authoritative: `sellSpotLot` clamps a caller price
to `spotQuoteForLot`, the live `sell_spot` path composes `effectivePrice` from
engine state only, and the paid price is the quoted 460 c/bu. The named
counterparty helper is dead code. See
[findings-and-fixes.md](findings-and-fixes.md) F-01.

