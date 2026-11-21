# Stage 7 — Sale

## Intended behavior (design docs)

`lat.md/tool-catalog.md#Markets and logistics` says `sell_product` is livestock-only, normalizes accepted aliases and redirects crop products; `lat.md/tool-plumbing.md#Livestock sales and processing` lists `sellLivestockProduct`, `speciesForLivestockProduct` and `manageProcessorQueue`; `lat.md/livestock-systems.md#Movement, processing, and reportables` documents auction fees, processor daily capacity, commission and standstill; `lat.md/events-markets.md#Markets and prices` documents settlement and `manage_markets bid/weight`.

## What works now

- `sell_product` (`src/farmbench/tools/registry/markets.ts:935`, delegating to `registry-livestock-sales.ts#sellLivestockProduct:103`) normalizes product aliases, rejects caller price overrides (`:75-123`), requires a real inventory lot (`:172-213`), applies residue/certification/quarantine/withdrawal/milk gates (`:214-350`), and posts cash, inventory and `livestock_sales` entries.
- **All five aliases now settle** via `process_livestock` (`tools/registry/animal-care.ts:735-907`), which mints catalog-priced lots for `spent-hens`, `meat-chicken`, `lamb`, `pork`, `graded-carcass`, `cull-cow`, `beef-calf`. Seed-1 probe settled `graded-carcass` (181,963c), `cull-cow` (144,760c) and `beef-calf` (155,100c), each with catalog `priceSource`. This closes v1 F4.
- Premiums reach cash: `engine/market-sale-paths.ts#gradeMultiplier` is applied to settlement (`registry-livestock-sales.ts:184-202,464-471`), and caller price args are ignored — Wave B/Economics fixes verified.
- `send_to_processing` (`markets.ts:1263-1440`) is a distinct live-head path: it enforces quarantine/withdrawal/per-head sale gates (`:1298-1337`), prices meat species by weight x head with welfare/transport multipliers (`:1342-1403`), removes head and books a `processing` receivable settled 14 days later by `market-system.ts#settleDueProcessing`.
- Auction and processor-delivery mechanics exist and work when the hidden `manage_livestock` depth actions are used (`registry-livestock-depth.ts:149-320,349-430`).

## What is broken / missing now

1. **`send_to_processing` bypasses processor mechanics.** It never calls `processorDeliverySlots`, `processorDeliveryAcceptance`, `auctionFeeSchedule`, `arrivalStandstill` or `appendHerdMovement`. Those live only in undocumented `manage_livestock` actions. (F7)
2. **`manageProcessorQueue` is read-only and capacity cannot fill.** `registry-livestock-depth.ts:44-66` builds a fresh plan with `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500`; no persisted daily usage counter, and herds cap at 60 head. (F7)
3. **Hidden actions are not discoverable.** `auction`/`processor_delivery` are absent from tool descriptions and closed schemas; the `manage_livestock` description (`livestock.ts:16-17`) does not mention them. (F7)
4. **Standstill/movement certificate bypass** on `sell_product` and `send_to_processing` (F19).
5. **Semantic opacity.** The `send_to_processing` description says only "Books a carcass/cull receivable (weight-graded for fed species) collected in cash 14 days later" (`markets.ts:1267-1268`); it does not explain grading, the 14-day lag, or that `sell_product` is immediate cash for an existing lot.
6. **Residue rejection fine is provisional** and species maps disagree (F20, stage 6).

## Exact fixes

- Delegate `send_to_processing` to the `processor_delivery` depth handler; persist accepted head per `(yearIndex, day)` so `processorDeliverySlots` can fill; apply commission/yardage and `arrivalStandstill`.
- Add dedicated `auction_livestock` / `deliver_to_processor` tools with closed schemas covering reserve and fee fields; make `manageProcessorQueue` report live used capacity.
- Add certificate/standstill checks to `sellLivestockProduct` and `send_to_processing`; post the residue fine or rename it.
- Clarify tool descriptions: `sell_product` = immediate cash for an existing product lot; `send_to_processing` = live-head receivable collected in 14 days, graded for feedlot, cull value otherwise.
