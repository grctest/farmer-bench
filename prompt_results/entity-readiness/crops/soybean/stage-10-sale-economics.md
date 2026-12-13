# Stage 10 - Sale economics by quality grade (`soybean`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** spot 1,150c/bu; channels `spot_elevator`, co-op contract, `direct_csa`, `food_hub`; food-grade/high-oleic programme with its own spread and identity gates; `specialtyCropEconomicsBand`, `settledLotPriceCents`, `buildSettlementTicket`, contract and IP settlement, freight, shrink (3%/point), moisture dockage, liens, collections through **every** outlet; no caller price; `sell_spot` `scheduleHaul:true` agrees with `sell_product` redirect; buyer standing moves price; lower grade/wet lot earns less; specialty lot meets protein/oil/identity thresholds.

## Claimed behaviour

Every outlet should price from the same engine quote and lot truth, never from a caller label, and the specialty premium should require both paperwork and product conformity.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Spot reference | Pass | `soybean.json` `base_price` 1,150c/bu; `src/farmbench/engine/markets.ts#spotQuoteForLot` single quote chain |
| Four channels | Pass | `src/farmbench/catalog/data/markets/markets.json`: `spot_elevator`, `coop_contract` (2% premium), `direct_csa` (22%, 600 units/day), `food_hub` (8%, needs `local_csa`) all list `soybean` |
| Single settlement authority | Pass | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; callers include `src/farmbench/engine/markets.ts#sellSpotLot` (line 883), `src/farmbench/engine/lease-engine.ts` (157), `src/farmbench/engine/flower-enterprise.ts`, `src/farmbench/engine/animal-enterprises.ts`, specialty and direct tools |
| Caller price ignored | Pass | `settledLotPriceCents` uses engine `marketPriceCentsPerUnit`/`basePriceCentsPerUnit`; `sellSpotLot` refuses/overrides caller prices; anti-mint test exists |
| Elevator ticket | Pass | `src/farmbench/engine/elevator.ts#buildSettlementTicket` line items (shrink, drying, grade, cracked, mixing, mycotoxin, handling, freight); `#elevatorSettlementTicketId` replay key |
| Shrink / moisture dockage | Pass | `#elevatorScaleShrink` reads the soybean 3%/point catalog value; `grainMoistureBandsForCrop`; `moistureDiscountCents` |
| `scheduleHaul` vs redirect | Pass | `sell_spot` `scheduleHaul` and `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` both route bushel grain to spot/elevator |
| Buyer standing | Pass | `src/farmbench/engine/buyer-standing.ts#buyerStandingKey`; `reputationPriceMultiplier` applied once in `settledLotPriceCents`; direct standing deltas bounded |
| Lower grade / wet lot earns less | Pass | `#GRADE_DISCOUNTS` (single canonical object), `qualityAdjustedPriceCents`, severe-moisture -> `sample`, refusal paths return zero |
| Speciality economics band | Pass (read-only) | `src/farmbench/engine/crop-quality.ts#specialtyCropEconomicsBand` used by `get_crop_guide` and profit-levers |
| IP premium | Pass | `src/farmbench/engine/specialty-contracts.ts#ipPremiumCents`; capped by `MAX_IP_PREMIUM_CENTS_PER_BU` 500; only with persisted gates |
| High-oleic composition test | Fail | `specialtyIdentityGates` checks SKU/isolation/cleanout/off-type/audit only; no oil or protein measurement is read for `high_oleic_soybean` (premium 75c/bu) |
| Programme crop scope | Fail | `src/farmbench/engine/specialty-contracts.ts#specialtyProgrammeAcceptsCrop` returns true when `allowedCropIds` is undefined; only `food_grade_dry_bean` and flower programmes declare it |

## Trace

`sell_spot`/`sell_direct`/`sell_product`/`settle_elevator`/`settle_specialty_contract` -> `TOOL_REGISTRY` -> dispatcher -> `src/farmbench/engine/markets.ts#sellSpotLot` / `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` / `src/farmbench/tools/registry/markets-specialty.ts` -> `src/farmbench/engine/market-sale-paths.ts#lotQualityPricingInputs` -> `#settledLotPriceCents` -> `src/farmbench/engine/elevator.ts#buildSettlementTicket` -> `postLedgerEntry` -> cash/receivables/NAV.

## Findings

- SBA-06 (Medium): the high-oleic/food-grade soybean premium is paperwork-only. Identity gates are real, but no composition threshold (oil, oleic acid, protein) is stamped or checked, so a commodity soybean lot that satisfies the paperwork earns the 75c/bu premium.
- SBA-07 (Medium): the soybean programmes carry no `allowedCropIds`, so the crop-scope gate is vacuous for them.
- SBA-01 (High): the `seed-soybean` input price is the economic trap, not a sale-path defect.

## Notes

`direct_csa` and `food_hub` settle through the same `settledLotPriceCents` chain; the direct channel's headline premium is scaled by standing (`src/farmbench/engine/direct-channels.ts#directPremiumPct`). No runtime probe.
