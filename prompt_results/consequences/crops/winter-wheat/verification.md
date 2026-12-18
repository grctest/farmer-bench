# Verification — winter wheat

## Evidence identity

- Seed `1`, ruleset `standard` (only live ruleset `realism_v1`; `standard` is the difficulty label), observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`.
- Horizon: `730` days for every harvest/year-boundary claim; `365` days for autumn establishment and the default-horizon finding.
- Realism variant `realism_v1` for winter-survival seams.
- **Runtime not re-probed.** No tests, lint, typecheck, `lat check`, full check chain, probe or live provider was run. No probe was authorized.

Evidence classes: **source-verified** (current `src/farmbench` read), **committed-artifact** (catalog JSON, committed baseline/test expectation), **runtime-probed** (none), **historical** (prior `prompt_results/`, re-checked and never trusted).

## Source-derived checks

1. **Catalog identity** (committed-artifact): `src/farmbench/catalog/data/crops/winter_wheat.json` — GDD base 0 / upper 25 / target 1650 `season`, `vernalization_included: true`; plant Aug 25–Oct 5, optimum Sep 1–20; harvest Jul 5–20 `year_offset: 1`; 80 bu/ac; 600¢/bu; 1.35M seeds/ac; 0.85 typical final stand; N reference 90 lb/ac; flags `stubble_crop, storage_sensitive, straw_yielding`; water peak heading. `grain-handling.json` winter_wheat profile: typical harvest 18–23%, safe storage max 13.5%, elevator drying gate 13.5%, severe moisture 16%, 60 lb/bu, short-term holding 48–96 h.
2. **Calendar arithmetic** (source-verified): `core/calendar.ts` is March-based. Planting Aug 25–Oct 5 = run days 178–219; harvest Jul 5–20 = run days 127–142, which the harvest guard compares as one-based absolute days 492–507 (`absoluteDay = yearIndex*365 + day` against `365 + window.startDay`). `absoluteRunDay(year, day) = year*365 + day - 1` is the separate zero-based coordinate. The prompt's 551–566 is the January-based equivalent, not the engine coordinate.
3. **Vernalization** (source-verified): `VERNALIZATION_REQUIRED_CHILLING_HOURS = 600` (`phenology.ts:201`); `vernalizationProgress` (`1062-1076`); `vernalizationSatisfied` (`1085-1092`); stage hold `stageForStandGdd` (`650-675`); chill credit `nightChillHoursForSoilTemp` (`chill-photoperiod.ts:19-22`) is 24 h below 7 C soil and 3.6 h otherwise, so 600 h needs 25 cold nights (or 167 warm ones); credited only at Night (`agronomy.ts:2001-2010`; `crop-zones.ts:856-870`); irreversible (`phenology.ts:748-768`).
4. **Effortless GDD gate** (source-verified): `effectiveGddForDay` multiplies thermal GDD by `vernalizationProgress` and `photoperiodFactor` (`phenology.ts:1140-1210`); photoperiod sensitivity 0.5, critical day 12 h (`chill-photoperiod.ts:13-17`).
5. **Cross-year horizon** (source-verified): `HARVEST_HORIZON_REQUIREMENTS = { winter_wheat: 730 }` (`run-config.ts:96-98`); `requiredHarvestHorizonDays` (`101-109`); `harvestHorizonDaysForCrop` (`registry-work-order-harvest.ts:195-200`); whole-field window guard (`322-365`); disclosure (`registry-work-order-planting.ts:1727-1763`, `2254-2277`; `observability.ts:1075-1090`); default season `365` (`season/manager.ts:9`); configurable horizon up to 3650 (`season/cli.ts:726-727`; `runner/results.ts:181,206`).
6. **Year-boundary persistence** (source-verified): `advancePhase` rolls day 365 to year+1 day 1 (`clock.ts:99-131`); no `cropStand` clearing writer exists (search of `engine/`); the only day-365 stand code is perennial life expiry (`crop-completion.ts:1871-1879`) and flower cut renewal (`1883-1895`), neither the annual wheat path; `assertStateInvariants` runs on snapshot reads (`persistence-formats.md:29-39`).
7. **Harvest settlement** (source-verified): `applyHarvestCompletion` (`crop-completion-harvest.ts:589+`); grain lot `harvestToInventory` (`harvest.ts:808+`); straw mint (`crop-completion-harvest.ts:574-585, 1626-1634, 1661-1666`); summary idempotency key (`1704-1732`); maps to `harvestSummaries` and `assertHarvestSummaryState`.
8. **Fusarium** (source-verified): head window from `stand.predictedFloweringDay` (`crop-completion-harvest.ts:1121-1132`); `predictedFloweringDayFor` is planting day + ~83 days (`phenology.ts:22-71`); `fungicideSprayedAtHead` ±7 days (`crop-completion.ts:1288-1321`); stage tag forced to the stand's actual stage (`registry-work-orders.ts:2003-2020`); `CROP_SPRAY_WINDOWS` lacks winter wheat (`pests.ts:1337-1392`); unsprayed loss `0.88`/US No. 3 at ≥0.25 and `0.55–0.7`/sample at ≥0.5 (`crop-quality.ts:2006-2031`); `donRiskPct` only for barley in the whole-field path (`crop-completion-harvest.ts:1158-1164`) but for wheat in the zoned path (`crop-zone-commit.ts:473-499`).
9. **Sprout** (source-verified): `SPROUT_DAMAGE_MOISTURE_THRESHOLD_PCT = 23`, `SPROUT_NO3_GRADE_PCT = 3`, `SPROUT_SAMPLE_GRADE_PCT = 8` (`harvest.ts:613-617`); `sproutDamagePctForHarvest` (`626-641`); grades applied in the harvest lot (`crop-completion-harvest.ts:1341-1347`).
10. **Storage** (source-verified): wet-clock `advanceWetHoldingClocks` (`storage-logistics.ts:796-846`) called every phase (`market-system.ts:526-528`); Night shrink/grade/heating (`market-system.ts:549-755`); `mycotoxinRiskIndex` (`drying.ts:1330-1374`); `effectiveGradeForLot` (`1382-1473`); co-storage contagion (`1464-1552`); grade aging (`crop-quality.ts:2838-2864`); storage pests and bait (`storage-logistics.ts:414-560`); pest buyer gate only on haul (`crop-haul.ts:538`).
11. **Sale and refusal** (source-verified): `settledLotPriceCents` (`market-sale-paths.ts:476-704`); `cropQualityRefusal` has no wheat branch (`crop-quality.ts:2309-2405`); `assertLotSaleable` severe gate (`elevator.ts:446-504`); sample grade always at engine quote (`markets.ts:1037`); caller price/grade ignored (`markets-tool-sell-spot.ts:249-259`); donation gate is the shared safety gate and NAV-neutral (`community-welfare.md` §Food-bank).
12. **Valuation and settlement** (source-verified): `growingCropValueCents` (`crop-valuation.ts:42-67`); `zoneCropValues` (`realism/zone-nav.ts:17-70`); NAV collects inventory + crops + obligations (`scoring.ts:700-840, 1462-1503`); `FORCED_LIQUIDATION_HAIRCUTS` (`1054-1080`); `scoreFarmRun` returns both bases.
13. **Straw** (source-verified): `RESIDUE_FACTOR_BY_CROP.winter_wheat = 0.9` and `BUSHEL_LB.winter_wheat = 60` (`crop-completion.ts:180-212`); `STRAW_HARVEST_RECOVERY_FRACTION = 0.85` (`149`); `STRAW_BEDDING_CENTS_PER_KG = 12` (`crop-operations.ts:124`); `MIN_BALE_RESIDUE_KG_HA = 300` (`132`); `bale_straw` (`2316-2345`); bedding consumption (`livestock.ts:487-518`); `sell_bulk_lot` (`manure.ts:47-174, 924-935`); dead `strawIncomeOnceKey` (`market-sale-paths.ts:249-257`).
14. **Replant** (source-verified): `replantZone` (`crop-zones.ts:1043-1082`), `canReplantZone` (`961-979`), `DEFAULT_FROST_DAY = 290`, `DEFAULT_GDD_PER_DAY = 12`, `ZONE_GDD_TARGETS.winter_wheat = 1650` (`136-191`); call site and rethrow (`crop-zone-commit.ts:868-873, 996-1002`); no catch in the scheduler completion loop (`scheduler/index.ts:2657-2669`).
15. **Unharvested carry-over** (source-verified): marker table (`field-history.ts:689-693`); `unharvestedHistoryMarkers` (`720-730`); `unharvestedCarryoverFitnessFactor` (`745-777`); `withPlantingHistoryQuality` (`663-679`) has no caller; consumers `carry-over.ts:30-62`, `observe-alerts.ts:1176-1191`.
16. **Contract fallback** (source-verified): `winter_wheat` in `CONTRACT_DISCOUNTED_CROPS` (`timing-curves.ts:1042-1064`); `CONTRACT_FALLBACK_FACTOR = 0.8` (`1111`); `contractSettlementMode` (`1102-1108`).
17. **Seed and variety** (source-verified): `seed-populations.ts` 14,000 seeds/lb and a 800k–2.2M seeds/ac band; `varieties.ts` winter-wheat early variety.

## Committed artifacts consulted

- `docs/reference/consequence-wheat-730d-baseline.json` — 730-day winter-wheat boundary contract (explicitly “not a full 730-day engine trace”); records the 730 horizon, the `OUTSIDE_HARVEST_WINDOW` guard, the Day-365 slice list and the once-only settlement intent.
- `tests/unit/wheat-730d-replay.test.ts` — horizon constants, the year-0 refusal expectation, and a serialization round-trip. **Not executed.** Its first case builds a zoned opening field, so current routing goes to the zoned branch that never emits `OUTSIDE_HARVEST_WINDOW`; the expectation is inconsistent with source (finding F5).
- `tests/unit/engine/enh-weather-calibration.test.ts:631` — pins “no in-year maturity on seed 1” for winter wheat. **Not executed.**
- `CHANGELOG.md` line 95 and `lat.md/finance.md` §Idempotent settlement cite the same 730-day wheat artifact and replay as the long-horizon baseline.

## Authorized probe evidence

None. No probe was authorized; no dispatcher call, state hash or seed was recorded. Nothing in this folder is labelled `runtime-probed`.

## Replay, Year-365 and 730-day assertions

These are the assertions the source supports; they were **not executed**.

- **Year-365 boundary:** snapshot at year 0 day 365 Night and after the roll to year 1 day 1 Morning. Diff stand stage, `vernalizationHours`, `shatterPct`, work orders, inventory (ids, quantities, grades, moisture), ledger posting count/hash and `finance.cashCents`. Expected: no wheat-attributable diff; only the clock and ordinary Night finance change. Basis: no wheat rollover writer; committed baseline contract.
- **Warm-autumn control:** if `vernalizationHours < 600` at the end of year 1 spring, `stage` remains `vegetative` and `isZoneMature` returns false; no harvest is bookable. If a second winter satisfies the requirement, the stand may mature in year 2.
- **730-day harvest:** book `harvest_field` on absolute day 492–507 of year 1 (whole-field) or any day at/after zone maturity (zoned). Expected: one grain lot, at most one straw lot, one harvest summary row `fieldId:cropId:yearIndex`, one ledger effect set. A repeat completion must fail (stand gone), not mint a second lot.
- **Grain-only vs grain+straw:** diff inventory after harvest. Expected: straw lot value is additive inventory NAV, and `bale_straw` cannot recover the already-removed straw mass. Harvest summary revenue remains grain-only.
- **No phantom byproduct:** fail a stand (winterkill), attempt harvest → `CROP_FAILED`, no lot; terminate → no lot. Expected: no straw or grain minted.

## Explicit non-re-probed statements

- No dispatcher success is asserted. Reachability is argued from source, not observed.
- No 730-day winter-wheat run was executed; the committed baseline is a contract, not an engine trace.
- Exact maturity day, realized yield, market price and NAV in year 1 are not verified.
- Seeds 2 and 3 and the `realism_v1` winter-survival matrix were not run.
- The zoned/whole-field findings are source-derived; their relative lot values were not measured.
