# Stage 2 - Raw supply

## Question
What is the actual public path to a raw lot a processing line will accept - lot identity, grade, units, provenance and withdrawal state - and can arbitrary raw lots be bought?

## Public surface traced

| Path | Tool / action | Registration | Handler | State effect |
|---|---|---|---|---|
| Grow + harvest produce | `plant_field`, `harvest_field` (work order) | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; harvest variants in `registry-work-order-harvest.ts` | scheduler completion -> `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` -> `src/farmbench/engine/harvest.ts#harvestToInventory` | mints an inventory lot with product id, native unit (bu/lb/cwt/...), grade, moisture and harvest report |
| Collect raw milk / meat | `manage_livestock` `action: 'collect'`, `unit: 'kg'` | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; action table `src/farmbench/tools/livestock/registry-livestock.ts:3601-3635` | `registry-livestock.ts#collectLivestock` (1194-1940) | draws the herd product bucket and mints a kg inventory lot; value settled from catalog/component pricing |
| Store | `manage_storage`, `store_grain`, `store_root_crop` | `src/farmbench/tools/registry/storage.ts#storageToolEntries`; logistics in `logistics.ts#logisticsToolEntries` | `storage-logistics.ts#transferGrainLot` and root curing path | moves the lot into a structure, persists quality record; decay settles at Night |

## Raw milk / meat path (the in-scope livestock supplier)
- Product must be in `animal.products` and `product.category === 'livestock'` (`collectLivestock` 1209-1229).
- Daily outputs only, except `RAW_MEAT_COLLECT_PRODUCTS[speciesId] === productId` when `unit === 'kg'` (1234-1251, table at 438).
- Dairy milk additionally requires a delivered `milking_parlor` (or a serviced robotic milker), worker/stall capacity, a serviceable bound bulk tank, no milk hold, a negative antibiotic screen, and a clean withdrawal probe (`milkHoldStatus`, `saleGateForHerd`, `milkAndBlock`; 1263-1531, 1620-1690).
- Withdrawal is re-checked at collect and at sale; a treated cow's milk is dumped per head and a mixed batch is blocked.
- `unit: 'kg'` is only allowed when the product is quoted in `lb`; the lot books at the published `LB_PER_KG` conversion while value is unchanged (`src/farmbench/engine/value-added-processing.ts#LB_PER_KG` 45-46, `rawLotQuantityKg` 263-285; collect 1589-1604).
- Lot provenance carries `sourceHerdId`/`origin.herdId`, which the processing withdrawal probe and finished-good gate read (`food-safety.ts#lotSourceHerdIds` 154-181).

## Crop path
- Harvest mints native-unit lots; `postharvest.ts#lotQuantityKg` (229-262) converts kg/lb/cwt/t/tonne/bu (bushels only for the published crop aliases) and flower bunches through `flowerBunchesToPounds`.
- `process_harvest_lot` refuses lots already stamped graded/processed (`ALREADY_GRADED`), lots reserved for a pending crop-share delivery (`PRECONDITION_FAILED` with `settle_crop_share`), and lots with an unsupported unit (`INVALID_UNIT`).
- A `-GRADED` lot keeps the source crop product id and gets a seven-day dated life (`POSTHARVEST_GRADED_SHELF_LIFE_DAYS`), so later outlets see an ordinary crop lot plus shelf-life stamps.

## Can arbitrary raw lots be bought?
**No.** The input market (`src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `input-market.ts`) sells catalog production inputs (seed, feed, fertiliser, fuel, crop protection); it does not sell milk, meat or produce as inventory. Live animals enter through `manage_livestock` `buy`, not as raw product lots. A cheese/butter persona must therefore own a dairy herd (plus parlor and tank), and a curing persona must raise/process animals; only produce lines can be fed from the opening crop enterprise.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | `manage_livestock` advertises `collect`; harvest tools registered | source-verified |
| Reachable | Partial | milk needs dairy herd + parlor + tank; no raw-lot purchase path | source-verified |
| Executed | Pass | collect handler mints a lot through the inventory path | source-verified |
| Effective | Pass | unit conversion, component pricing, withdrawal and hold gates are applied | source-verified |
| Observable | Pass | lot id/unit/value and herd status are visible; withdrawal countdown via `get_food_safety_status` | source-verified |
| Settled and durable | Pass | lot persists in `state.inventory`; value booked on the farm ledger | source-verified |
| Repeatable | Pass | collection is bounded by daily outputs and animal state | source-verified |

## Findings raised here
- VA-01 (High): processing consumes pledged lots without a lien check (the raw lot is the collateral).
- No other raw-supply finding: unit conversion, provenance and withdrawal gates are source-verified present.
