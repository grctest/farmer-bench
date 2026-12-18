# Stage 3 - Price effect: does reputation change cash?

**Intent (docs).** `lat.md/community-welfare.md#Counterparty reputation` and
`lat.md/crops.md#Engine-authoritative settlement`: buyer reputation is applied after the grade floor,
and a caller price never settles. The prompt names
`src/farmbench/engine/reputation.ts#reputationPriceMultiplier` and
`src/farmbench/engine/market-system.ts#counterpartySalePriceCents` as suspects.

## The multiplier and its live callers

`reputationPriceMultiplier(score)` (`src/farmbench/engine/reputation.ts`, lines 103-106) is
`round((0.95 + clamp(score)/1000) * 1000) / 1000`: exactly 1.0 at the neutral 50, 0.95 at 0 and
1.05 at 100.

Live chains (source-verified):

1. **Spot sale.** `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`sell_spot`, order 22)
   reads `getBuyerStanding(state, deliveryDest).priceMultiplier` and multiplies the raw market quote
   once (lines 457-463), then hands the result to `sellSpotLot`. `getBuyerStanding` ->
   `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (lines 153-214) ->
   `counterpartyReputationMultipliers` -> `getReputationScore`.
2. **Spot quote / anti-mint.** `src/farmbench/engine/markets.ts#spotQuoteForLot` (lines 843-928)
   reads `getReputationScore(state, buyerId)` (line 866) and passes `counterpartyScore` into
   `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, which applies
   `reputationPriceMultiplier` at lines 624-638.
3. **Elevator settlement.** `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`) passes
   `counterpartyScore: buyerScore` (line 1788) into the same `settledLotPriceCents`, then applies the
   separate terms multiplier (line 1811).
4. **Forward delivery.** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`
   multiplies the contract base by `standing.priceMultiplier` (lines 1153-1160).
5. **Co-op delivery.** `src/farmbench/tools/registry/community.ts` (`deliver_to_coop`) quotes with
   `spotQuoteForLot(state, lot.id, COOP_DELIVERY_BUYER_ID)` (line 669).

## Fixed-seed dispatcher probe (`seed 1`)

Setup: `createRun({seed:'1'})`, one 1,000 bu corn lot at the elevator inserted into the opening
inventory, elevator score set by `adjustReputation`, then two `end_phase` calls to reach the
evening phase, then `sell_spot {crop:'corn', quantity:100}`.

| elevator score | band | `sell_spot` | settled c/bu | cash delta |
|---|---|---|---|---|
| 20 | watch | OK | 446 | 44,489 |
| 50 | neutral | OK | 460 | 45,885 |
| 80 | good | OK | 474 | 47,281 |
| 100 | trusted | OK | 483 | 48,179 |

The price moves in the documented +/-5% band and the cash posted by the settlement moves with it, so
the price effect is real, not advisory.

## Gaps

- **`counterpartySalePriceCents` is dead.** `src/farmbench/engine/market-system.ts` lines
  1443-1464 define it, but the only caller in the repository is
  `tests/unit/engine/p2-observation-market-paths.test.ts` (lines 52-71); it is not even exported
  through a public barrel. The live math is duplicated in `sell_spot` and the elevator path
  (finding F4).
- **Not every sale prices reputation.** `settle_specialty_contract`
  (`src/farmbench/tools/registry/markets-specialty.ts`, `settledLotPriceCents` at line 1266) passes no
  counterparty score, and `sell_direct` uses the separate delivery-standing curve in
  `src/farmbench/engine/direct-channels.ts` instead of `reputation`. This is defensible if those
  buyers are programs/contacts rather than the reputation graph's counterparties, but it means
  "reputation prices every sale" is true only for the spot/elevator/forward/co-op outlets.
- **Two multipliers on one elevator sale.** See Stage 4 and finding F10.

## Verdict

**Works** for spot, elevator, forward and co-op settlement; one named helper is dead code.
