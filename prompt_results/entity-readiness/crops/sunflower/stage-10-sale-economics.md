# Stage 10 - Sale economics by quality grade

**Verdict: Partially functional.** The pound quote authority is sound: every outlet prices a sunflower lot in c/lb through `settledLotPriceCents`, caller prices are ignored, and buyer standing applies once. Two defects remain: the haul/elevator path counts pounds as bushels (SUF-03), and the `sunflower_oil` programme never enforces its oil/FFA spec (SUF-07).

## Claim under test

Spot reference is 25 c/lb; channels are `spot_elevator`, a co-op contract, `direct_csa` and `food_hub`, with a specialty oil contract carrying its own quality gates and price spread. `specialtyCropEconomicsBand`, `settledLotPriceCents` and `buildSettlementTicket` must apply freight, shrink, moisture dockage, liens and collections at every outlet; the buyer cannot use a caller price; `sell_spot` `scheduleHaul:true` and the `sell_product` redirect must agree; standing must move price; a lower grade or wetter lot must earn less; and a 2,200 lb/ac lot at 25 c/lb must settle as pounds x cents, with the specialty oil lot meeting its oil/FFA threshold.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Spot reference and unit | Present | `base_price 25 c/lb`; `markets.ts#MARKET_PRICE_UNITS.sunflower = 'lb'`, `DEFAULT_PRICE_PROFILES.sunflower.basePriceCents = 25` | source-verified |
| One quote authority | Live | `market-sale-paths.ts#settledLotPriceCents` is called by spot, elevator, specialty, direct, limit, insurance and drying paths | source-verified |
| Caller price ignored | Live | `sell_spot` rejects price args (`CALLER_PRICING_IGNORED`); `settle_elevator` echoes `priceCentsPerBu`/basis/premium in `ignoredArgs`; specialty ignores `priceCentsPerUnit`; `sellSpotLot` uses the canonical quote unless the price is state-derived | source-verified |
| Pounds x cents | Live | Lot unit `lb`, quote unit `lb`; `settle_elevator` settlement ticket carries `unit` and multiplies quantity by per-unit price (catalog doc explicitly names sunflower per lb) | source-verified |
| Grade affects cash | Live | `GRADE_DISCOUNTS` applied via `qualityAdjustedPriceCents`; `high moisture` 12%, `US No. 2` 2%, `sample` 15% | source-verified |
| Wet lot earns less | Live at spot; partial elsewhere | `sell_spot` converts the lb lot to bushel-equivalents, applies scale shrink, the drying fee and the >15% severe gate; specialty/direct/elevator skip the severe gate (SUF-01) and no per-point dock applies there | source-verified |
| Buyer standing moves price | Live | `spotQuoteForLot` applies `getReputationScore`; `sell_spot` applies destination standing once; `buyerStandingBlock` refuses blacklisted buyers | source-verified |
| Lien gates every outlet | Live | `lender.ts#lienSaleGuard`/`lienSaleStatusForLot` at spot, elevator, specialty, direct, donation and disposal | source-verified |
| Collections / receivables | Live | `marketing-contracts.ts#settleDueCollections` with buyer-default haircut | source-verified |
| `sell_product` redirect agrees | Live | Raw crop lots redirect to `sell_spot`/`sell_direct` (or `settle_elevator` for bushel-only) via `market-sale-redirect.ts#cropSaleRedirectFor`; sunflower lb resolves to spot/direct | source-verified |
| Specialty band published | Live (advisory) | `crop-quality.ts#specialtyCropEconomicsBand` with `SPECIALTY_BAND_SPREAD.sunflower` {0.17, 0.12}, surfaced by `get_crop_guide` | source-verified |
| Specialty oil thresholds | **Not gated** | `sunflower_oil` lists `oil_spec` among documents and its premium text names 40% oil / 2% FFA, but `specialtyIdentityGates` checks approved SKU, isolation, cleanout, off-type, refuge and audit only - no oil/FFA gate (SUF-07) | source-verified |
| Haul/elevator units | **Mismatched** | `sell_spot` passes pound quantity into `scheduleHaulBooking(... bushels ...)`; `applyHaulWorkOrder` charges `ELEVATOR_HANDLING_CENTS_PER_BU` per pound; `settle_elevator` passes pound quantity to `elevatorDryingFeeCents` and `elevatorQueueCost` (SUF-03) | source-verified |

## Findings

**SUF-03 (High) - pounds counted as bushels on the haul/elevator path.** In `src/farmbench/tools/registry/markets-tool-sell-spot.ts` the spot handler calls `scheduleHaulBooking(state, {...}, preflightLot.id, quantity, deliveryDest, ...)` where `quantity` is the lot quantity in **pounds**. `scheduleHaulBooking` (`tools/registry/logistics.ts`) treats it as bushels: it stores a `delivery` scheduled item with `unit: 'bu'`, books a `haul_grain` effect `{bushels}`, and reserves receiving capacity in bushels. At completion `crop-haul.ts#applyHaulWorkOrder` computes `haulHandlingFeeCents(hauledBushels)` = pounds x 3 c = a ~30x handling overcharge (test-weight midpoint 30 lb/bu), and mints an elevator lot that keeps `unit: 'lb'`. `settle_elevator` then feeds the pound quantity into bushel-typed drying (`elevatorDryingFeeCents`, ~30x overcharge), queue (`elevatorQueueCost`), and receiving capacity, while `haulLoadGate` weighs pounds at 56 lb/bu. The dedicated `haul_load` tool refuses lb lots (`candidate.unit === 'bu'` filter), so the only reachable route into this mismatch is `sell_spot scheduleHaul:true`. Fix and scenarios in `findings-and-fixes.md`.

**SUF-07 (Medium) - oil/FFA spec is declared but not gated.** `SPECIALTY_PROGRAMME_TERMS.sunflower_oil` requires the `oil_spec` document and states "oil below 40% or FFA above 2% forfeits the premium", but no code reads an oil or FFA value; `specialtyIdentityGates` has no oil gate and the sale handler has no oil argument. A conforming lot can earn the 120 c/bu-basis premium on identity paperwork alone.

## Trace

- Spot: `sell_spot` -> `sellSpotLot` -> `spotQuoteForLot` -> `settledLotPriceCents` -> `qualityAdjustedPriceCents` + `applyReputationTermsToSettlement` -> `postLedgerEntry` (cash/crop_sales).
- Specialty: `sell_specialty` -> `markets-specialty.ts` -> `specialtyIdentityGates` -> `identityPreservedSettlementCents` -> `postSpecialtySettlement`.
- Direct: `sell_direct` -> `market-channels.ts` -> `channelSaleUnit` (sunflower lb) -> `directSalePriceCents` -> `settledLotPriceCents`.
- Elevator: `haul_load` (refuses lb) / `sell_spot scheduleHaul` -> `applyHaulWorkOrder` -> `settle_elevator` -> `buildSettlementTicket`.
- Persisted: inventory lot value/grade, ledger postings, `elevator.settlements` ticket ids, `scheduled` delivery items; validated by the inventory and ledger invariants.
