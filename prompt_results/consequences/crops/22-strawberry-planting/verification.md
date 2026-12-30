# Verification

Static source verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No runtime probe was run. Every result below is **source-verified**.

## 1. Runtime status

- Fixed-seed public-dispatcher probe: **not authorized, not executed**.
- Tests, lint, typecheck, `lat check`, full checks and providers: **not executed**.
- Therefore no claim in this report says a dispatched run succeeded; state changes, ledger postings and NAV deltas are derived by hand from the current code paths.

## 2. Profile and identity checks

| Check | Result | Anchor |
|---|---|---|
| `strawberry` exists in `PERENNIAL_PROFILES` with the published facts | Verified (400 chill, 340–60 dormant, 90–150 thin, bearing 1, biennial 0.05, target 75, 600,000 / 12,000 / 18,000 / 14,000 / 110) | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` |
| `strawberry` is absent from `CROP_IDS` | Verified; `CROP_IDS` is the 17-entry annual list (corn … sunflower_flowers) | `src/farmbench/catalog/schemas.ts#CROP_IDS` |
| `isPerennialCropId('strawberry')` is true | Verified (object-own membership over `PERENNIAL_PROFILES`) | `#isPerennialCropId` |
| Structure id | `PERENNIAL-${fieldId}` | `#blockStructureId` |
| Lot id | `FRUIT-${fieldId}-${clock.yearIndex}` | `#harvestBlock` |
| Haircut source | `findSource(SOURCE_REGISTER, 'perennial-fast-bearing-yield-price').tolerancePct === 50` | `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER`; `#fastBearingProvisionalHaircutPct` |
| `get_perennial_profiles` discloses provisional + sale outlet | Yes: strawberry returns `provisional: FAST_BEARING_PERENNIAL_PROVISIONAL`, `inHorizonSaleOutlet: 'sell_perennial_fruit'`; other profiles return `null` | `src/farmbench/tools/registry/perennial-blocks.ts` |
| `get_perennial_profiles` returns per-profile care windows, costs, yield, price, training factors | Yes | same |

## 3. Anchor and caller trace

| Symbol | Declared | Caller(s) traced |
|---|---|---|
| `PERENNIAL_PROFILES` | `engine/perennial-blocks.ts:112` | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `perennialBlockFactor`, `perennialBlockView`, `perennialBlockAlerts`, `get_perennial_profiles`, `get_perennial_status`, `perennialPaybackAlerts` |
| `FAST_BEARING_PERENNIAL_PROVISIONAL` | `:205` | `fastBearingProvisionalHaircutPct`, `harvestBlock`, `sellPerennialFruitLot`, `perennialBlockView`, `get_perennial_profiles` |
| `fastBearingProvisionalHaircutPct` | `:216` | `harvestBlock`, `sellPerennialFruitLot`, `perennialBlockView` |
| `establishBlock` | `:397` | `establish_perennial_block` handler |
| `pruneBlock` | `:511` | `prune_perennial_block` handler |
| `thinFruit` | `:565` | `thin_perennial_fruit` handler |
| `applyBlockWork` | `:611` | `pruneBlock`, `thinFruit` |
| `recordBlockYield` | `:647` | `harvestBlock` (advisory=false), `record_block_yield` handler (advisory=true) |
| `blockWinterInjuryPctForCold` | `:732` | `winterInjuryStampedField` |
| `winterInjuryStampedField` | `:759` | `agronomy.ts:1402` (per tick; Night only stamps) |
| `recordBlockWinterInjury` | `:695` | `winterInjuryStampedField` |
| `recordBlockDiseasePressure` | `:789` | **no production caller** |
| `orchardReplantSuccessorPressure` | `:818` | `establishBlock` |
| `recordBlockSkippedYear` | `:853` | **no production caller** |
| `backfillSkippedYears` | `:931` | `harvestBlock` |
| `harvestBlock` | `:961` | `harvest_perennial_block` handler |
| `sellPerennialFruitLot` | `:1124` | `sell_perennial_fruit` handler |
| `disposePerennialFruitLot` | `:1256` | refused-lot branches in `community.ts`, `market-channels.ts`, `value-added-processing.ts` |
| `removeBlock` | `:1324` | `remove_perennial_block` handler |
| `perennialBlockFactor` | `:1465` | `harvestBlock`; `agronomy.ts:1880` (cropStand path); `perennialQualityFactorForField`; `observe-alerts.ts` view |
| `perennialBlockView` | `:1523` | `observe-alerts.ts:4372`; `observability.ts:611` (`get_field_status`) |
| `perennialBlockAlerts` | `:1872` | `observe-views.ts:7612` alert fan-in; `get_perennial_status` (count only) |
| `frostHarvestGateForField` | `water-operations.ts:872` | `harvest_perennial_block` handler |
| `FROST_CROP_HARDINESS_C` | `weather.ts:56` (re-exported `water-rights.ts:1262`) | `frostHardinessForCrop`, `frostHardinessForRunDay`, `blockWinterInjuryPctForCold` |
| `FROST_HARDINESS_PROVISIONAL_CROP_IDS` | `water-rights.ts:1280` | `frostHardinessIsProvisional`, `blockWinterInjuryPctForCold` |
| `ROTATION_PATHOGEN_HOST_GROUPS` | `crop-quality.ts:1743` (`strawberry: 'orchard_replant'`) | `rotationPathogenPressure`, `orchardReplantSuccessorPressure` |
| `perennialBlockHealthFactor` | `crop-quality.ts:2775` | `perennialBlockFactor` |
| `lienSaleGuard` | `lender.ts` | `sellPerennialFruitLot`, `removeBlock` |
| `consumeInventoryQuantity` | `storage-logistics.ts` | `sellPerennialFruitLot`, `disposePerennialFruitLot` |
| `postLedgerEntry` | `ledger.ts` | `establishBlock`, `applyBlockWork`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock` |
| `PERENNIAL_OWNER_HOURS` | `tools/registry/perennial-blocks.ts:26` | `perennialCapacityGate`, `chargePerennialHours`, `ownerHourGateDisclosure` |
| `perennialCapacityGate` | registry `:37` | all five mutating handlers (establish/prune/thin/harvest/remove) |
| `OWNER_OPERATOR_BANDS.maxHoursPerDay` | `engine/labor.ts:541` | value 12 from `catalog/data/labour/labour.json:25` |

## 4. Zero-caller exports (gaps, not implemented consequences)

| Export | Occurrences in `src/` | Consequence |
|---|---|---|
| `recordBlockDiseasePressure` | definition only | No in-season disease writer; `diseasePressurePct` is only ever set by `establishBlock`'s successor branch (which itself needs an already-diseased predecessor). |
| `recordBlockSkippedYear` | definition only | Skipped harvest year is not stamped at rollover; only `harvestBlock`'s internal `backfillSkippedYears` adds `skipped` rows on a later harvest. |
| `FROST_INJURY_PCT_PER_DEGREE_C` | exported constant | Live through `blockWinterInjuryPctForCold`. |

## 5. Arithmetic checks

`perennialBlockFactor` (age 1 strawberry, `bearingAgeYears = 1`):
- baseline age term = `0.25 + 1/(1*1.5) = 0.91666…`
- missed prune = `× 0.85`
- overload `load > 75` = `× (1 - min(0.25, (load - 75) * 0.005))`
- frost injury = `× (1 - min(0.5, frostInjuryPct / 100))`
- disease = `× perennialBlockHealthFactor(1 - diseasePressurePct/100)` = `× (0.85 + 0.15 * health)`
- biennial = `× (1 - 0.05)` when `history.length >= 2` and `last > mean` over non-advisory, non-skipped entries
- noise = `× (0.97 + uniform(...) * 0.03)`
- final = `round(clamp(0.6, 1.2, factor) * 1000) / 1000`

Harvest settlement: `quantityLb = max(1, round(acres × 14000 × qualityFactor × trainingYieldFactor))`; grade = `US No. 1` ≥ 0.85, `US No. 2` ≥ 0.70, else `sample`; gradeFactor 1 / 0.85 / 0.65; `unhaircut = round(quantityLb × 110 × gradeFactor)`; `valueCents = max(1, round(unhaircut × (1 - 50/100)))`.

These are exact current-code formulas, **not** observed outputs.

## 6. Replay / year-boundary source assertions

| Boundary | Source assertion | Evidence |
|---|---|---|
| Care stamps | `lastPruneSeasonStartYear`, `lastPruneYearIndex`, `lastThinYearIndex` persist; prune guard uses season identity across a wrap window, so a day-355 prune blocks a day-10 prune of the same season | `#careSeasonStartYear`, `#lastPruneSeasonStartYear`, `#pruneBlock`, `#thinFruit` |
| Yield history | `boundedYieldHistory` trims to `MAX_BLOCK_YIELD_HISTORY = 4`; skipped markers are evicted before real records | `#boundedYieldHistory`, `#MAX_BLOCK_YIELD_HISTORY` |
| Harvest guard | `FieldState.lastPerennialHarvestYearIndex` is field-level and survives block removal/re-establishment within the same year; resets only because `yearIndex` changes | `#establishBlock`, `#harvestBlock` |
| Structure wear | `structuresWearNight` runs every 30th day and writes `condition`; `applyStructureConditionWrite` recomputes `resaleValueCents` from `fullResaleValueCents` | `finance/structure-wear-night.ts#structuresWearNight`, `machinery.ts#applyStructureConditionWrite` |
| Provisional tags | Lot carries `provisional`, `provisionalConstantId`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents`; sale re-discloses them; no caller arg changes them | `#harvestBlock`, `#sellPerennialFruitLot` |
| Skipped year | `recordBlockSkippedYear` would persist, but has no caller; the only writer is `harvestBlock`→`backfillSkippedYears` at a later harvest | `#recordBlockSkippedYear`, `#backfillSkippedYears` |

## 7. Bug checks derived from source

1. **Pre-window "late" thinning alert.** `daysPastWindow(day, 90, 150)` for `day = 1..89` returns `365 - 150 + day` (e.g. 216 on day 1), and `perennialBlockAlerts` emits severity `medium` when `late > 30`. So a strawberry block is reported as “216 day(s) late” for thinning before its window has opened.
2. **Refused-grade NAV.** `harvestBlock` assigns grade `sample` when `qualityFactor < 0.70`. `sellPerennialFruitLot` refuses it (`QUALITY_REFUSED`), but `refusedLotNavHaircutCents`/`lotGradeHoldQuarantineBlock` use `UNSOUND_LOT_GRADES`, which does not contain `sample`, and no `refusalReason` is stamped at harvest. The lot therefore counts at full `valueCents` in NAV until disposed.
3. **Skipped thinning is neutral.** `establishBlock` initialises `cropLoadPct` to `profile.targetCropLoadPct` (75) and nothing else mutates it except `thinFruit`. So skipping the thinning window leaves the block at target load with no penalty; overload is only reachable by an explicit overload thin call.
4. **Thin alert persists after window.** A block established after day 150 starts with `lastThinYearIndex === undefined`, so the thin alert stays for the rest of the year and the enabling tool always rejects as outside the window until day 90 next year. Same for a block never thinned in a short run.

## 8. Non-re-probed statement

> Runtime behaviour was **not** re-probed. This audit is `source-verified` only. No fixed-seed dispatcher call, hash, seeded run, replay comparison or terminal-state observation was produced. All numeric illustrations are hand computations from current code.
