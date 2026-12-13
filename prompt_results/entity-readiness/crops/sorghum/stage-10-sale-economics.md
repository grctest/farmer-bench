# Stage 10 - Sale economics by quality grade (`sorghum`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** spot 450c/bu; `spot_elevator`, co-op contract, `direct_csa`, `food_hub`; `specialtyCropEconomicsBand`, `settledLotPriceCents`, `buildSettlementTicket`, contract settlement, freight, shrink, moisture dockage, liens, collections through **every** outlet; caller price rejected; `scheduleHaul` vs redirect agree; buyer standing; lower grade/wetter earns less; 450c distinct from corn's 460c.

## Claimed behaviour

Four outlets should exist and settle from the engine quote; a clean sorghum lot should settle on its own 450c reference, not corn's.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Spot reference | Pass | `sorghum.json` 450c/bu; `src/farmbench/engine/markets.ts#spotQuoteForLot`; `#marketCrop` keeps `sorghum` |
| Advertised channels | Fail | `markets.json`: only `spot_elevator` lists `sorghum`; `coop_contract`, `direct_csa` and `food_hub` do not |
| Single settlement authority | Pass | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Caller price ignored | Pass | engine quote used; `sellSpotLot` validates |
| Elevator ticket | Pass | `src/farmbench/engine/elevator.ts#buildSettlementTicket`; replay key `#elevatorSettlementTicketId` |
| Grade / moisture / dockage | Pass | `settledLotPriceCents`, `moistureDiscountCents`, `elevatorScaleShrink` (catalog shrink null -> none unless supplied) |
| Specialty programme | Partial | `ip_sorghum` (40c/bu, `seed-sorghum`); `specialtyProgrammeAcceptsCrop` returns true when `allowedCropIds` is undefined, and `ip_sorghum` has none |
| Contract fallback | N/A | sorghum is not in `CONTRACT_DISCOUNTED_CROPS`; an unsigned programme lot earns no premium because the premium branch requires a persisted contract |
| Buyer standing | Pass | `src/farmbench/engine/buyer-standing.ts#buyerStandingKey`; `reputationPriceMultiplier` applied once |

## Trace

`sell_spot`/`sell_product`/`settle_elevator`/`settle_specialty_contract` -> dispatcher -> `src/farmbench/engine/markets.ts#sellSpotLot` / specialty tools -> `lotQualityPricingInputs` -> `settledLotPriceCents` -> `buildSettlementTicket` -> `postLedgerEntry` -> cash/receivables/NAV.

## Findings

- SG-01 (Medium): three of the four advertised sorghum channels are not registered for the crop in `markets.json`, so an agent can realistically only use the elevator spot (plus specialty/forward contracts).
- SG-07 (Medium): `ip_sorghum` has no `allowedCropIds`, so the crop-scope guard is vacuous for it.

## Notes

No corn-price leakage was found: sorghum has its own catalog price and market-crop id. No runtime probe.
