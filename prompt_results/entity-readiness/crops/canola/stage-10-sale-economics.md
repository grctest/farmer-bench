# Stage 10 - Sale economics by quality grade

**Verdict: Partially functional.** The bushel quote authority is sound and every outlet prices from persisted truth with caller prices ignored. One Medium finding: the `canola_oil` specialty programme declares an oil-quality spec it never enforces (CAN-04).

## Claim under test

Spot reference 1,050 c/bu; channels `spot_elevator`, co-op contract, `direct_csa`, `food_hub`, plus a specialty oil contract with its own gates and spread. `specialtyCropEconomicsBand`, `settledLotPriceCents` and `buildSettlementTicket` must apply freight, shrink, moisture dockage, liens and collections at every outlet; caller price must be ignored; `sell_spot` `scheduleHaul:true` and the `sell_product` redirect must agree; standing must move price; a lower grade or wetter lot must earn less; no phantom legume credit may inflate the economics; and the oil lot must meet its oil/FFA or identity thresholds before the premium.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Spot reference and unit | Present | `canola.json` 1,050 c/bu; `marketPriceUnit('canola')` = `bu` | source-verified |
| One quote authority | Live | `settledLotPriceCents` used by spot, elevator, specialty, direct, limit, insurance and drying paths | source-verified |
| Caller price ignored | Live | `sell_spot` rejects price args; `settle_elevator` echoes caller price/basis/premium; specialty ignores `priceCentsPerUnit`; `sellSpotLot` uses the canonical quote unless state-derived | source-verified |
| Bushel x cents | Live | Lot unit `bu`, quote unit `bu`; `buildSettlementTicket` multiplies quantity x per-unit price | source-verified |
| Grade affects cash | Live | `GRADE_DISCOUNTS` via `qualityAdjustedPriceCents`; `high moisture` 12%, `US No. 2` 2%, `sample` 15% | source-verified |
| Wet lot earns less | Live | `sell_spot` scale shrink + drying fee + severe gate; elevator drying/shrink; 13% severe gate at bu outlets | source-verified |
| Buyer standing | Live | `spotQuoteForLot` -> `getReputationScore`; `sell_spot` destination standing once; `buyerStandingBlock` | source-verified |
| Lien gates every outlet | Live | `lienSaleGuard`/`lienSaleStatusForLot` at spot, elevator, specialty, direct, donation, disposal | source-verified |
| Collections | Live | `marketing-contracts.ts#settleDueCollections` with buyer-default haircut | source-verified |
| `sell_product` redirect agrees | Live | Raw crop lots redirect to `sell_spot`/`sell_direct`/`settle_elevator`; canola is bu so `settle_elevator` is offered | source-verified |
| No phantom legume credit | Live | Canola excluded from the +2% quality credit and absent from the legume N table; harvest credit is soybean-only | source-verified |
| Specialty band published | Live (advisory) | `specialtyCropEconomicsBand` with `SPECIALTY_BAND_SPREAD.canola` {0.16, 0.11} in `get_crop_guide` | source-verified |
| Specialty oil quality gate | **Not enforced** | `canola_oil` lists `oil_quality_spec` and states an oil/FFA band, but `specialtyIdentityGates` has no oil gate and the handler reads no oil/FFA value (CAN-04) | source-verified |

## Finding

**CAN-04 (Medium) - `canola_oil` oil-quality/FFA spec is declared but not gated.** The programme's document list and premium text promise oil-quality evidence, but the sale path validates only approved SKU, isolation, cleanout, off-type, refuge and stewardship audit. A lot with poor oil or high FFA can still earn the 120 c/bu premium. The canola feed-diversion branch is available on an identity failure, which mitigates the hard-stop risk but not the missing quality gate.

## Trace

- Spot: `sell_spot` -> `sellSpotLot` -> `spotQuoteForLot` -> `settledLotPriceCents` -> ledger.
- Specialty: `sell_specialty` -> `markets-specialty.ts` -> `specialtyIdentityGates` -> `identityPreservedSettlementCents` -> `postSpecialtySettlement`.
- Direct: `sell_direct` -> `market-channels.ts` -> `channelSaleUnit` -> `directSalePriceCents` -> `settledLotPriceCents`.
- Elevator: `haul_load`/`sell_spot scheduleHaul` -> `applyHaulWorkOrder` -> `settle_elevator` -> `buildSettlementTicket`.
- Persisted: inventory lot, ledger, elevator settlement tickets, scheduled delivery items.
