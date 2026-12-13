# Stage 6 - Sale and processing

Outlets compared: `manage_livestock` `sell` / `auction` / `collect`,
`send_to_processing`, `process_livestock`, `sell_product`,
`build_processing_line` + `process_value_added_batch` (curing).

## Evidence matrix

| Gate | Result | Outlet | Handler | Engine mutation / price basis | Persisted state | Observation | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `sell` | `sellLivestock` | engine cull quote; caller price ignored | head/value removal, movement | quote fields in result | `src/farmbench/tools/livestock/registry-livestock.ts:2720-...`; `cullQuoteForHerd` at 2588 | source-verified |
| Exposed | Pass | `auction` | `manageLivestockDepth` | bid from current herd weight/condition, auction fee schedule | head removed | auction receipt | `registry-livestock-depth.ts:268-...`; `src/farmbench/engine/livestock-processing.ts#auctionFeeSchedule` | source-verified |
| Exposed | Pass | `send_to_processing` | `markets.ts` entry 1390 | per-head payout from state-derived grade; swine = live lb x 0.74 dressing x catalog `pork` price x grade multiplier | processor slot ledger, receivable | pickup day, grade basis, capacity | `src/farmbench/tools/registry/markets.ts:1390-1760` | source-verified |
| Exposed | Pass | `collect product=pork unit=kg` | `collectLivestock` | draws only the explicit per-product bucket; swine daily product units = 0 | inventory lot | validation names `process_livestock` when not collectable | `registry-livestock.ts:1194-1251`; `RAW_MEAT_COLLECT_PRODUCTS` 438-447 | source-verified |
| Exposed | Pass | `sell_product product=pork` | `sellLivestockProduct` | catalog price; welfare priced from species; caller price refused | inventory lot, cash | residue rows and lot lineage | `src/farmbench/tools/livestock/registry-livestock-sales.ts:477-...`; `src/farmbench/tools/registry/markets.ts:900-949` | source-verified |
| Exposed | Pass | `process_livestock` | `animal-care.ts` entry 1136 | catalog-priced pork lot minted, cash at sale | cull inventory lot | cull class, transport, legacy fields | `src/farmbench/tools/registry/animal-care.ts:1136-...` | source-verified |
| Exposed | Pass | curing | `build_processing_line` (kind `curing`), `process_value_added_batch`, `sell_product` | `PROCESSING_LINES.curing`: capital 6,800,000c, 90 kg/day, 22 min/kg labour, 540c/kg energy, yield 0.72, shelf life 90 d, finished price 3,000c/kg | line structure in NAV, finished batch lot | batch data, expiry notice | `src/farmbench/engine/value-added-processing.ts:56-200`; `src/farmbench/tools/registry/value-added-processing.ts:89,111` | source-verified |
| Reachable | Pass | live/cull | `allowImmatureLiveSale: true`; sale gate still enforces standstill, quarantine, certificate, withdrawal | - | - | gate code + days/cause | `registry-livestock-depth.ts:284-299`; `registry-livestock.ts#liveHeadSaleGateBlock` | source-verified |
| Reachable | Partial | carcass delivery | `send_to_processing` refuses an unweighed swine pen: `VALIDATION_ERROR` with `enablingTool: manage_herd_work action:run_weigh_session` | a bought hog has no `avgWeightKg` until a tick or weigh session | - | specific rejection + enabling tool | `src/farmbench/tools/registry/markets.ts:1607-1620` | source-verified (positive friction) |
| Executed | Pass | processor slots | persisted per-processor ledger key `processorSlotLedgerKey`; over-capacity refused before head removal | `withProcessorSlotBooking` | slot ledger | `NO_DELIVERY_SLOT` with plan | `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots`, `#withProcessorSlotBooking` | source-verified |
| Effective | Pass | grade | `swineCarcassGradeForHerd` derives A/B/C/processing from persisted weight, condition, health and quarantine; `gradeMultiplier` maps A 1.0, B 0.9, C 0.72, processing 0.4 | - | - | caller `grade`/`avgWeightKg` listed in `ignoredArgs` | `livestock-processing.ts:347-390`; `markets.ts:1641-1707`; `grade-discounts.ts:21-44` | source-verified |
| Effective | Pass | welfare acceptance | `processorDeliveryAcceptance` requires welfare >= 50 for processor doors; live/cull outlets may settle below with a welfare discount | - | - | `DELIVERY_REJECTED` reasons | `livestock-processing.ts#processorDeliveryAcceptance`; `livestock-welfare.ts#welfarePremiumMultiplier` | source-verified |
| Effective | Pass | curing input gate | `processValueAddedBatch` accepts `pork` as a meat alias, consumes the raw kg lot, probes the source herd for withdrawals, charges labour from the engine rate, never a caller price | `consumeInventoryQuantity` | finished lot book value, batch record | batch id, yield, expiry | `value-added-processing.ts:130-145,652-...`; `storage-logistics.ts#consumeInventoryQuantity` | source-verified |
| Effective | Pass | finished-good settlement | `sell_product` routes `processed_*` to `sellFinishedGoodLot`; price from `finishedGoodPriceCentsPerKg`, caller price args ignored; spoilage block | - | lot removed, cash posted | `EXPIRED_PRODUCT` refusal | `markets.ts:915-948`; `value-added-processing.ts#advanceProcessingNight` | source-verified |
| Observable | Pass | rejection codes | gate returns specific codes (`STANDSTILL_BLOCK` + days, `QUARANTINE_BLOCK` + pathogen, `WITHDRAWAL_BLOCKED` + cause, `CERTIFICATE_REQUIRED` + id) | - | - | non-destructive: no cash/head removed on refusal | `markets.ts:1505-1545`; `livestock-sale-gate.ts:476-...` | source-verified |
| Settled | Pass | NAV | sale posts book-value offset via `livestockSaleBookValueEntries`; herd, inventory, structures, receivables in `computeDetailedNav` | - | ledger + herd + inventory | score reads NAV | `src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries`; `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Economical | Fail (arithmetic) | price basis | live cull ~14,850c/head at 100 kg prime; carcass ~17,130c/head at 140 kg grade A; catalog purchase 30,000c/head | - | - | - | `livestock-breeding.ts:116-167`; `markets.ts:1668-1672` | source-derived arithmetic; finding SW-04; provisional prices |

## Trace notes

- All swine outlets that remove live head run the same `livestockSaleGate`
  (live sell, auction, carcass delivery, product sale); `sell_product` and
  `send_to_processing` additionally apply lot food-safety holds.
- `pork` is the swine cull product in `CULL_PRODUCT_BY_SPECIES`
  (`animal-enterprises.ts:148-156`) and in `speciesForLivestockProduct`
  (`registry-livestock-sales.ts:138-139`), so the welfare of the swine herd
  prices the product lot.
- `send_to_processing` is carcass delivery, not curing. Curing requires the
  capital line and a raw kg pork lot; `process_livestock` mints that lot.
- No sale, delivery or batch was executed; payout arithmetic is source-derived
  from the catalog anchors and marked provisional by the catalog itself.
