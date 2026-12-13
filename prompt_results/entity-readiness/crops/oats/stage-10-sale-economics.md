# Stage 10 - Sale economics by quality grade (`oats`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** spot 400c/bu; `spot_elevator`, co-op contract, `direct_csa`, `food_hub`; feed vs food grade on test weight/moisture/dockage; `specialtyCropEconomicsBand`, `settledLotPriceCents`, `buildSettlementTicket`, contract settlement, freight, shrink, moisture dockage, liens, collections through **every** outlet; caller price rejected; `scheduleHaul` vs redirect agree; buyer standing; lower grade/wetter earns less; straw settled from truth and not double counted.

## Claimed behaviour

All channels should exist and price from the engine quote; a food-grade lot should be distinguished from a feed lot by real evidence.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Spot reference | Pass | `oats.json` 400c/bu; `src/farmbench/engine/markets.ts#spotQuoteForLot` |
| Advertised channels | Fail/Partial | `markets.json`: `spot_elevator` and `food_hub` list `oats`; `coop_contract` and `direct_csa` do **not** (both list other crops) |
| Single settlement authority | Pass | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Caller price ignored | Pass | engine quote used; `sellSpotLot` validates |
| Elevator ticket | Pass | `src/farmbench/engine/elevator.ts#buildSettlementTicket`; replay key `#elevatorSettlementTicketId` |
| Grade / moisture / dockage | Pass | `settledLotPriceCents`, `moistureDiscountCents`, `elevatorScaleShrink` (oats catalog shrink is null -> no shrink % unless supplied) |
| Food-grade programme | Partial | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS.food_grade_oats` (75c/bu, `seed-oats` SKU, documents include `moisture_record`, `test_weight_record`); `#specialtyIdentityGates` only gates `approvedSku`, `isolation`, `cleanout`, `offType`, `refuge`, `audit` - moisture and test weight are never checked |
| Contract fallback | Pass | oats is in `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` -> `CONTRACT_FALLBACK_FACTOR` 0.8 |
| Buyer standing | Pass | `src/farmbench/engine/buyer-standing.ts#buyerStandingKey`; `reputationPriceMultiplier` applied once |
| Straw sale | Pass (source) | `straw-bedding` product exists; `sell_product` handles the lot - not re-probed |

## Trace

`sell_spot`/`sell_direct`/`sell_product`/`settle_elevator`/`settle_specialty_contract` -> dispatcher -> `src/farmbench/engine/markets.ts#sellSpotLot` / direct / specialty tools -> `lotQualityPricingInputs` -> `settledLotPriceCents` -> `buildSettlementTicket` -> `postLedgerEntry` -> cash/receivables/NAV.

## Findings

- OA-01 (Medium): two of the four advertised oats channels (co-op contract and direct CSA) are not registered for `oats` in `markets.json`, so the marketing loop is limited to the elevator spot and the food hub (plus specialty/forward contracts).
- OA-02 (Medium): the food-grade oats programme advertises moisture and test-weight documents but settlement never reads them, so a wet or light lot with the identity paperwork still earns the 75c/bu premium.

## Notes

The spot and food-hub paths share `settledLotPriceCents`. No runtime probe.
