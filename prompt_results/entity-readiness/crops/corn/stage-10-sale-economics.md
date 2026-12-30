# Stage 10 — Sale economics by quality grade

**Outcome:** fully functional (source-verified). Every corn outlet prices one settled
lot through `settledLotPriceCents`.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Spot reference 460 ¢/bu; channels `spot_elevator`, `coop_contract`, `direct_csa`, `food_hub` in market catalog | source-verified | `crops/corn.json`; `catalog/data/markets/markets.json` | pass |
| `GRADE_DISCOUNTS` canonical table covers emitted grades | source-verified | `engine/grade-discounts.ts#GRADE_DISCOUNTS`, `#gradeDiscountResolution`; `engine/market-sale-paths.ts#qualityAdjustedPriceCents` | pass |
| `settledLotPriceCents` applies grade, docks, storage, reputation, refusal | source-verified | `engine/market-sale-paths.ts#settledLotPriceCents` | pass |
| `sell_spot` uses `settledLotPriceCents`, drying/shrink, mycotoxin cap, refuses `ELEVATOR_REJECTED` | source-verified | `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` | pass |
| `settle_elevator` path uses settled pricing (ignores caller price) | source-verified | `tools/registry/logistics.ts`; `engine/elevator.ts#buildSettlementTicket` | pass |
| Co-op, direct/CSA, food hub, specialty contract all use settled pricing/refusal | source-verified | `tools/registry/community.ts`; `tools/registry/market-channels.ts`; `tools/registry/markets-specialty.ts`; `engine/lease-engine.ts` | pass |
| `contractSettlementCents` / `identityPreservedSettlementCents` for `ip_corn` (+50 ¢/bu premium) | source-verified | `engine/specialty-contracts.ts#contractSettlementCents`, `#identityPreservedSettlementCents`; `tools/registry/markets-specialty.ts` | pass |
| `buyerDispositionForMoisture` / scale shrink & drying fee | source-verified | `engine/elevator.ts#buyerDispositionForMoisture`; `engine/market-sale-paths.ts#applyWetLotSettlement` | pass |
| Buyer standing/reputation multiplier moves price/terms | source-verified | `engine/reputation.ts#reputationPriceMultiplier`; `engine/elevator.ts#buildSettlementTicket` | pass |
| No caller price override; `sell_product` redirects crop lots; `sell_spot` scheduleHaul agrees | source-verified | `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`; `tools/registry/markets-tool-sell-spot.ts` (`ignoredArgs`) | pass |
| Corn contract fallback: corn is not in `CONTRACT_DISCOUNTED_CROPS`, so uncontracted corn has no 0.8 factor (contract channel indistinguishable from spot) | source-verified | `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`, `#contractSettlementMode` | pass (by design) |

## End-to-end trace

- **Tools**: `sell_spot`, `settle_elevator`, `haul_load`/`schedule_delivery`,
  `sign_forward_contract`, `sign_specialty_contract`, `sell_direct` (channel lots),
  `sell_product` (redirects crop sales).
- **Handler**: each outlet reads the persisted lot, derives the market quote / contract
  price and calls `settledLotPriceCents`; caller `priceCentsPerBu` is echoed as ignored.
- **Engine mutation**: grade → `qualityAdjustedPriceCents`; moisture → shrink/drying fee
  (`evaluateWetLotSettlement`); mycotoxin/DON → `settlementGradeCapForLot`; storage →
  `rootStorageSettlementDock` (roots); sale consumes the lot and posts cash/receivables.
- **Scheduler/Night**: `engine/market-system.ts` daily quotes and Night storage risk
  feed the same quote; contract deliveries settle at their due day.
- **Persisted state**: inventory decrement, `ledger` cash/crop_sales, contract
  deliveries, receivables.
- **Observation**: `get_market_prices`, `get_elevator_matrix`, `get_market_standing`,
  `get_inventory` publish quotes and standing bands.
- **Ledger/NAV**: cash credited, inventory debit, receivables; NAV recomputed.
- **Invariants**: lot cannot be sold twice (quantity decrement), settled price integer.

## Notes

- Corn is not a contract-discounted crop, so an uncontracted corn lot sells at the same
  spot price as a contracted one; the only contract premium comes from a signed forward
  or specialty programme, as documented.
