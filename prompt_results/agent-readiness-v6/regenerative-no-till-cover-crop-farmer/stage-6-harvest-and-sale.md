# Stage 6 — Harvest and sale

**Status: Partially functional.** `harvest_field` creates zoned/whole-field harvest work orders that
mature into graded lots; `sell_spot` settles against the engine quote with single-writer guards.
Grade derivation has been consolidated under the new `harvestGradeForCrop` authority with live
callers. But the zoned crop's quality is settled without the regenerative quality channels
(F22-02), a zoned cover-mix stand is bookable for harvest and then throws `UNSELLABLE_CROP` in the
zone commit (F22-09), and the sale/cost side of plan variance is under-attributed (F22-01).

**Audit header** — Seed `1` (no run executed); ruleset `realism_v1` (1 m grid, 2 zones on F-001);
opening `buildStartingState` (F-001 40 ac, $100,000 cash, combine + grain/corn headers in fleet);
horizon 365 days / 1,460 ticks. Evidence: **source-verified** only.

## Persona path

Harvest the mature cash crop into a graded lot, dry/store as needed, and sell via `sell_spot`
(or the elevator path after drying/delivery). Rotation, amendment and cover effects should reach
grade/yield/value; lot identity must be preserved; cash must post exactly once.

## Evidence matrix

| Gate field | Public tool/action and exact schema | Registration & availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Harvest booking | `harvest_field`; `field_id|fieldId`, `crop`, optional `zoneId|zones[]`, `acres`, `headerId`, `mismatchOverride`, combine settings, `trafficOverride` | `fieldWorkToolEntries` order 18, `M/A/E` | `createHarvestWorkOrder` → `createZonedHarvestWorkOrder` | Creates `harvest` work order with harvest settings; zone fan-out plans mature/unblocked zones | Scheduler advances; zone commit case `harvest` | Work order + effect data; zone `priorCropHistory` | `get_field_status` harvest readiness, warnings; `get_zone_detail` | Header/fuel costs at completion | `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` (line 675); `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` (line 269) | source-verified |
| Harvest settlement | n/a (completion seam) | n/a | `applyHarvestCompletion` | Matures stand → graded lot via `harvestToInventory`; exports nutrients; writes `HarvestSummaryRecord`; fieldId-tagged repair postings | Scheduler completion + zone commit | `HarvestSummaryRecord` idempotency key `fieldId:cropId:yearIndex`; assertions | `manage_harvest status`, yield limiter explain block | Revenue/cost/net posted; cash once | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`; `crop-completion.ts#harvestGradeForCrop` caller at line 1456; `crop-nutrients.ts#settleCropNutrientsAtHarvest`; `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` (line 2738) | source-verified |
| Zoned cover harvest | same `harvest_field` zone path | bookable when a zone stand is mature | `harvestZone` throws | n/a — throws `UNSELLABLE_CROP` for `cover_mix` zone | Zone commit catches and rethrows, failing the phase until cancelled | No lot minted | No specific refusal at booking | No cash | `src/farmbench/engine/crop-zones.ts#harvestZone` (line 1229, throw at 1243); `planHarvestFanout` has no cover check | source-verified |
| Drying/storage | `dry_batch`, `manage_storage` | `storageToolEntries`/logistics, `M/A/E` | Engine helpers | Conserves dry matter; caps 500 bu/h × 10 h; stalls co-storage risk at Night | Night dryer controller | `dryingBatches`, lot quality record | `get_storage_status`, moisture dock, `ignoredArgs` | Fuel/commercial fee posted once | `src/farmbench/engine/drying.ts#planDryerBatch`, `#dryGrainLot`, `#effectiveGradeForLot`; `lat.md/crop-operations.md` "Hauling and storage" | source-verified |
| Spot sale | `sell_spot`; `productId`/`product_id`, `lotId`, optional quantity, `signalRef` | `marketsToolEntries`, `M/A/E` | `sellSpotToolEntries` → `spotQuoteForLot`/`sellSpotLot` | Consumes lot, posts cash + `crop_sales`, applies grade/refusal gates | Night market sweeps | Lot depletion, buyer standing, signal provenance | Quote, refusal codes, `ignoredArgs` | Cash exactly once; engine quote authoritative | `src/farmbench/engine/markets.ts#spotQuoteForLot`, `#sellSpotLot`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#UNSELLABLE_CROP_CODE` | source-verified |

## Gate-by-gate assessment

**Exposed.** Harvest and sale tools are registered once and provider-visible; the new
`harvestGradeForCrop` is an internal authority with a live caller, not a tool. All names unique by
registry construction.

**Reachable.** Harvest needs a mature, trafficable stand and a matching header (or explicit
mismatch acknowledgment). `sell_spot` needs a saleable lot; cover crops are refused at the lot mint
and sale gate. Drying/storage are optional and capacity-gated. Irrigation/drying prerequisites are
enabling-tool gated, not hidden state.

**Executed.** Harvest booking plans zones through `planHarvestFanout` (maturity, PHI, failed status,
header). Completion mints one lot per order with idempotency; nutrients settle via
`settleCropNutrientsAtHarvest` capped by the available pool. `sell_spot` checks the engine quote,
grade floor, refusal gate and buyer standing before posting.

**Effective.** Rotation history is consumed by `refinedRotationQualityFactor` and the zone-aware
rotation penalty; `harvestGradeForCrop` now centralizes the top-grade floor. However, on a zoned
stand `advanceAllZones` passes no quality channels (`agronomy.ts` line 2124), so the zone stand's
`cumulativeQuality` carries only kill-gate/thermal effects — amendment uptake, intercrop
competition, water/nutrient/pest/physical/management stress never reach grade or yield (F22-02).
A mature `cover_mix` zone passes booking (`planHarvestFanout` has no saleability check) and then
throws in `harvestZone` (F22-09). The sale path itself is single-authority and anti-mint.

**Observable and recoverable.** `get_field_status` publishes a bounded `explain` block
(`yieldLimiters`, `qualitySplit`, `pollinationPct`); `manage_harvest status` exposes harvest
summaries. Sale refusals are specific (`NO_SUCH_LOT`, `NON_BUSHEL_LOT`, `UNPRICED_CROP`,
grade refusals) with enabling tools. The cover-zone harvest failure has no booking-time guard
(F22-09).

**Settled and durable.** One lot per harvest order, one cash posting per sale, harvest summaries
survive the year boundary behind four-season retention, and invariants assert reconciliation.
The two fieldId-tagged postings are harvest stone/rock repairs; seed/fertilizer/chemical/field-work/
storage/sale debits are not attributed, so plan realized cost is understated (F22-01).

**Repeatable and economical.** Second harvest cycles work; guard paths (failed stand, PHI, cover,
unpriced lot) fail safely except the cover-zone throw. No run was executed, so cash-once and
profitability are source-argued, not runtime-probed.

## Findings

- **F22-09 (Medium)** Zoned harvest of a cover stand is bookable but throws `UNSELLABLE_CROP`
  in the zone commit.
- **F22-01 (Medium)** Plan realized cost / lot value attribution incomplete across the sale path.
- **F22-02 (High)** Regeneration effects do not reach zoned harvest grade/yield.

## Resolved since prior audit

- `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` is a new, live single authority for
  crop-specific top-grade floors; `crop-completion-harvest.ts` calls it (line 1456).
- `soil.ts#coverFractionForField` and `#nitrateLeachingKgHa` are new live helpers reached from
  field status, runoff and observation projections.
