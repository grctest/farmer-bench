# Stage 6 — Sale and processing

Audit date 2026-12-28. Evidence classes: `source-verified` (no `runtime-probed`).

## Scope

`manage_livestock action=sell`, `manage_livestock action=auction`, `send_to_processing`,
`manage_livestock action=collect product=pork unit=kg`, `sell_product product=pork`; sale gate,
movement certificates, standstill/quarantine/withdrawal parity, integer head/lot quantities,
processor capacity, receivable collection; curing through `process_livestock` → `build_processing_line`
→ `process_value_added_batch` → `sell_product`.

## Classification

**Partially functional** (source-verified). Every live-animal, carcass and finished-good outlet
converges on `livestockSaleGate`; processor delivery enforces slots, welfare and weight acceptance;
curing exists as a `PROCESSING_LINES.curing` line that accepts `pork`. Three defects affect this
stage: the `sell`/`headCount` alias gap (F-05), the weight-authority split (F-04), and the
`collect product=pork unit=kg` raw-meat path having no producer (F-10).

## Evidence matrix

Evidence-matrix context — seed: none (static; proposed `--seed 1`), ruleset `realism_v1`,
livestock detail `individual`, opening `standard`, horizon 365 days.
Evidence class for every row: `source-verified`.

| Gate | Public surface + exact schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbols |
|---|---|---|---|---|---|---|---|---|---|
| Live sale | `manage_livestock action=sell`; provider schema 178 keys; handler reads `head`, `animalIds`, `transport`, `transportCondition`, `hours`, `cullClass`, `monthsLate` | `manage_livestock` order 81; phase `M/A/E`; `available: state.livestock.length > 0` | `manageLivestock` → `sellLivestock` | `liveHeadSaleGateBlock` = `livestockSaleGate` + `lotFoodSafetyBlock` + `honeyTradeBlocked`; `cullQuoteForHerd` (state-derived price, caller price ignored); `transportWelfare`; `removeHeadAndValue`; ledger via `livestockSaleBookValueEntries` | no Night step | `herd.head`, `herd.valueCents`, `movements` (`sale`), `welfareViolations`; `assertLivestock` | `get_herd_status` `saleEligibility`; refusal codes with `enablingTool` | debit `cash`/credit `livestock` + `sales` via `livestockSaleBookValueEntries`; NAV herd bucket via `livestockNavValueCents` | `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`, `#liveHeadSaleGateBlock`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Auction | `manage_livestock action=auction` (provider schema 178 keys incl. `head`/`head_count`, `transport`, `premiumChannel`) | as above | `manageLivestockDepth` (`auction` branch) | `livestockSaleGate` + `lotFoodSafetyBlock`; `auctionBookValueCentsPerHead`; `auctionFeeSchedule` (commission/yardage); `transportWelfare`; caller bid/reserve/commission ignored | seed draws on `'livestock'` stream `'auction'` | `movements` (`sale`), head/value removal | refusal codes + eligible gate | `livestockSaleBookValueEntries` + auction fees | `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`; `src/farmbench/engine/livestock-processing.ts#auctionFeeSchedule` |
| Carcass delivery | `send_to_processing`; provider schema 96 keys incl. `head`/`head_count`, `herd_id`, `species`, `pickup_day`, `pickupYearIndex` | `marketsToolEntries` order 66; domain markets; phase `M/A/E` | inline handler → `livestockSaleGate`, `processorDeliverySlots`, `processorDeliveryAcceptance`, `processorTransportSettlement`, `livestockProductLotAmounts`, `processorPickupFromSale` | accepts head within slot capacity; weight gate for swine if `avgWeightKg` missing (VALIDATION_ERROR); welfare floor; `swineCarcassGradeForHerd`; receivable + scheduled pickup; transport mortality shortfall | Night `settleDueProcessing` (market-system) collects at pickup day; `processorSlotLedgerKey` | `state.scheduled` pickup row, receivable; `processorQueue` | queue, slot headroom, `DELIVERY_REJECTED` reasons | receivable (`accounts_receivable`) until pickup; then cash; `PROCESSING-MISSED-PICKUP` key writes losses once | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots`, `#processorDeliveryAcceptance`; `src/farmbench/engine/market-system.ts#settleDueProcessing` |
| Collect raw meat | `manage_livestock action=collect product=pork unit=kg` (provider schema has `product`, `unit`, `inventoryLotId`) | as above | `manageLivestock` → `collectLivestock` | `isRawMeatCollect` true for `RAW_MEAT_COLLECT_PRODUCTS.swine='pork'`; but `resolveProductUnitDraw(herd, 'pork', true)` returns `stockUnits=0` because no code ever writes `productUnitsByProductId['pork']` (only `eggs` is seeded; catalog `daily_product_units_per_head=0` for swine) → `INSUFFICIENT_INVENTORY` | tick sets `productUnitsPerHead` from `daily_product_units_per_head` (0 for swine) | `herd.productUnitsByProductId` — never populated for pork | `INSUFFICIENT_INVENTORY` | none | `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`, `#resolveProductUnitDraw`; `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` |
| Process livestock (carcass lot) | `process_livestock` (34-key provider schema: `herd_id`, `head`/`head_count`, `product`, `animalIds`, ...) | `animalCareToolEntries`; `available: state.livestock.length > 0`, prerequisite `livestock` | `process_livestock` handler | `livestockSaleGate`; `weanEligibility` for weaned product; `swineCarcassGradeForHerd`; `livestockProductLotAmounts` (weight default 100 if unweighed); clears head/value; mints `pork` lb lot (with `weanedPremiumCents` if relevant) | none | `inventory` lot (`pork`, `lb`, `valueCents`); head removal | `pork` lot visible via `get_inventory`; grade carried on lot | debit `livestock` / credit `livestock_sales` (book value transfer); no cash until sale | `src/farmbench/tools/registry/animal-care.ts#process_livestock`; `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` |
| Sell product | `sell_product product=pork` (88-key provider schema; `product`, `productId`, `qty`, `quantity`, `unit`, `lot_id`, `schedulePickup`, `price*` ignored) | `livestockToolEntries`; `available` gate permits when `hasValueAddedInventory` or apiary or livestock-product lot exists | `sellLivestockProduct` | catalog-derived price via `settledLotPriceCents`; `livestockSaleGate` only when `schedulePickup && headRemoved>0`; caller grade/price ignored; `procurement` via `lotFoodSafetyBlock` | `settleDueProcessing` on scheduled pickups | inventory lot decreases; `movements`; `weanedPremiumCents` consumed with units | sale refusal codes with enabling tool | debit `cash` / credit inventory + sales margin | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `#speciesForLivestockProduct`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Value-added curing | `build_processing_line kind=curing`, `process_value_added_batch line_id=... lot_id=...`, `get_value_added_status`, `dispose_expired_finished_good` | `valueAddedToolEntries` order 145.1/145.2; domain field_work; phase `M/A/E` (status `*`) | build → `buildProcessingLine`; process → `processValueAddedBatch`; status read; dispose → `disposeExpiredFinishedGood` | `PROCESSING_LINES.curing` capital 6,800,000c, capacity 90 kg/day, yield 0.72, shelf life 90 days, `inputProductId 'meat'`, `inputAliases` includes `pork`; consumes raw kg-equivalent via `consumeInventoryQuantity`; charges labour + energy; `advanceProcessingNight` ages shelf life and notices | Night `advanceProcessingNight` via `labor-system` | `extendedSystems.valueAdded.lines`/`batches`, `inventory` finished lot | `get_value_added_status` batch/shelf life/revenue; expiry and cure-deadline notices | capital structure NAV (`infrastructureAssetNavValueCents`/structures); labour/energy debits; finished lot sale via `sell_product` | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES`, `#processValueAddedBatch`, `#advanceProcessingNight`; `src/farmbench/tools/registry/value-added-processing.ts` |
| Sale gate parity | every outlet above | shared | `livestockSaleGate` | checks clinical sick first, working-animal, arrival standstill, herd quarantine, material-vector episode, standstill/control-zone, withdrawal via `saleGateForHerd`, deadstock, `certificateForHerd` | night derives clinical-sick and disease | gate result not persisted except fine; `certificateId` | refusal `code` + `enablingTool` + `daysRemaining` | evasion fine once per movement keyed | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-movements.ts#certificateForHerd` |
| Movement certificate | `manage_livestock action=movement` (alias `movement_permit`) | as above | `manageLivestockFollowups` → `movementFollowup` | `issueMovementCertificate` gates on `arrivalStandstill` + withdrawal; appends a `transfer` movement with `certificateId` | none | `movements` with certificate; `movementCertificates` | `get_livestock_movements`; `CERTIFICATE_REQUIRED` enables this tool | evasion fine only | `src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` |

## Trace detail

- **One sale gate.** `livestockSaleGate` is invoked by live `sell` (`liveHeadSaleGateBlock`),
  `auction`, `send_to_processing`, `process_livestock`, `cull_livestock`, and `sell_product` when
  `schedulePickup` removes live head. The gate checks clinical sickness, working-animal status,
  arrival standstill, herd quarantine, material-vector episodes, HPAI standstill/control zones,
  withdrawal (`saleGateForHerd`), deadstock, and a movement certificate. Rejections name the
  enabling tool (`standstill_status`, `treat`, `movement`, `husbandry_task action:dispose`, ...).
- **Movement certificate is required after a purchase.** `buy_livestock` appends a `purchase`
  movement without a certificate; `certificateForHerd` then returns `null` (the native shortcut
  only applies when there is no purchase row), so `livestockSaleGate` returns
  `CERTIFICATE_REQUIRED` until the agent issues `manage_livestock action=movement`.
- **Integer head/lot quantity.** `sell` validates `Number.isSafeInteger(head)` and `head <=
  herd.head`; `send_to_processing` validates `headCount` similarly; `process_livestock` validates
  positive integer `headCount`. `sell_product` validates quantity against lot quantities.
- **Weight-authority split.** `send_to_processing` requires `avgWeightKg > 0` for swine (and
  refuses otherwise), `process_livestock` falls back to `DEFAULT_CULL_WEIGHT_KG['swine']=100`, and
  `swineCarcassGradeForHerd` reads `herd.avgWeightKg ?? 0` (grade `C` at 0). See F-04.
- **`collect product=pork unit=kg` is unreachable.** `collectLivestock` allows `isRawMeatCollect`
  for swine, but `resolveProductUnitDraw(..., explicitOnly=true)` needs a
  `productUnitsByProductId['pork']` bucket; `productUnitsPerHead` for swine is
  `daily_product_units_per_head=0`, and nothing else writes that bucket, so `stockUnits` is always
  0 and the tool returns `INSUFFICIENT_INVENTORY`. This makes the "collect" branch of the raw-lot
  path a dead end; the live raw-lot source for curing is `process_livestock` (which mints a `pork`
  lb lot that `processValueAddedBatch` accepts and converts to kg via `rawLotQuantityKg`). See F-10.
- **Curing.** `PROCESSING_LINES.curing` accepts `pork` (alias of `meat`). `build_processing_line
  kind=curing` posts 6,800,000c capital as a NAV-bearing structure; `process_value_added_batch`
  consumes the raw lot via `consumeInventoryQuantity`, charges labour/energy, applies the 0.72
  yield and creates a `processed_curing` finished lot; `sell_product` prices the finished lot from
  the engine register (caller prices ignored); `advanceProcessingNight` applies shelf-life and
  cure-deadline notices.

## Not verified

No fixed-seed dispatcher run was executed for any outlet, so settlement parity is source-traced
only. Source scan confirms that the `pork` product exists and `speciesForLivestockProduct('pork')`
returns `swine`.

