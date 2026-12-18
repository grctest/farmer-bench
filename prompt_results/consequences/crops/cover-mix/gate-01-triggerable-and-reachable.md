# Gate 1 — Triggerable and reachable (`cover_mix`)

Verdict: **Partially pass** [source-verified]. Every named public action below exists in the registry with a live handler, but the service-credit settlement and residue removal are not reachable on the paths the prompt requires.

## Trace tuple

- **Public tool/action and schema**
  - `plant_intercrop` (`field_work`, order 151, phase `M/A/E`) — args `fieldId`/`field_id`, `companionId`/`companion_id` [source-verified: `src/farmbench/tools/registry/intercropping.ts` lines 24-45].
  - `graze_cover_crop` (order 152, phase `M/A/E`, `available: state.livestock.length > 0`, `prerequisite: 'livestock'`) — `fieldId`, `herdId`, `days` [same file 46-85].
  - `terminate_intercrop` (order 153, phase `M/A/E`) [same file 86-131]; `get_intercrop_status` (order 154, phase `*`, readOnly) [132-192].
  - `plant_field` (`field_work`, order 11) for a standalone cover; `terminate_crop` (order 15.2) → `terminate_cover` work order; `harvest_field` (order 17) also accepts a mature cover stand [source-verified: `src/farmbench/tools/registry/field-work.ts` 291-363, 573-585, 643-660].
- **Registration/availability predicate**: all four intercrop entries are in `TOOL_REGISTRY` via `intercroppingToolEntries`; only `graze_cover_crop` is state-filtered (needs a herd). `plant_intercrop` has no window, soil-temperature or crop-state predicate [source-verified].
- **Handler**: `intercroppingToolEntries` invokes `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop`, `coverTerminationReady`; `createTerminateWorkOrder` invokes `createOperationWorkOrder(..., 'terminate_cover', ..., {kind:'terminate_crop'})` [source-verified].
- **Engine mutation**: `plantIntercrop` writes `field.intercrop` and `field.forageKgHa`; `grazeCoverCrop` writes feed reserve, manure, soil N, `coverGrazingPaddock`/`coverGrazingHistory`; `terminateIntercrop` writes soil N, residue, forage 0 and `terminatedYearIndex`; `applyCoverTermination` writes soil N, residue, `weedSeedbank`, field history and possibly the service-credit ledger [source-verified].
- **Scheduler/Night caller**: `applyFieldOperationCompletion` is called from the scheduler completion loop [`src/farmbench/engine/scheduler/index.ts` 2616-2622]; the agronomy tick advances the stand and weed seedbank every phase [`src/farmbench/engine/agronomy.ts` 1481-1492, 2057-2065].
- **Persisted state**: `IntercropState` and `CoverGrazingRecord` [`src/farmbench/engine/state/field-state.ts` 306-323], `coverGrazingHistory` (235), `weedSeedbank` (109), `serviceCreditPostedYearIndex` (130), `fieldHistory`.
- **Observation/alert**: `intercropAlerts` in the observation tail [`src/farmbench/engine/observe-views.ts` 5053]; `field:<id>:cover_ready` alert [`src/farmbench/engine/observe-alerts.ts` 2016-2028]; `coverMix` field view [`src/farmbench/engine/observe-views.ts` 3441-3459].
- **Recovery action**: late termination (`terminate_crop`/`terminate_intercrop`), grazing, re-seed. Residue management has no action.
- **Buyer/disposal gate**: no buyer. `harvestToInventory` refuses `cover_crop` handling or a null base price [`src/farmbench/engine/harvest.ts` 808-816]; `settledLotPriceCents` returns a zero payable with `UNSELLABLE_CROP` for a null base price [`src/farmbench/engine/market-sale-paths.ts` 144-154, 605-623].
- **Ledger/NAV settlement**: `postLedgerEntry` for seed/labour/grazing and the service credit; `soilServiceCreditCents` reports the credit [`src/farmbench/engine/scoring.ts` 1159-1176, 1349-1365]; feed reserve enters NAV through `collectRawSums` [771-779].
- **Exact source symbols**: `INTERCROP_PROFILES`, `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop`, `coverTerminationReady`, `intercropFactor`, `intercropAlerts`, `applyCoverTermination`, `zonedCoverTerminationNitrogenKgHa`, `coverTerminationEligible`, `createTerminateWorkOrder`, `harvestToInventory`, `unsellableCropRefusal`.
- **Evidence class**: source-verified; no dispatcher call executed.

## Proof

1. A standalone cover is plantable: `cover_mix` passes the `UNSUPPORTED_CROP` check because `yield_ceiling === null` but `soil_service_credit_cents_ac` is published, and `isCoverCrop` skips `UNPRICED_CROP` [source-verified: `src/farmbench/tools/registry-work-order-planting.ts` 744-768].
2. Termination is reachable through three verbs: `terminate_intercrop` (direct), `terminate_crop` (work order), and `harvest_field` on a mature cover [source-verified].
3. The interseed path is the only catalog-sanctioned interseed (`interseed_allowed: true`), but `plant_intercrop` itself never checks the Sep 1–Oct 5 window or the 4 °C soil gate; only `plant_field` applies the window and planting slope [source-verified: `timing-curves.ts` 143-150; `registry-work-order-planting.ts` 728-743].
4. `COVER_TERMINATION_CROP_IDS` contains `cover_mix`, so `terminate_crop` accepts a cover stand [source-verified: `src/farmbench/tools/registry-work-orders.ts` 197-212].

## Failures

- **Service credit not reachable on zoned fields.** `applyCoverTermination` posts 5,000¢/ac only when `field.cropStand?.cropId === 'cover_mix'`; zoned planting writes only zone stands and `createTerminateWorkOrder` routes every zoned field through `createZonedTerminateWorkOrder` [source-verified: `crop-operations.ts` 1460, 1527-1572; `registry-work-orders.ts` 245-346, 2616-2626; `scenario.ts` 729-749]. Only zone-less fields (e.g. fields created by `bid_on_land_auction`, which never attach zones) reach the whole-field branch [source-verified: `src/farmbench/tools/registry/land-auctions.ts` 44-69, 486-493].
- **Residue removal not reachable.** No caller of `applyFieldOperationCompletion` passes `residueFate`; `setStrawFate` writes only `field.strawFate` [source-verified: `crop-operations.ts` 1602, 1627; `scheduler/index.ts` 2616-2622; `coop-system.ts` 1049; `custom-job-market.ts` 185; `hire-contractor.ts` 1208; `harvest-logistics.ts` 207-219].
- **`terminate_intercrop` cannot settle the service credit** even though `intercropAlerts` names it as the enabling tool [source-verified: `intercropping.ts` 427-475, 535-541].
