# Stage 10 - Sale economics by quality grade

## Verdict

**Fully functional.** Every grain outlet settles through one lot-price authority; grade, moisture, shrink, freight, dockage and buyer terms are state-derived; no caller can set a price.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Outlets | Spot elevator, co-op contract, direct/CSA and food hub, specialty/IP delivery | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/tools/registry/markets-specialty.ts` | source-verified |
| One price authority | Spot, logistics, market channels, specialty, livestock product and enterprise sales all call `settledLotPriceCents` | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (callers at markets-tool-sell-spot:626, logistics:1754, market-channels:1203, markets-specialty:1275, markets:795) | source-verified |
| Reference price | Corn spot reference 460c/bu from the catalog | `src/farmbench/catalog/data/crops/corn.json` | source-verified |
| Grade/discounts | Grade multiplier from the canonical discount table; lot-carried quality truth overrides a passed grade label | `gradeMultiplier`, `GRADE_DISCOUNTS`, `settledLotPriceCents` | source-verified |
| Moisture/shrink | Buyer moisture discount per point and shrink applied in the settlement ticket | `src/farmbench/engine/elevator.ts#buildSettlementTicket` | source-verified |
| Severe gate | Lots above the 22% corn severe gate are `ELEVATOR_REJECTED` with `manage_storage`/`dry_batch`; the same gate is used by every outlet | `assertLotSaleable` | source-verified |
| Buyer terms | Buyer standing/band moves price and terms; counterparty reputation and delivery-miss penalties are applied in the shared path | `buyerStandingPriceMultiplier`, `settledLotPriceCents` (`applyCounterpartyTerms`) | source-verified |
| No caller price | The sale schemas take no price; caller `grade`/`price`-style fields are echoed as ignored by the handlers | `markets-tool-sell-spot.ts`, `settledLotPriceCents` inputs | source-verified |
| IP premium | `identityPreservedSettlementCents` pays the programme premium or applies the failed-lot discount from persisted gates; the caller cannot pass a premium | `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `src/farmbench/tools/registry/markets-specialty.ts` (line 1384) | source-verified |
| Fallback | Unsigned/undelivered contracts settle at `CONTRACT_FALLBACK_FACTOR = 0.8` via `contractSettlementMode` | `src/farmbench/engine/crop-completion-harvest.ts` (lines 737-743) | source-verified |
| Observable | Settlement returns price, grade, moisture, discounts and the buyer terms; market reports publish the reference price | sale tools, market tool | source-verified |

## Trace

Sale economics are centralized on purpose: each channel chooses its buyer and terms, but the lot's grade, moisture and quality are read from state by one function, so a lower grade or wetter lot earns less at every outlet. The IP channel adds a programme premium or failed-lot discount on the same settlement. `sell_spot` with `scheduleHaul` and the `sell_product` redirect both land on the same path, so there is no second price formula.

## Findings

None specific to this stage.
