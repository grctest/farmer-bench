# Findings and fixes — winter wheat

Severity scale used here (shared consequence contract is not shipped in this repository, so the scale is stated explicitly):

- **Critical** — a consequence promised by the tool/catalog cannot occur on any supported path, or an action that is correct by the rules cannot earn its promised outcome.
- **High** — a major gate is wrong on a supported path, or state is left permanently unrecoverable/unsafe.
- **Medium** — a real divergence, missing marking or missing observation with bounded value impact.
- **Low** — dead helper, unbounded resource, misleading label or recap understatement.

All findings are source-derived. None was runtime-probed (no probe authorized).

## Resolved since prior audit

The prior report's findings were treated as historical leads and re-checked against current source. None is resolved.

| Prior finding | Status | Current implementing symbol / evidence |
|---|---|---|
| F1 (prior, Medium) — default 365-day horizon cannot reach the harvest | **Still open** | `HARVEST_HORIZON_REQUIREMENTS` (`run-config.ts:96-98`), `requiredHarvestHorizonDays` (`101-109`), `harvestHorizonDaysForCrop` (`registry-work-order-harvest.ts:195-200`), `requiresMultiYear` disclosure (`registry-work-order-planting.ts:1761-1763`), `SEASON_HORIZON_DAYS` (`season/manager.ts:9`). Re-ranked High here (F2 below) because the default season is 365 while the crop needs 730. |
| F2 (prior, High) — unharvested winter wheat writes no carry-over marker | **Still open, deeper** | `UNHARVESTED_HISTORY_MARKERS` (`field-history.ts:689-693`) still lists only pumpkin/dry bean. Additionally `withPlantingHistoryQuality` (`field-history.ts:663-679`) is the only writer of a no-yield planting row and has **no caller**, so the marker machinery is dead for every crop in a fresh run. Tracked as F7 below. |
| F3 (prior, Low) — straw is a byproduct lot with a once-key but no refusal path of its own | **Still open, refined** | Straw is saleable through `sell_bulk_lot` (`manure.ts:47-174, 924-935`) at the catalog 12¢/kg; `strawIncomeOnceKey`/`strawIncomeAlreadyPosted` (`market-sale-paths.ts:249-257`) still have no callers. No double sale was found. Tracked as F9 below. |

The prior README also claimed “straw income”; that is corrected here: there is no dedicated straw-income authority, only a generic bulk-lot sale and bedding consumption.

---

## F1 (Critical) — The Feekes 10.5.1 head-spray credit can never be earned for winter wheat

- **Where:** `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` (`22-71`), recomputed every tick at `advanceCropStandTick` (`755-758`); `src/farmbench/engine/crop-completion.ts#fungicideSprayedAtHead` (`1288-1321`); consumed by `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (`1124-1132`) and `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (`473-482`);
- **Caller chain:** `spray_field` → `createSprayWorkOrder` stores `growthStageAtApplication = field.cropStand?.stage` (`registry-work-orders.ts:2003-2020`) → completion → `completedHarvestSprays` → `fungicideSprayedAtHead` at harvest.
- **Why it fails:** `predictedFloweringDayFor` is `plantingDay + round(gddTarget × FLOWERING_GDD_FRACTION / CALIBRATED_DAILY_GDD)`. For winter wheat: `1650 × 0.6 / 12 = 82.5 → 83` days after planting. Planted Sep 1 (run day 185) gives predicted day 268, and `headingOrdinal = plantingYear × 365 + 268 = 268` (year 0, late December). Real anthesis happens after vernalization in year 1 (absolute ordinal roughly 400–500). `fungicideSprayedAtHead` requires the spray's absolute completion ordinal within ±7 of that heading ordinal **and** a stage tag containing `flower`/`head`/`anthesis`; the stage tag is the actual stand stage, which is only `flowering` long after ordinal 268. No (stage, ordinal) pair can satisfy both.
- **Persisted before/after:** before, `effectData.growthStageAtApplication` = `'flowering'` and a spray record exists; after harvest, `harvestReport.sprayedAtHead` is `false` and the lot grade is forced through the unsprayed branch (`0.88`/US No. 3 at pressure ≥ 0.25, `0.55–0.7`/sample at ≥ 0.5, `crop-quality.ts:2006-2031`).
- **Ledger/NAV effect:** the spray cost is paid in full (`cash` out) while the promised protection value never enters `lot.valueCents`; in a wet head-emergence year the grain lot can lose up to ~45% of its value versus the protected branch.
- **Evidence class:** source-verified.
- **Exact fix:** persist a true anthesis ordinal on the stand when the stage first reaches `flowering` (write `anthesisOrdinal = absoluteRunDay(yearIndex, day)` in `advanceCropStandTick`/`advanceZoneTick`, or derive it from `qualityHistory` by the first record whose cumulative `growthGdd` crosses `gddTarget × STAGE_GDD_FRACTIONS.flowering`), and pass that ordinal as `headingOrdinal` from both harvest paths. Add `winter_wheat` to `CROP_SPRAY_WINDOWS` (`pests.ts:1337-1392`) with `profileId: 'fusarium_head_blight'` and an absolute-ordinal deadline so the alert can fire.
- **Positive regression:** 730-day run, seed 1; `plant_field {fieldId:'F-001', cropId:'winter_wheat', zoneId:'Z-01'}` on Sep 1; `spray_field` with a fungicide at the stand's real `flowering` stage in year 1; `harvest_field` inside the year-1 window. Assert `harvestReport.sprayedAtHead === true`, `fusariumTimingAdjustment` is the protected branch (grade ceiling US No. 2/US No. 1, not forced sample), and the lot value is at least the protected factor.
- **Negative regression:** same run without the spray. Assert `sprayedAtHead === false`, grade `sample` at head pressure ≥ 0.5, and a November fungicide pass (vegetative stage) does not count as the head spray.

## F2 (High) — The default 365-day season cannot realize a winter-wheat harvest

- **Where:** `src/farmbench/engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS` (`96-98`, `winter_wheat: 730`), `requiredHarvestHorizonDays` (`101-109`); `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` (`9`, 365); catalog `winter_wheat.json:45-58` (`year_offset: 1`); disclosure at `registry-work-order-planting.ts:1727-1763` and `2254-2277`.
- **Caller chain:** `plant_field` → `createPlantingWorkOrder`/`createZonedPlantingWorkOrder` → stand committed; the deadline is disclosed in the result but not enforced; the season ends after 365 days (`season/attempt.ts` `horizonDays: days`).
- **Persisted before/after:** before, 40 acres free and cash available; after, seed and field-work costs are posted and a stand occupies the field for the rest of the run. No harvest lot is ever minted in a 365-day attempt.
- **Ledger/NAV effect:** cash out for seed/N/work; NAV carries only the growing-crop mark (progress × potential × net price, `crop-valuation.ts:42-67`), which is materially below the harvested value and is haircut 0.85 on the forced basis.
- **Evidence class:** source-verified; catalog committed-artifact.
- **Exact fix:** thread the session horizon into the tool context (`ToolInvocationContext` currently has no horizon; `dispatcher.ts` already owns `horizonEndAbsoluteDay`) and refuse a planting whose `requiredHorizonDays` exceeds the remaining absolute days with a coded `HARVEST_OUTSIDE_HORIZON` unless the caller passes an explicit `multiYearAcknowledged: true`; or make the shipped winter-wheat scenario horizon 730 days.
- **Positive regression:** 730-day session, `plant_field` winter wheat → accepted; the result still carries `requiredHorizonDays: 730`.
- **Negative regression:** 365-day session, `plant_field` winter wheat without acknowledgement → coded refusal with `requiredHorizonDays: 730`, no seed consumed, no ledger posting, no stand created; with `multiYearAcknowledged: true` it books and discloses.

## F3 (High) — A mature whole-field winter-wheat stand past Jul 20 is permanently unrecoverable

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` (`322-365`) returns `OUTSIDE_HARVEST_WINDOW` forever after the year-1 window; `src/farmbench/tools/registry-work-orders.ts#terminationAllowedForStand` (`221-228`) and `createTerminateWorkOrder` (`2631-2640`) return `NOT_A_COVER` for a healthy mature stand.
- **Caller chain:** `harvest_field` → `createHarvestWorkOrder` → window refusal; `terminate_crop` → `createTerminateWorkOrder` → `terminationAllowedForStand` → refusal. Nothing else clears an annual stand (`cropStand` clearing sites: harvest, terminate, perennial life expiry).
- **Persisted before/after:** the stand stays `mature` with its quality history; the field never becomes plantable again; `shatterPct` keeps growing at Night. No notice or alert is emitted.
- **Ledger/NAV effect:** no cash; NAV keeps the growing-crop mark forever (annual progress capped at 1), so the score carries an unrealizable asset and the field's opportunity cost for the rest of the run.
- **Evidence class:** source-verified.
- **Exact fix:** extend `terminationAllowedForStand` (or `createTerminateWorkOrder`) to allow a priced termination/write-off of an annual stand once its catalog harvest window has closed, or relax the window refusal into a late harvest with the same delay/shatter pricing the zoned path already uses. Do not silently clear the stand.
- **Positive regression:** whole-field state at year 1 day 250 with a mature stand; `terminate_crop` returns OK (or `harvest_field` returns OK with shatter loss), field is plantable next day, and NAV drops the growing-crop bucket exactly once.
- **Negative regression:** a mature stand inside the window still refuses `terminate_crop` with `NOT_A_COVER` and accepts `harvest_field`; a failed stand still terminates.

## F4 (High) — Autumn replant of winter wheat is refused as `NO_REPLANT_WINDOW` and throws out of the Night completion

- **Where:** `src/farmbench/engine/crop-zones.ts#replantZone` (`1043-1082`) → `canReplantZone` (`961-979`) with `DEFAULT_FROST_DAY = 290`, `DEFAULT_GDD_PER_DAY = 12` and `ZONE_GDD_TARGETS.winter_wheat = 1650` (`136-152`); call site `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (`868-873`), whose catch rethrows (`996-1002`) with no catch in `scheduler/index.ts:2657-2669`.
- **Caller chain:** `plant_field {replant:true}` on a failed zone → work order `replant: true` (`registry-work-order-planting.ts:2142`) → scheduler completion → `applyZoneDECommit` → `replantZone` → `canReplantZone` → throw.
- **Why it fails:** in the autumn window (run days 178–219) the remaining season to frost day 290 is `852–1,344 GDD`, below the `1,650` target, even though winter wheat is explicitly a multi-year, overwintering crop. The check assumes a same-season crop.
- **Persisted before/after:** before, a failed zone stand and a booked replant order; after, the order is complete but the zone is unchanged and the tick errors. The failed stand remains until a separate terminate pass.
- **Ledger/NAV effect:** seed/work already booked for the replant can be charged while no stand is planted; the field stays idle.
- **Evidence class:** source-verified.
- **Exact fix:** make the replant window crop-aware (skip `canReplantZone` for crops with `vernalization_included`/year-offset harvest, or compute remaining GDD across the year boundary), and validate it at the tool boundary so a refusal is a coded `NO_REPLANT_WINDOW` result before the order is booked instead of a `TypeError` during completion.
- **Positive regression:** failed winter-wheat zone on Sep 10; `plant_field {replant:true}` returns OK (or a coded refusal) with no exception; if accepted, the zone carries a new stand and the seed expense posts once.
- **Negative regression:** a spring crop that truly cannot finish still returns `NO_REPLANT_WINDOW`; replaying the Night completion never throws.

## F5 (High) — Zoned and whole-field paths enforce different winter-wheat calendar rules

- **Where:** zoned harvest `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` (`675-970`) has no year-offset window check; the check lives only in the whole-field branch (`322-365`). Zoned planting `createZonedPlantingWorkOrder` never calls `outsideCatalogWindowWarning` (only the whole-field path does, `1431-1438`) and `plantZone` (`crop-zones.ts:493-499`) uses the legacy slope without `finalPlantingCoverage` (`crop-completion.ts:861-868`).
- **Caller chain:** every opening field carries zones (`scenario.ts:729-750`), so `harvest_field`/`plant_field` route to the zoned branches by default (`registry-work-order-harvest.ts:260-263`; `registry-work-order-planting.ts:1800+`).
- **Persisted before/after:** a mature zone stand can be harvested on any day (before Jul 5 or after Jul 20), whereas the whole-field stand can only be harvested in the window; a late zoned planting misses the `void_uninsured` fitness penalty and the catalog-window warning.
- **Ledger/NAV effect:** earlier/later lots settle with different delay/moisture losses; the zoned late harvest is the only way to salvage a stand the whole-field path would strand. The zoned early harvest can realize grain before the catalog optimum, and the zoned late planting can book insurance-voided acres at full fitness.
- **Evidence class:** source-verified.
- **Note on committed evidence:** `tests/unit/wheat-730d-replay.test.ts` builds its field from `buildStartingState` (which carries opening zones) and expects `OUTSIDE_HARVEST_WINDOW` on a year-0 attempt; current source routes that call to the zoned branch, which never emits that code. The test was **not run**; the expectation is inconsistent with the routing.
- **Exact fix:** move the year-offset window check into one shared helper called by both harvest branches (or delete it if the window is advisory and rely on maturity + delay loss), and call `outsideCatalogWindowWarning` plus `finalPlantingCoverage` in the zoned planting path.
- **Positive regression:** zoned year-0 harvest attempt at day 200 → `OUTSIDE_HARVEST_WINDOW`; zoned year-1 harvest inside the window → OK.
- **Negative regression:** zoned planting after Oct 17 reports the final-planting void and the catalog-window warning, and the stand's fitness carries the 0.7 factor.

## F6 (Medium) — Whole-field winter-wheat harvest never stamps `donRiskPct`; the zoned harvest does

- **Where:** `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` sets `donRiskPct` only inside `if (crop.id === 'barley')` (`1158-1164`, lot write `1438`); `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` sets it for `winter_wheat || barley` whenever disease pressure > 0 (`473-499`). `crop-quality.ts#cropQualityRefusal` has no winter-wheat branch (`2309-2405`).
- **Caller chain:** harvest completion → `harvestToInventory` → lot → `effectiveGradeForLot`/`settledLotPriceCents` (`drying.ts:1382-1473`; `market-sale-paths.ts:476-604`) → `sell_spot`.
- **Persisted before/after:** the whole-field lot has `donRiskPct` absent; the zoned lot of the same crop and pressure has it set. `mycotoxinRiskIndex` therefore cannot floor the whole-field lot with field DON (`drying.ts:1370-1373`).
- **Ledger/NAV effect:** a DON-suspect whole-field lot sells at its labeled grade (e.g., US No. 2) instead of `sample`; the zoned lot of the same truth is capped to sample at the sale gate. Difference is the 15% sample haircut plus any refusal.
- **Evidence class:** source-verified.
- **Exact fix:** hoist the `donRiskPct` assignment out of the barley-only branch so winter wheat stamps it on both paths, and add a `winter_wheat` branch to `cropQualityRefusal` if a hard refusal is intended.
- **Positive regression:** whole-field wheat at head pressure 0.6 with no spray → `lot.donRiskPct = 60`, `effectiveGradeForLot` returns `sample`, `sell_spot` pays the sample price.
- **Negative regression:** dry head pressure 0 → `donRiskPct` absent and the grade is unchanged; a sprayed head with pressure 0.2 keeps its grade.

## F7 (Medium) — The unharvested carry-over marker machinery has no live producer and excludes winter wheat

- **Where:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (`689-693`, pumpkin/dry bean only), `unharvestedHistoryMarkers` (`720-730`), `unharvestedCarryoverFitnessFactor` (`745-777`); the only writer of a no-yield planting row `withPlantingHistoryQuality` (`663-679`) has **no caller**; consumers `scheduler/carry-over.ts#carryOverFieldMarkers` (`30-62`) and `observe-alerts.ts:1176-1191`.
- **Caller chain:** none for the marker producer. A stand left unharvested writes no history row at all (harvest is the only writer with a yield).
- **Persisted before/after:** before, a winter-wheat stand is left standing; after rollover, `fieldHistory` contains no wheat row, `unharvestedHistoryMarkers` is `[]`, `unharvestedCarryoverFitnessFactor` is `1`, and no `field:unharvested:*` alert exists.
- **Ledger/NAV effect:** none directly; the missing carry-over means the next crop pays no pathogen/weed/residue fitness penalty even though the stand was left standing.
- **Evidence class:** source-verified.
- **Exact fix:** call `withPlantingHistoryQuality` at planting completion (whole-field and zone) so a no-yield row exists, and add `winter_wheat: 'unharvested_winter_wheat'` to the marker table (its host group `sorghum_small_grain` already exists).
- **Positive regression:** plant winter wheat, never harvest, roll to year 1, plant barley → `unharvestedCarryoverFitnessFactor < 1` and a `field:unharvested:F-001:winter_wheat` alert.
- **Negative regression:** harvested winter wheat → no marker and factor exactly 1; a fresh field with no history stays 1.

## F8 (Medium) — Winter wheat has no Fusarium spray-window alert, no winterkill alert, and a non-tool enabling hint

- **Where:** `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` (`1337-1392`) has no `winter_wheat`; `cropSprayWindowAlert` (`1395-1457`) returns null. Winterkill has no named alert; the `crop:frost` alert reads `stand.frostDamagePct` (`observe-alerts.ts:1337-1344`) which is not persisted on a killed stand because the kill returns before telemetry (`agronomy.ts:1922-1935`). `HARVEST_OUTSIDE_HORIZON` sets `enablingTool: 'season --days 730'` (`observability.ts:1082-1090`), which is not a registered tool.
- **Caller chain:** `environmentalReadinessAlerts` → `buildObservation`; `getFieldStatus` for the horizon notice.
- **Persisted before/after:** no alert ids are emitted for the wheat head window or a winterkilled stand; the field-status notice names an uncallable tool.
- **Ledger/NAV effect:** none directly; the agent misses the deadline and takes the unsprayed F1 branch, or discovers a dead stand only by reading field status.
- **Evidence class:** source-verified.
- **Exact fix:** add a winter-wheat spray-window rule with year-aware (absolute ordinal) bounds; emit a `crop:failed`/winterkill alert from the persisted `stage: 'failed'` + `deathCause` with `terminate_crop`/`get_replant_advice` as enabling tools; replace the CLI string with a registered tool or a non-tool `hint` field.
- **Positive regression:** wet head pressure 0.6 → `crop:spray_window:winter_wheat:F-001` with a deadline and `spray_field`; a frost-killed stand → an alert naming `terminate_crop`.
- **Negative regression:** dry pressure 0 → no spray-window alert; a healthy stand → no failed alert.

## F9 (Medium) — Straw is credited by two authorities; the dedicated straw sale authority is dead

- **Where:** free mint at harvest `crop-completion-harvest.ts:574-585, 1626-1634, 1661-1666` and `crop-zone-commit.ts:1191-1202`; priced `bale_straw` path `crop-operations.ts:2316-2345` (`MIN_BALE_RESIDUE_KG_HA = 300`); sale via generic `sell_bulk_lot` (`manure.ts:47-174, 924-935`); dead `strawIncomeOnceKey`/`strawIncomeAlreadyPosted` (`market-sale-paths.ts:249-257`).
- **Caller chain:** harvest completion → straw lot in inventory → bedding consumption (`livestock.ts:487-518`) or `sell_bulk_lot`; separately `start_work_order bale_straw` → second straw lot from the remaining residue.
- **Persisted before/after:** after a wheat harvest, one straw lot (~1,665 kg/ac at full yield) exists for free; the remaining ~727 kg/ha residue still exceeds the 300 kg/ha bale floor, so a second straw lot can be baled for machine/fuel/labour cost.
- **Ledger/NAV effect:** NAV gains ~19,980¢/ac of straw at harvest with no cost, and sale posts `other_income`; the second pass books another ~3,000¢/ac after real cost. The `incomePostedStamp` never moves.
- **Evidence class:** source-verified.
- **Exact fix:** pick one authority. Either remove the `straw_yielding` harvest mint and require `bale_straw` (with its cost) for straw recovery, or keep the harvest recovery and remove/retarget `bale_straw` for straw-yielding crops; wire `strawIncomeOnceKey` into `sell_bulk_lot` or delete it. Update the `sell_bulk_lot` description (“feed or manure”) to match what it accepts.
- **Positive regression:** harvest winter wheat → exactly one straw lot, with its cost basis (if baling is required, no lot until `bale_straw` completes).
- **Negative regression:** `bale_straw` after the harvest recovery cannot mint a second straw lot from the same residue; a crop without `straw_yielding` mints none.

## F10 (Low) — Stand quality history is unbounded and is copied into every harvest lot

- **Where:** `src/farmbench/engine/phenology.ts#advanceCropStandTick` (`786-798`) appends one record per Night with no cap; `applyHarvestCompletion` copies it into `harvestReport.qualityHistory` (`crop-completion-harvest.ts:1470-1475`); `assertStateInvariants` validates stand fields but not history length (`state/invariants.ts:1065-1120`).
- **Caller chain:** agronomy Night pass → stand → persisted state → harvest lot.
- **Persisted before/after:** a 730-day stand carries ~730 records; a multi-year stand grows without bound, and each harvested lot duplicates the array.
- **Ledger/NAV effect:** none directly; payload, snapshot and archive size grow.
- **Evidence class:** source-verified.
- **Exact fix:** cap the retained history (e.g., keep the latest 365 records plus a running season summary) and prune before writing the harvest report; add a bound check to the stand invariant.
- **Positive regression:** 730-day stand → history length ≤ cap, invariants pass, harvest report bounded.
- **Negative regression:** a 60-day stand keeps its full history and the season quality index is unchanged.

## F11 (Low) — The harvest-window warning is computed against the year-0 window

- **Where:** `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning` (`267-289`) calls `cropCalendarWindow(crop.harvest.window)` without the crop's `year_offset`.
- **Caller chain:** `harvest_field` (whole-field) publishes the warning in its result.
- **Persisted before/after:** none (annotation only). A correct year-1 harvest (absolute 492–507) is compared with the year-0 window (127–142) and reports `outside_catalog_window`.
- **Ledger/NAV effect:** none; misleading agent-facing annotation.
- **Evidence class:** source-verified.
- **Exact fix:** pass `crop.harvest.year_offset ?? 0` into `cropCalendarWindow` for the harvest kind and compare on the absolute day.
- **Positive regression:** whole-field harvest at year-1 day 130 → no `outside_catalog_window` warning.
- **Negative regression:** harvest at year-1 day 160 → warning still present.
