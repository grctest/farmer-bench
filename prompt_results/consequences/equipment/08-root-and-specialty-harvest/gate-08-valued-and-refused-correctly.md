# Gate 8 - Valued and refused correctly

Scope: root and flower outlets plus implement sale/collateral must consume the
same grade, contamination, safety and condition truth that the engine persists;
no caller may upgrade a lot or asset by supplying a label or price.

## Implement valuation and collateral

| Path | Truth consumed | Caller control | Source symbol |
|---|---|---|---|
| Machine resale/sale | `fullConditionValueCents` -> `resaleValueAtCondition`; hours/age haircut in `realisticResaleValueCents` | none; caller price is not read | `machinery.ts:506`, `:492-518` |
| Auction | `auctionRealisedGrossCents` buys at the stable full-condition basis; `auctionSettlement` applies 3% commission + 15,000c transport | reserve/commission/shrink are engine-owned | `machinery.ts:1954`, `auctionSettlement` |
| Pledged machine | `lienSaleGuard`/`lienSaleStatusForLot` refuse without a recorded release | none | `lender.ts` |
| Structure sale (cooler/cellar) | `structureResaleValueAtCondition` from the same basis | price echoed as ignored | `machinery.ts:527`, `structures.ts` |

## Root lots

| Outlet | Grade/refusal truth | Caller control | Source symbol |
|---|---|---|---|
| `sell_spot` | `effectiveGradeForLot(lot)` -> `settledLotPriceCents`; payable = lower of booked value and graded quote | caller price only if `priceIsStateDerived`; a raw caller mark never settles | `spotQuoteForLot` (`markets.ts:843`), `sellSpotLot` (`:932-1043`) |
| `sell_direct` channels | channel grade table + `lotQualityPricingInputs` (DON, splits, FM, moisture, bruise, protein, refusal reason) | caller grade ignored; `directSaleEffectiveGrade` is engine-derived | `market-channels.ts:169-200` |
| Refused lot | `cropQualityRefusal` has rows for dry_bean and barley; **no potato or sugar-beet row** | none | `crop-quality.ts:2309-2404` |
| Potato outlet matrix | `POTATO_GRADE_OUTLET_ROWS`/`potatoOutletGradeDecision` (processor refuse sample, others discount) | **advisory only** - only `cropQualitySaleOverlay` reads it | `crop-quality.ts:2413-2429`, `:2453-2530`, consumer `observe-views.ts:1317` |
| Collateral | `collateralOutletLotDecision` reads persisted refusal; refused lot pledges at zero | none | `lender.ts`, `compliance-trade.md` |

## Flower lots

| Outlet | Grade/refusal truth | Caller control | Source symbol |
|---|---|---|---|
| `florist_direct` | `persistedFlowerSaleGrade` (stamped grade, else snapshot, floor cull) + GRADE_DISCOUNTS + standing | caller grade/price ignored | `market-channels.ts:148-200`, `markets.json:101-116` |
| `flower_cull` | cull-only grade; -60% | none | `markets.json:117-132` |
| `settle_florist_demand` | `flowerLotHoldingFailed ? 'cull' : persistedFlowerSaleGrade` | caller headroom/price ignored | `flower-enterprise.ts:519-574` |
| Demand cap | `floristDemandCapBunches` (120-480) enforced only here | caller cap ignored | `flower-enterprise.ts:430-468` |
| Disposal | 25c/bunch once-keyed | none | `flower-enterprise.ts:680-745` |
| Cooler condition | Applied in Night decay and in `settleFloristDemand`, **not** in the `sell_direct` channel path | none needed if parity fixed | `infrastructure-assets.ts:554` |

## Findings

- **F-08-10 (High):** a flower lot held in a failed cooler can still settle at its
  premium persisted grade through `sell_direct`/`florist_direct`, because
  `flowerLotHoldingFailed` is consulted only by `settleFloristDemand`
  (`flower-enterprise.ts:524`). The direct path's `directSaleEffectiveGrade`
  (`market-channels.ts:169-200`) never calls it. Fix: force cull when
  `flowerLotHoldingFailed(state, lot)` in `directSaleEffectiveGrade` (or in
  `persistedFlowerSaleGrade` with state).
- **F-08-11 (Medium):** the potato outlet-grade matrix is advisory only; a
  `sample`-grade potato lot is not refused at processor/food_hub/direct_csa.
  `cropQualityRefusal` has no potato row.
- **F-08-12 (Low):** the shared donation/neighbour/feed outlets deliberately skip
  the bushel-only gate (`food-safety.ts:961-965`), so a cull ornamental lot can
  be donated instead of paying the 25c/bunch disposal. The donation standing is
  NAV-neutral, but the disposal cost is avoidable.

## Gate verdict

**Partially passes.** Implement valuation and collateral are single-authority
and caller-proof. Root and flower lot pricing consume persisted grade at the
spot/direct outlets. The failed-cooler grade override is not applied on the
direct flower outlet, and the potato outlet refusal table is not enforced.
