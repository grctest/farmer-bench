# Gate 5 — Persistent

**Verdict: Partially functional** (source-verified).

The core Day-365 boundary is safe: no stand, chill hour, failed state, seedbank,
compaction, pathogen pressure, lot condition or ledger entry is reset at the
year boundary, and a 730-day run can harvest, grade and settle the year-0
planting once. Two persistence gaps remain: a second cross-year season is blocked
by the year-1 window pinning (F1), and an unharvested wheat carries no marker
into the next crop (F6).

## Required trace tuple

| Element | Source-verified trace |
|---|---|
| Public tool/action and schema | `plant_field` (year 0), `spray_field`, `harvest_field` (year 1), `end_day`, `manage_storage`, `sell_spot`/`settle_elevator`. |
| Registration / availability predicate | Standard phase predicates; harvest is gated by maturity + harvest window (`harvestWindowBlock`) + frost gate. |
| Handler | `createPlantingWorkOrder`, `createHarvestWorkOrder`, storage/sale handlers. |
| Engine mutation | `advancePhase` rolls `{yearIndex, day 365}` → `{yearIndex+1, day 1}`; `advanceCropStandTick` derives the next `yearIndex` from `qualityHistory` and never clears the stand; annual stand clearing happens only on harvest/termination (`valuation.kind` gating in completion). |
| Scheduler / Night caller | `createSchedulerSystem`; `runTick`; agronomy Night pass. |
| Persisted state | `field.cropStand` (`stage`, `gddAccrued`, `vernalizationHours`, `cumulativeQuality`, `qualityHistory`), `field.weedSeedbank`, `field.soil.compaction`, `field.fieldHistory`, `state.inventory` (lot grade/moisture/DON/sprout/storedDay), `state.ledger.postings`, `state.finance.cashCents`. |
| Observation / alert | `get_field_status` after rollover still publishes the stand, vernalization, stage hold, harvest window; no carry-over marker alert (F6). |
| Recovery action | Harvest in the next window (`harvest_field`), `terminate_crop`, `manage_storage`; the autumn ledger stays; no double post. |
| Buyer / disposal gate | `settledLotPriceCents` reads persisted lot condition; grade/moisture/DON survive the boundary. |
| Ledger / NAV settlement | `computeNav` uses `growingCropValueCents` for a live annual stand and inventory value; the boundary path posts nothing and drops nothing. |
| Exact source symbols | `engine/clock.ts#advancePhase`; `engine/phenology.ts#advanceCropStandTick`, `#daysPastMaturityForStand`; `engine/field-history.ts#withFieldHistory`, `#UNHARVESTED_HISTORY_MARKERS`, `#unharvestedCarryoverFitnessFactor`; `engine/scheduler/carry-over.ts#writeCarryOverFieldMarker`, `#carryOverFieldMarkers`; `engine/crop-quality.ts#grainGradeAfterStorageDays`; `engine/run-config.ts#requiredHarvestHorizonDays`; `tools/harvest-gates.ts#harvestWindowBlock`. |
| Evidence class | source-verified + committed-artifact (`tests/unit/wheat-730d-replay.test.ts`, `docs/reference/consequence-wheat-730d-baseline.json`). |

## Day-365 assertions (source-verified)

- `advancePhase` rolls the clock at Night of day 365 with no crop mutation.
- `advanceCropStandTick` keeps `stage`, `gddAccrued`, `cumulativeQuality`,
  `vernalizationHours` and `qualityHistory` across the rollover; the next
  `yearIndex` is derived from the previous history row.
- No day-365 branch clears an annual `cropStand` (only perennial expiry exists).
- `vernalizationHours` is monotone (`advanceCropStandTick` rejects a negative
  delta) and is never reset.
- `grainGradeAfterStorageDays` compares absolute ordinals
  (`storedYearIndex * 365 + storedDay` vs clock), so stored lot condition
  survives the boundary.
- `assertCropStands` accepts a persisted year-0 stand in year 1 (plantingDay
  1..365, non-negative plantingYear).
- `writeCarryOverFieldMarker` is a no-op for `winter_wheat` because
  `UNHARVESTED_HISTORY_MARKERS` excludes it (F6).
- `computeNav` values the live stand through `growingCropValueCents` and
  inventory at value; nothing in the boundary path re-posts or drops a ledger
  entry.
- `tests/unit/wheat-730d-replay.test.ts` (committed, not re-executed) pins the
  730-day horizon, the year-0 `OUTSIDE_HARVEST_WINDOW` refusal with no lot, cash
  or ledger movement, and canonical snapshot identity across repeated hashes
  and a JSON reload.

## 730-day assertions

| Assertion | Result | Basis |
|---|---|---|
| `requiredHarvestHorizonDays('winter_wheat', 1) = 730` | pass | source-verified (`run-config.ts`) |
| Year-1 window opens absolute day 492 and closes 507 | pass | source arithmetic |
| A 365-day run refuses the year-1 window, minting no grain/straw | pass | source-verified + committed test |
| A year-0 stand still exists in year 1 and can be harvested once | pass | source-derived |
| Harvested lot carries grade/moisture/sprout and a paired straw lot | pass (source path) | `applyHarvestCompletion` → `harvestToInventory` / `postHarvestLedger` |
| A failed stand cannot be harvested and mints no lot | pass | `createHarvestWorkOrder` `CROP_FAILED`; `applyHarvestCompletion` guard |
| A **second** winter-wheat season planted in year 1 harvests in year 2 | **fail** | F1 (`harvestWindowBlock` pins the offset to year 1) |
| An unharvested wheat leaves a carry-over marker | **fail** | F6 (`UNHARVESTED_HISTORY_MARKERS` excludes wheat) |

## Phantom lot check

- `harvestToInventory` is the single lot-mint choke point and rejects a
  cover/unsellable crop; `createHarvestWorkOrder` rejects a failed stand
  (`CROP_FAILED`) and `applyHarvestCompletion` rejects a non-mature stand.
- The straw lot is minted only when `recoveredStrawKg > 0` from
  `crop.flags.includes('straw_yielding')`, once per harvest order, and is a
  separate `straw-bedding` product with no grain value.
- No phantom grain or straw lot path was found for a failed or un-vernalized
  stand.

_Evidence identity: seed 1 (seeds 2/3 repeats), standard ruleset, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon / 730-day cross-year; evidence class
source-verified + committed-artifact._
