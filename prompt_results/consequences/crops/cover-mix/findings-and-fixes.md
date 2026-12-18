# Findings and fixes — cover mix

Severity per the shared consequence contract. All findings are **source-verified** unless marked otherwise; none is runtime-probed. Every fix names the exact file/symbol, and every finding carries a paired positive and negative regression.

## Resolved since prior audit

Prior report: `prompt_results/consequences/crops/cover-mix/` (historical only, re-checked against current source).

| Prior finding | Status | Current evidence |
|---|---|---|
| F1 (Medium) — no seed-set/volunteer clock for an unterminated cover | **Still open** | No seed-set state exists on `CropStand`/`IntercropState`; `advanceWeedSeedbank` is generic (escaped +0.06, cover −0.05 per day) and `applyCoverTermination` applies a flat ×0.85 [`soil.ts` 1263-1280; `crop-operations.ts` 1516-1521]. Re-filed as F-07 below. |
| F2 (Low) — unterminated cover has no named history marker | **Still open** | `UNHARVESTED_HISTORY_MARKERS` still contains only `pumpkin` and `dry_bean` [`field-history.ts` 689-693]. Re-filed as F-08. |
| F3 (Low) — grazing domain gate needs a runtime negative test | **Open, not probed (no probe authorized)** | The source gate exists: `grazeCoverCrop` refuses at `available <= MIN_COVER_FORAGE_KG_HA` (800) and without a herd [`intercropping.ts` 268-331]. But the new F-01 shows the gate is bypassed on the interseed path because biomass is minted at planting. No runtime evidence is claimed. |
| Prior README claim that `isCatalogCropId` is the null-price guard | **Corrected** | `isCatalogCropId` is only a crop-id membership guard used by `findCropDefinition` [`schemas.ts` 92; `crops.ts` 240]. The actual refusals are in `harvestToInventory`, `settledLotPriceCents` and `harvestZone`. See F-12. |

## F-01 (Critical) — `plant_intercrop` mints full cover biomass; grazing converts it to NAV

- **Where**: `src/farmbench/engine/intercropping.ts#plantIntercrop` (lines 184-207, forage add at 193-194); `INTERCROP_PROFILES.cover_mix.forageKgHa` (72-78); `src/farmbench/engine/intercropping.ts#grazeCoverCrop` (323-404); `src/farmbench/engine/scoring.ts#collectRawSums` (771-779); `src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG`.
- **Caller chain**: `plant_intercrop` tool → `plantIntercrop` (writes `forageKgHa`); `graze_cover_crop` tool → `grazeCoverCrop` (reads `forageKgHa`, writes `feedReserveKg`/`feedReserveValueCents` and the paddock); NAV reads herd reserves through `collectRawSums`.
- **Persisted before/after**: before a 40-acre field has `forageKgHa` ≈ 0; after plant +6,178. After one graze: field forage −5,378 → 800, herd `feedReserveKg` +≈87,055 kg and `feedReserveValueCents` +≈2,611,650¢, `coverGrazingPaddock` restDays 0.
- **Ledger/NAV effect**: seed debit 184,000¢ and labour debit ≈2,151¢; NAV inventory bucket +≈2,611,650¢. Net ≈ +2,425,499¢ per cycle, repeatable every 30 days after a free termination.
- **Evidence class**: source-verified.
- **Exact fix**: in `plantIntercrop`, do not add `profile.forageKgHa`. Persist an intercrop biomass initialized from the field's GDD-derived cover truth (`coverMixBiomassKgHa` when a cover stand exists, else 0) and advance it in the agronomy tick; make `grazeCoverCrop` read that persisted biomass and enforce an establishment age (e.g. `INTERCROP_MIN_TERMINATION_AGE_DAYS`). Also refuse `plant_intercrop` outside the catalog Sep 1–Oct 5 window and below the 4 °C soil gate, or price the late slope.
- **Negative regression**: seed 1, standard; `buy_livestock` to create a herd, then `plant_intercrop {fieldId:'F-001', companionId:'cover_mix'}` and `graze_cover_crop {fieldId:'F-001', herdId:'<id returned by buy_livestock>', days:1}` on the same day → refusal (`PRECONDITION_FAILED`, biomass below floor), `feedReserveValueCents` unchanged, no grazing record.
- **Positive regression**: after enough GDD that biomass exceeds 800 kg/ha, the same graze succeeds; `feedReserveValueCents` delta equals `consumedKgHa × acresToHectares(acres) × 30` and `field.forageKgHa` falls by exactly the consumed amount; a second graze before 21 rest days is refused.

## F-02 (High) — 5,000¢/ac service credit is unreachable on zoned fields

- **Where**: `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (1447-1574; `isCoverMix` at 1460; credit block 1527-1572); `src/farmbench/tools/registry-work-orders.ts#createZonedTerminateWorkOrder` (245-346) and `#createTerminateWorkOrder` (2602-2648); `src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField` (322-375) with the opening attach at 729-749; `src/farmbench/engine/scheduler/index.ts` (2616-2622, 2644-2670); `src/farmbench/engine/intercropping.ts#terminateIntercrop` (427-475).
- **Caller chain**: `terminate_crop` → `createTerminateWorkOrder` → zones present → `createZonedTerminateWorkOrder` (order carries `zones`) → scheduler completion → `applyFieldOperationCompletion` → `applyCoverTermination` (`field.cropStand` undefined) → service block skipped → `applyZoneDECommit` → `terminateZoneCover`.
- **Persisted before/after**: before, `field.cropStand` undefined and zone stands `active`; after, zone stands terminated and `serviceCreditPostedYearIndex` still absent. No ledger posting.
- **Ledger/NAV effect**: zero service income on the canonical opening field; the observation still advertises `serviceCreditCents = 5,000 × acres` [`observe-views.ts` 3448-3451].
- **Evidence class**: source-verified.
- **Exact fix**: in `applyCoverTermination`, derive `isCoverMix` from either `field.cropStand?.cropId === 'cover_mix'` or the targeted zones' cover stands (the same zones `zonedCoverTerminationNitrogenKgHa` already resolves), and post the service credit through one shared helper used by both `applyCoverTermination` and `terminateIntercrop`. Make `serviceCreditPostedYearIndex` the read authority for the once-per-field-year guard instead of `fieldHistory`.
- **Negative regression**: seed 1, F-001 (zoned), plant `cover_mix` through `plant_field` in the window, terminate through `terminate_crop` → exactly one `cash` debit of `5,000 × 40 = 200,000¢` with the memo `cover_mix soil service credit: F-001 year 0`; a second termination in the same year posts nothing.
- **Positive regression**: the same sequence on a zone-less field keeps the current single posting; `scoreFarmRun.serviceCreditCents` equals 200,000 in both cases and NAV rises by the same cash amount.

## F-03 (High) — Four different N settlements for one cover termination

- **Where**: `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (1467-1491) and `#zonedCoverTerminationNitrogenKgHa` (1411-1444); `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (609-636); `src/farmbench/engine/intercropping.ts#terminateIntercrop` (448-461).
- **Caller chain**: `terminate_cover` work order (whole-field vs zoned) → `applyCoverTermination`; `harvest_field` on cover → `applyHarvestCompletion`; `terminate_intercrop` → `terminateIntercrop`.
- **Persisted before/after**: one cover stand; after, soil N differs by route: `38 × 1.12085 × biomassFraction` kg/ha (whole-field), `38 × 1.12085 × zoneShare` per zone, `42.59` kg/ha plus 0.03 organic matter and −30% compaction (harvest), or fixed `43` kg/ha (tool).
- **Ledger/NAV effect**: none posted directly; the N enters the soil pool and later crop uptake/yield.
- **Evidence class**: source-verified.
- **Exact fix**: replace all four with one `settleCoverTermination(state, field, clock, {route})` that applies the catalog N credit scaled by `coverMixGddFraction`, writes one history row, applies one weed factor and posts the service credit once. Route-specific extras (harvest residue, compaction relief) belong on the harvest settlement of a saleable crop, not the cover.
- **Negative regression**: same stand, four routes → identical soil N delta and identical history row.
- **Positive regression**: a low-biomass stand pays proportionally less N on every route; a full stand pays the full 42.59 kg/ha once.

## F-04 (High) — Service credit and weed suppression are unconditional

- **Where**: `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (1516-1521 weed multiplier; 1527-1572 credit block with no biomass or success gate).
- **Caller chain**: work-order completion → `applyCoverTermination`.
- **Persisted before/after**: a failed or grazed-down stand (`forageKgHa` 0–800) is cleared and `weedSeedbank` is multiplied by 0.85; `cash` +5,000¢/ac and `other_income` −5,000¢/ac post.
- **Ledger/NAV effect**: +5,000¢/ac cash for zero ecological service; NAV rises by that cash.
- **Evidence class**: source-verified.
- **Exact fix**: gate the service credit on `biomassFraction` (for example post `round(5,000 × biomassFraction)`) and gate the weed suppression on the same fraction (`1 − (1 − 0.85) × biomassFraction`). A failed stand should pay zero.
- **Negative regression**: force a failed stand (winterkill), terminate → no service posting, `weedSeedbank` unchanged.
- **Positive regression**: a full-canopy termination still pays 5,000¢/ac and lowers the seedbank by 15%.

## F-05 (High) — Zoned harvest of a cover is bookable, then throws at zone commit

- **Where**: `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` (269-343); `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` (675-870); `src/farmbench/engine/crop-zone-commit.ts` harvest case (1006-1273); `src/farmbench/engine/crop-zones.ts#harvestZone` (1237-1246); `src/farmbench/engine/scheduler/index.ts` (2660-2669, no catch).
- **Caller chain**: `harvest_field` on a mature cover zone → order created → zone commit → `harvestZone` throws `ToolInputError UNSELLABLE_CROP` → wrapped `Error` → escapes `applyZoneDECommit` → `runScheduler` → `runTick` → dispatcher classifies as harness error.
- **Persisted before/after**: no state change is promised; the attempt fails instead.
- **Ledger/NAV effect**: none; the cost is a non-rankable attempt.
- **Evidence class**: source-verified.
- **Exact fix**: in `planHarvestFanout`, return `ZONE_NOT_MATURE` (or a new `UNSELLABLE_COVER` with `enablingTool: terminate_crop`) for `cover_mix` zones; and in the `terminate_cover`/harvest zone-commit cases, catch and convert the `UNSELLABLE_CROP` into a `settlementFailedReason` notice rather than an escaping throw.
- **Negative regression**: `harvest_field` on a zoned mature cover → clean refusal with `enablingTool: terminate_crop`, no order booked, no harness error.
- **Positive regression**: a normal grain zone still harvests and mints its lot.

## F-06 (Medium) — Residue removal is not implemented

- **Where**: `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (1602, 1627); callers `src/farmbench/engine/scheduler/index.ts` (2616-2622), `src/farmbench/engine/coop-system.ts` (1049), `src/farmbench/engine/custom-job-market.ts` (185), `src/farmbench/tools/registry/machinery/hire-contractor.ts` (1208); `src/farmbench/engine/soil.ts#residueFateCreditForBiomass` (999-1013); `src/farmbench/engine/harvest-logistics.ts#setStrawFate` (207-219).
- **Caller chain**: no caller supplies `residueFate`; `setStrawFate` writes `field.strawFate` which no termination reads.
- **Persisted before/after**: `strawFate` may be `bale|chop|graze`, but termination always returns residue and always applies the 0.85 weed factor.
- **Ledger/NAV effect**: the forfeited N/mineralisation and weed suppression cannot occur.
- **Evidence class**: source-verified.
- **Exact fix**: thread `field.strawFate === 'bale'` into the termination call as `residueFate: 'removed'` (or add an explicit `residueFate` argument to `terminate_crop`), and have `applyCoverTermination` use `residueFateCreditForBiomass`.
- **Negative regression**: set straw fate `bale`, terminate → N credit 0 and weed factor 1.0; the removed residue is added to a straw lot only.
- **Positive regression**: straw fate `chop`/absent → N credit and 0.85 weed factor as today.

## F-07 (Medium) — No seed-set clock or late-termination penalty

- **Where**: `src/farmbench/engine/agronomy.ts` (1481-1492); `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (1263-1280); `src/farmbench/engine/crop-operations.ts` (1516-1521); `src/farmbench/engine/intercropping.ts#terminateIntercrop` (455-469).
- **Caller chain**: agronomy every phase → `advanceWeedSeedbank`; termination → flat ×0.85.
- **Persisted before/after**: a standing escaped cover gains only `(0.06 − 0.05) × days` seedbank; termination always multiplies by 0.85, so late termination is not worse than early in seedbank terms; `terminateIntercrop` never touches `weedSeedbank`.
- **Ledger/NAV effect**: at most −15% follower yield at a full seedbank [`yield.ts` 377-386], unreachable from late termination alone.
- **Evidence class**: source-verified.
- **Exact fix**: persist a seed-set clock on the cover stand advanced by GDD past flowering; on termination add `seedSetShare × escaped` to `weedSeedbank` and reduce the service credit; make `terminateIntercrop` apply the same seedbank settlement; add an alert with `terminate_intercrop`/`terminate_crop` as `enablingTool`.
- **Negative regression**: leave rye standing past seed set, terminate, plant follower → `weedSeedbank` strictly higher than terminating before seed set; follower `soilMemoryYieldFactor` lower.
- **Positive regression**: terminate before seed set → no seedbank increase beyond the standing accrual and the full service credit.

## F-08 (Medium) — No named unterminated-cover marker across the year boundary

- **Where**: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (689-693); `#unharvestedCarryoverFitnessFactor` (745-777).
- **Caller chain**: `applyPlantCompletion` folds the carryover factor for marked crops; `cover_mix` is absent.
- **Persisted before/after**: the stand persists across day 365 but history carries no cover marker.
- **Ledger/NAV effect**: the follower's carryover penalty is zero for a preceding unterminated cover.
- **Evidence class**: source-verified.
- **Exact fix**: add `cover_mix: 'unterminated_cover'` to `UNHARVESTED_HISTORY_MARKERS` (or a dedicated cover marker list) and emit a year-boundary notice with `terminate_crop` as the enabling tool.
- **Negative regression**: never terminate, roll over → marker or notice present and the successor's fitness factor < 1.
- **Positive regression**: terminate before rollover → no marker and factor exactly 1.

## F-09 (Medium) — `serviceCreditPostedYearIndex` is write-only; dedupe rides on bounded history

- **Where**: `src/farmbench/engine/crop-operations.ts` (1494-1506, 1558-1564); `src/farmbench/engine/state/field-state.ts` (123-130); `src/farmbench/tools/registry/observability.ts` (1155-1160); `src/farmbench/engine/field-history.ts#withFieldHistory` (24-46).
- **Caller chain**: termination reads `fieldHistory` for the guard, writes the watermark; only the observation reads the watermark.
- **Persisted before/after**: `serviceCreditPostedYearIndex = year` is written but `withFieldHistory` can replace the same year's row with another crop, removing the guard.
- **Ledger/NAV effect**: a second service credit could post if the history row is replaced between terminations.
- **Evidence class**: source-verified.
- **Exact fix**: use `serviceCreditPostedYearIndex === clock.yearIndex` as the primary guard in `applyCoverTermination`, and keep the memo dedupe as the ledger backstop.
- **Negative regression**: terminate, overwrite the year's history with a cash crop record, plant and terminate a second cover in the same year → still exactly one service credit.
- **Positive regression**: the next crop year posts exactly one new credit.

## F-10 (Medium) — Two seed-cost authorities for `cover_mix`

- **Where**: `src/farmbench/engine/intercropping.ts#plantIntercrop` (177-180, flat 4,600¢/ac); `src/farmbench/engine/crop-completion.ts#effectivePlantingSeedRate` (737-758); `src/farmbench/catalog/data/products/seed.json` (`seed-cover_mix` 95¢/lb).
- **Caller chain**: `plant_intercrop` charges the profile cost and consumes no seed inventory; `plant_field` settles the 93 lb/ac blend through seed inventory/scheduler.
- **Persisted before/after**: same crop planted twice costs 4,600¢/ac or ≈8,835¢/ac depending on verb.
- **Ledger/NAV effect**: a 4,235¢/ac cheaper route through `plant_intercrop`.
- **Evidence class**: source-verified.
- **Exact fix**: make `plantIntercrop` consume the same `seed-cover_mix` inventory/price basis as planting (`effectivePlantingSeedRate` × catalog price), or document the profile as a deliberate discounted interseed rate in the catalog.
- **Negative regression**: both verbs on the same acre charge the same seed cents (or the discount is catalog-declared and reported).
- **Positive regression**: no seed inventory → both refuse with `order_input` as the enabling tool.

## F-11 (Medium) — Observation and alert gaps

- **Where**: `src/farmbench/engine/observe-views.ts` (3441-3459); `src/farmbench/tools/registry/observability.ts` (1122-1163); `src/farmbench/engine/intercropping.ts#intercropAlerts` (535-561); `src/farmbench/engine/observe-alerts.ts` (2016-2028, 4618-4620).
- **Caller chain**: observation tail per round; field status per read.
- **Persisted before/after**: no state change; the agent sees an optimistic credit and a misdirected tool.
- **Ledger/NAV effect**: none; it is a decision-quality gap.
- **Evidence class**: source-verified.
- **Exact fix**: key the `coverMix` view on `field.cropStand?.cropId === 'cover_mix' || field.intercrop?.companionId === 'cover_mix'`; publish posted/unposted credit next to `serviceCreditCents`; have `intercropAlerts` choose `terminate_crop` when no intercrop seam exists; raise a `cover_ready` alert from `coverTerminationReady`-equivalent logic for whole-field stands with a `deadlineDay` and seed-set risk; add a frost-risk line for winter dormancy.
- **Negative regression**: a whole-field cover gets a `cover_ready` alert naming `terminate_crop`; a posted credit reads as posted.
- **Positive regression**: an interseeded cover still names `terminate_intercrop`.

## F-12 (Low) — `cover_mix_service` is an inert catalog channel

- **Where**: `src/farmbench/catalog/data/markets/markets.json` (178-188).
- **Caller chain**: none; no source references the id.
- **Persisted before/after**: n/a.
- **Ledger/NAV effect**: none.
- **Evidence class**: committed-artifact.
- **Exact fix**: remove the channel or annotate it as display-only with a comment and a loader exclusion.
- **Negative regression**: a sale attempt for `cover_mix` still refuses with `UNSELLABLE_CROP` and never resolves this channel.
- **Positive regression**: catalog validation still reports the same channel counts after an intentional removal.

## F-13 (Low) — The 38 lb/ac rotation N credit is caller-only

- **Where**: `src/farmbench/engine/nutrient-recommendations.ts` (192, 507-531, 579-616); `src/farmbench/tools/registry-work-orders.ts` (1633-1667).
- **Caller chain**: `authoritativeCreditedNRecommendation` is called without `coverCropId`, so `rotationNitrogenCredits`' cover term never applies on the live fertilizer path.
- **Persisted before/after**: no state change.
- **Ledger/NAV effect**: the recommendation is 38 lb/ac higher than it would be if the cover were passed; if wired later it would double-count the termination N already added to soil.
- **Evidence class**: source-verified.
- **Exact fix**: either pass the persisted preceding cover id and remove the termination N from soil, or delete the caller-only cover term and document that the cover N is banked only at termination.
- **Negative regression**: a field after cover termination does not receive both the soil N and the recommendation credit.
- **Positive regression**: the MRTN readout still reports the same credits it can defend.

## F-14 (Low) — Zoned N history key uses the planting year

- **Where**: `src/farmbench/engine/crop-zones.ts#terminateZoneCover` (985-1007, `yearIndex: zone.plantingYear ?? 0`); `src/farmbench/engine/crop-operations.ts#zonedCoverTerminationNitrogenKgHa` (1427-1443, matches `clock.yearIndex`).
- **Caller chain**: zone commit → `terminateZoneCover`; next completion → `applyCoverTermination` reads the history.
- **Persisted before/after**: after a fall planting/spring termination, the entry year is the planting year, so a later pass finds no match; a same-year plant/terminate can match twice.
- **Ledger/NAV effect**: under- or double-credit of 38 lb/ac N.
- **Evidence class**: source-verified.
- **Exact fix**: record the termination year on the zone history entry (or a dedicated `terminatedYearIndex`) and match on that, with a once key per zone-year.
- **Negative regression**: fall-plant/spring-terminate then re-run the completion → no second N credit.
- **Positive regression**: a first termination always pays exactly one zone credit.
