# Gate 8 - Valued and refused correctly

**Gate question:** do forage lots, feed end use, and implement sale/collateral consume the same quality, moisture, safety and condition truth?

**Verdict: Partially supported.**

Run identity: seed 1, ruleset `realism_v1`, standard opening, observability full, perturbation baseline, difficulty standard, stance pragmatist, 365 days. Runtime not re-probed.

## Consequence record

| Outlet | Public tool/action + schema | Availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state | Observation/alert | Recovery | Buyer/disposal gate | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Forage sale | `sell_forage {product:'hay'|'silage', quantityKg, lotId?}` | Lot exists with enough kg | `markets.ts` handler | Consumes inventory and syncs forage `quantityKg`/`depleted` | Tool | Inventory + forage lot | Sale data `priceCentsPerKg` | n/a | `forageLotSaleBlockReason`, hold, lien, contract review | Cash/crop_sales; NAV via lot | `markets.ts:700-906`; `markets.ts#sellSpotLot` | source-verified |
| Forage sale price | Same | Same | `settledLotPriceCents` | Price = catalog 18c/kg x RFV clamp [0.6,1.2] x (1-spoilageShare), grade from `effectiveGradeForLot`, grade discounts | Tool | Lot `testedRfv`, `storageQuality.storageLossPct`, grade | Quote in result | Test/dry | Grade table | Cash | `market-sale-paths.ts#settledLotPriceCents`; `markets.ts:820-824` | source-verified |
| Forage sale refusal | Same | `lot.unsaleable`, `moisturePct >= 22`, or warm-holding silo risk | Same | Refusal, no cash | Tool | None | `WET_BALING_COMBUSTION_RISK` | Dry/move | Yes - but vacuous for reachable lots (F-07-03) | None | `forage.ts#forageLotSaleBlockReason` | source-verified |
| Feed end use | Night herd tick | Ruminant, winter, stored ration | `consumeStoredForage` | Consumes any hay/silage kg | Livestock Night pass | Herd reserve, inventory | Ration notices | Buy feed | **No refusal** (F-07-01) | Feed expense | `livestock-nutrition.ts:993-1029` | source-verified |
| Donation | `donate {productId, quantity, ...}` | Food-bank intake phase, neighbour kind, traceability, `lotConsumptionBlock` | `communityToolEntries` | Removes quantity, grants standing (NAV-neutral) | Tool | Inventory, donation record | Standing | n/a | Hold/residue/traceability; wet hay not detected by grade alone | No NAV credit | `community.ts:1386-1524` | source-verified |
| Spot / alternate buyer | `sell_spot {crop:'hay', quantity}` | Phase E; needs a market quote | `sellSpotToolEntries` | Would settle through `sellSpotLot` | Tool | Inventory + forage sync | n/a | n/a | No quote for hay at opening -> `INVALID_SALE` | None | `markets-tool-sell-spot.ts:128-286`; `markets.ts#marketPrice` | source-verified |
| Implement resale | `sell_machine {machineId}` | Machine owned, not leased | Machinery tool | Removes machine, posts proceeds | Tool | Fleet, ledger | Sale data | n/a | Lease/lien guards | Cash; NAV machinery bucket | `machinery.ts#resaleValueAtCondition`, `#auctionRealisedGrossCents` | source-verified |
| Auction | `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` | Owned machine | Auction tools | Listing fee, seeded settlement at reserve, relist fee 7,500c once | Tool | Auction record, ledger | Auction notices | Relist | Reserve | Cash; NAV | `machinery-auction.ts` (per `lat.md/tool-catalog.md`) | committed-artifact |
| Collateral | Lien release gate | Lot pledged | `lienSaleGuard` | Refuses sale until release | Sale tools | Programs applications | `SALE_REQUIRES_LIEN_RELEASE` | `pay_off_lien`/`release_lien` | Yes | None until release | `lender.ts#lienSaleGuard` | source-verified |
| Structure value | `sell_structure` | Owned, not in use, not liened | `structuresToolEntries` | Condition-scaled gross less 3% commission and 15,000c transport; posts income/loss | Tool | Structures, ledger | Refusal reasons | Repair first | `structureInUse`, lien | Cash; NAV structures | `machinery.ts#auctionSettlement`; `tool-plumbing.md` | committed-artifact |
| NAV | `get_nav_breakdown`, scoring | Any state | `computeNav` | Inventory at book, machinery at realistic resale, structures, cash, liabilities; forced liquidation haircuts inventory 0.85, machinery 0.75 | Scoring | n/a | `get_nav_breakdown` | n/a | n/a | NAV | `scoring.ts#computeNav`, `#forcedLiquidationNav` | source-verified |

## Same-truth check

- Forage lot quality truth: `qualityPct`, `moisturePct`, `testedRfv`, `storageQuality.storageLossPct` are written once on the lot and read by the sale quote. **source-verified**
- Feed end use: reads inventory quantity only, not the lot's moisture, quality or combustion risk. **source-verified, fails parity (F-07-01/F-07-03)**
- Implement sale: reads machine condition and resale basis, the same values NAV uses (`withRecomputedResale`). **source-verified**
- Alternate outlet: `sell_spot` for hay is refused for lack of a quote at opening rather than for wet-bale risk, so the parity is accidental, not gate-driven. **source-verified**

## Per-asset decisions

- **Baler:** lot value is quality/RFV/spoilage-derived; refusal is vacuous; feed does not refuse; resale is condition-derived.
- **Forage cutter:** its cover/harvest work feeds the same lot/value chain; resale condition-derived.
- **Roller:** no product; resale condition-derived.
- **Mulcher:** no product; resale condition-derived.

## Notes

The strongest parity is on machinery resale and NAV. The weakest is the feed outlet, which does not consume forage safety truth at all.
