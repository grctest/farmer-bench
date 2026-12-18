# Stage 6 - Marketing

## Question
Which public outlets can sell a `processed_*` finished-good lot (or a `-GRADED` post-harvest lot), do they all enforce lineage/withdrawal/spoilage, do they ignore caller prices, and do they post cash or receivables exactly once? Do the direct and specialty channels book their standing, capacity, cleanout/refuge/identity-preservation and delivery obligations from state?

## Outlets that accept finished goods

### `sell_product` (livestock / finished goods)
- Entry: `src/farmbench/tools/registry/markets.ts#marketsToolEntries` order 52, `markets`, `M/A/E`; available without a herd when processed inventory exists (`registry.ts:1058-1077`).
- Handler: finished branch at 927-961 -> `sellFinishedGoodLot` (154-288).
- Price: `finishedGoodPriceCentsPerKg(product)` from `PROCESSING_LINES[kind].salePriceCentsPerKg`; caller `price*`, `grade` keys are echoed in `ignoredArgs`.
- Gates: `buyerStandingBlock(state,'elevator')`, contract review, lot selection among gate-clean lots, `lienSaleGuard`, `gradedLotSaleGate`, origin batch must exist and agree with `processedFromLotId` (`UNKNOWN_LOT`), `finishedGoodSaleGate` (`WITHDRAWAL_ACTIVE`/`EXPIRED_PRODUCT`/`RESIDUE_REJECTED`).
- Settlement: `sellSpotLot` with the register price as both state-derived price and authoritative reference -> cash debit / crop-sales credit; inventory consumed.

### `sell_direct` (direct / CSA / food hub)
- Entry: `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` order 78, `markets`, `M/A/E`; no availability predicate.
- Catalog channels with `channel_type: 'direct'`: `direct_local`, `direct_csa`, `florist_direct`, `flower_cull`, `oil_crush`, `food_hub` (`src/farmbench/catalog/data/markets/markets.json`). Premiums: CSA 22%, florist 18%, food hub 8%, oil crush 4%, local 0%.
- Handler 472-1384. Order of gates: byproduct gate -> buyer-standing block -> contract review -> channel exists -> type is direct/contract -> crop accepted (finished goods bypass `crop_ids` on direct channels, 540-545) -> certification requirement -> quantity -> lot resolution/unit/grade -> lien -> flower cooling -> moisture -> graded gate -> `finishedGoodSaleGate` -> hold block (skipped for finished goods) -> capacity -> standing -> price -> labour cash -> sale.
- Price: `directSalePriceCents(registerPrice, headlinePremium, standing)` (premium scaled by standing/100), then `settledLotPriceCents` with the lot as `bookValueIsCostBasisOnly` (processed product) -> `qualityAdjustedPriceCents` by grade. Caller price/grade args echoed.
- Settlement: `sellSpotLot` (price state-derived) -> cash/crop-sales; then a separate balanced labour posting; then the direct counter and standing are updated in `marketSalePaths`.
- Capacity: `directCapacityRemaining(channel.daily_capacity_units, soldToday)` where the counter key is `directSalesCounterKey(channelId, crop, saleUnit)` (`direct-channels.ts` 16-21).

### `settle_specialty_contract`
- Entry: `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` order 33, `markets`, `M/A/E`.
- Handler 822-1640. It consumes any named inventory lot (quantity capped at the lot), prices from `settledLotPriceCents` on the engine market quote, pays IP premium only when persisted identity gates pass, and posts cash/crop-sales through `postSpecialtySettlement`.
- `finishedGoodSaleGate` is called when `lot.productId.startsWith('processed_')` (962-980). But `marketPrice(market, marketCrop(lot.productId))` has no profile for `processed_*`, so the path refuses with `INVALID_SALE` before settlement. Finished goods therefore have **two** effective cash outlets, not three.
- **Graded lots**: the handler never calls `gradedLotSaleGate`/`gradedLotSettlementBlock` and never calls `lotGradeHoldQuarantineBlock`. A `-GRADED` lot from `process_harvest_lot` keeps its crop product id, so it has a market quote and settles here even when expired/spoiled or inside a treatment withdrawal.

## Direct-channel mechanics
- Premium is the headline percentage scaled by standing (`directPremiumPct`), applied once; `settledLotPriceCents` is not given a counterparty score, so reputation is not multiplied twice.
- Labour is `minutesPerUnit x quantity x 1,800c/h / 60` (`directLabourCostCents`), charged as a separate balanced posting; it must be affordable before the sale.
- Standing deltas are +2 on-time, -2 late, -8 unfulfilled (`directStandingDelta`), clamped 0..100. `directDeliveryOutcome` derives lateness from a persisted `delivery_miss:<channel>` marker or past-due `delivery` bookings. Direct sales create no delivery booking, so an ordinary sale is always "on time" and moves standing +2.
- The counter is day-scoped (`directSalesDay`/`directSalesYearIndex`) and keyed per channel/crop/unit, so it resets at day and year boundaries.
- For finished goods, `saleUnit` falls back to `bu` because no channel declares a unit for `processed_*`; capacity is therefore a bushel number compared with a kg quantity. Capacity is still numerically enforced, but the unit bookkeeping is wrong.

## Specialty mechanics
- `sign_specialty_contract` writes a real contract with delivery day/year, documents, premium, tolerance, unit and optional committed quantity; it also books a delivery row.
- `file_specialty_document` accepts only the programme's published document list and is idempotent.
- `sample_lot` derives the identity record from state and writes it to the lot and field; `record_isolation` writes measured isolation distance (50 m required); caller booleans are echoed, not used.
- Settlement gates are ANDed from persisted evidence: cleanout hours (2 per machine + 1 per bin), isolation, off-type share (2%), refuge (20%), stewardship audit. A failed lot is downgraded and paid the commodity price less the 40c/bu failed-lot discount; the IP premium is capped at 500c/bu.
- Caller discounts are clamped to 40c/bu; shortfall is priced from the contract's committed quantity; collections settle in the evening through `settleDueCollections` inside `settleDueForwardContracts`, which `market-system.ts:548` calls at Night.
- Buyer-default collection is only reachable if a buyer-default marker exists; `marketing-contracts.ts` documents that no current public workflow writes it.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | one entry each for `sell_product`, `sell_direct`, specialty tools | source-verified |
| Reachable | Pass | `sell_product` re-admitted by finished inventory; `sell_direct` ungated | source-verified |
| Executed | Pass | handlers settle through `sellSpotLot`/`postSpecialtySettlement` | source-verified |
| Effective | Partial | caller prices ignored everywhere, but the specialty outlet omits the graded gate and finished-good discovery/readout drifts | source-verified |
| Observable | Partial | receipts echo code/price/standing; capacity readout misses finished goods | source-verified |
| Settled and durable | Pass | balanced cash/crop-sales postings; once keys on disposal/collection | source-verified |
| Repeatable | Pass | lot consumed on settlement; counters day-scoped | source-verified |

## Findings raised here
- VA-02 (High): `settle_specialty_contract` sells expired/withheld graded lots.
- VA-11 (Low): `sell_direct` picks the first product lot even if it is blocked, hiding a valid lot behind an expired one.
- VA-06 (Low): finished-good channel discovery and expected revenue disagree with settlement.
- VA-10 (Low): direct sales never exercise a delivery window; standing only rises.
