# Verification — `sunflower_flowers` consequence audit

Re-derived on 2026-12-29 from current source. This audit did **not** run tests, lint, typecheck,
`lat check`, full checks, live providers, or any runtime probe. All statements are source reads.

## Non-re-probed statement

- No fixed-seed public-dispatcher probe was authorized or executed. No runtime tick, batch, or
  provider call was made.
- All "runtime" wording in the reports means a source-derived path assertion, not an observed run.
- Economic figures are arithmetic projections from published constants; they are not measured NAV.

## Evidence contract checked

- Read `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/tools.md`,
  `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` relation material and root `README.md` /
  `CHANGELOG.md` for the current implementation map.
- No status was taken from `plans/`, `deferred/` or old prompt text.
- Prior `prompt_results/` reports were read only as historical leads (see
  `findings-and-fixes.md#resolved-since-prior-audit`).

## Source anchor verification

| Requirement | Verified anchor | Evidence |
|---|---|---|
| Crop identity in closed sets | `src/farmbench/catalog/schemas.ts#CROP_IDS` (line 61) and `#FLOWER_CROP_IDS` (line 69, exactly `cut_flowers`,`sunflower_flowers`) | `source-verified` |
| Catalog row shape, windows, GDD, planting days, seed rate, ceiling, N, price, pollination | `src/farmbench/catalog/data/crops/sunflower_flowers.json` | `committed-artifact` |
| Bunch unit, grades, stems/bunch (8), net weight (1.2 lb), cut window + readiness gates | `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT`, `#FLOWER_GRADES`, `#FLOWER_STEMS_PER_BUNCH`, `#FLOWER_NET_WEIGHT_LB_PER_BUNCH`, `#flowerCutWindowAllows` (138), `#flowerHarvestReady` (155), `#createFlowerCuttingState` (187) | `source-verified` |
| Per-cut GDD + stage + predicted flowering | `src/farmbench/engine/phenology.ts#gddForDay` (512), `#stageForStandGdd` (654), `#predictedFloweringDayFor` (22) | `source-verified` |
| Yearly cut-cycle normalizer + readiness | `src/farmbench/engine/phenology.ts#flowerCutCycleForYear` (385), `#flowerStandHarvestReady` (406) | `source-verified` |
| Cut completion, cooler gate queue, cut labour gate, per-cut reset, field history | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (1385), `#harvestDelayDays` (557), `#findMaturityOrdinal` (695), `#applyCropWorkOrderCompletion` (1743) | `source-verified` |
| Zoned parity (cut readiness, cut counter reset, cooler gate, lot grade) | `src/farmbench/engine/crop-zones.ts#isZoneHarvestReady` (955-969), `#harvestZone` flower reset (~1563), `src/farmbench/engine/crop-zone-commit.ts` flower harvest branch (1360-1600) | `source-verified` |
| Harvest grade ladder and vase-life decay | `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (55), `#evaluateFlowerQuality` (84), `#flowerDecayParameters` (150), `#advanceFlowerQuality` (276), `#persistedFlowerSaleGrade` (340), `#NO_COOLER_TEMPERATURE_C` 24 / `#NO_COOLER_RH_PCT` 55 (144-145) | `source-verified` |
| Sclerotinia host group, rotation pressure, timing grade | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (1743, `sunflower_flowers:'sclerotinia'`), `#rotationPathogenPressure` (1820), `#sclerotiniaTimingGrade` (2276); `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure` (683) | `source-verified` |
| In-season Sclerotinia settlement guard | `src/farmbench/engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement` (297) — guard returns neutral unless `dry_bean`/`sunflower` (F-04) | `source-verified` |
| Rotation interval map | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (1778) — no `sunflower_flowers` row (F-05) | `source-verified` |
| Harvest overlay (flower branch) includes flowering heat? | `crop-quality.ts#harvestQualityOverlay` (892, flower branch ~969) — no `floweringHotDays` passed (F-01) | `source-verified` |
| Pollination factor range and grade linkage | `src/farmbench/engine/pollination-crops.ts#CROP_POLLINATION` (25: `sunflower_flowers: [0.5, fs25_boosted]`), `bees.ts#pollinationFactor` (747), `phenology.ts` (1006) — yield only, no grade input (F-03) | `source-verified` |
| Water stress Ky, N stress | `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (199: `sunflower_flowers:{overall:1.0,flowering:1.25}`), `#nitrogenStressFactor`; `crop-nutrients.ts#settleCropNutrientsAtHarvest` (328) | `source-verified` |
| Planting-date factor and flowering heat factor callers | `timing-curves.ts#plantingDateYieldFactor` (175), `#floweringHeatYieldFactor` (678), `#FLOWERING_HEAT_RULES` (585; `sunflower_flowers` threshold 32, kill 38), `crop-kill-gates.ts:166`, `crop-zones.ts:517`, `crop-completion.ts:856` | `source-verified` |
| Final-planting deadline | `timing-curves.ts#FINAL_PLANTING_DAYS` (982) — no `sunflower_flowers` row; `work-order-planning.ts` deadline skips null final day | `source-verified` |
| Frost hardiness + provisional list | `weather.ts#FROST_CROP_HARDINESS_C` (56: `sunflower_flowers: 2`); `water-rights.ts#FROST_HARDINESS_PROVISIONAL_CROP_IDS` (1280); only `perennial-blocks.ts:738` reads the provisional flag | `source-verified` |
| Cooler build/spec, gates, failures, operating cost | `infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` (399), `#COOLER_FULL_CODE`/`#COOLING_REQUIRED_CODE` (412-413), `#flowerCoolingGate` (464), `#flowerLotCoolingGate` (517), `#flowerCoolerCapacityGate` (564), `#flowerLotHoldingFailed` (612), `#postFlowerCoolerOperatingCost` (835), `#flowerCoolerSpoilageFactor` (1374) | `source-verified` |
| Cold holding tool | `storage.ts#holdFlowers` (1871); `MANAGE_STORAGE_ACTIONS` contains `hold_flowers`; dispatch at `storageToolEntries` (~2642) | `source-verified` |
| Sales, grades, demand cap, disposal | `market-sale-paths.ts#settledLotPriceCents` (645), `#GRADE_DISCOUNTS` (408) / `grade-discounts.ts#GRADE_DISCOUNTS` (15: 0/0.08/0.22/0.65), `#bushelOnlyLotBlock` (328); `flower-enterprise.ts#floristDemandCapBunches` (438), `#flowerDemandHeadroom` (455), `#settleFloristDemand` (478), `#disposeFlowerLot` (695), `#flowerDemandRolloverSnapshot` (780), `#flowerEnterpriseBudget` (808), `#flowerEnterpriseObservation` (944) | `source-verified` |
| Direct channels / anti-laundering | `market-channels.ts#sell_direct` (499); `markets.json` `florist_direct` (2,400/day, bunches, a/b/c) and `flower_cull` (−60 %, cull only); `community.ts` donation cull disposal; `value-added-processing.ts` flower batch clock | `committed-artifact` / `source-verified` |
| Observations / alerts | `observe-alerts.ts#flowerCoolerAlerts` (3011), flowering heat (1607), frost/hail (1598), infection (1666), head-rot (1669, excludes flowers), `flowerCutting` view (`observe-views.ts` 5147) | `source-verified` |
| Night notices | `flower-enterprise.ts#advanceFlowerEnterpriseNight` (1001), `FLOWER_EXPIRY_WARNING_DAYS` (993), `recordNightNotice` upsert; `labor-system.ts:566` caller | `source-verified` |

## Replay / year-boundary assertions (source-derived)

1. `settleFloristDemand` keys settlements on `${yearIndex}:${cropId}:${day}`; a repeat same
   crop-year-day returns `ALREADY_SETTLED` with no state change.
2. `postFlowerCutLabour` keys on `${cropId}:${yearIndex}:${cut}` plus optional `field[:zone]`;
   `flowerCutLabourPosting` lookup prevents a duplicate labour booking.
3. `postFlowerCoolerOperatingCost` uses `flower-cooler-operating:${structureId}:${yearIndex}:${day}`
   and skips when the `onceKey` exists; `market-system.ts:572` calls it once nightly.
4. `flowerDemandHeadroom` filters settlements by `yearIndex`, so an old-year settlement cannot
   consume the new year's headroom.
5. `advanceFieldCrop` at `day === 365 && phase === 'night'` normalises `flowerCutting` for the
   next crop year (`crop-completion.ts:1889`) and `writeCarryOverFieldMarker` writes a zero-yield
   carryover row (`crop-completion.ts:1937`). **F-07**: the annual stand itself is not removed.
6. `advanceStoredCropQuality` skips decay when `currentOrdinal <= storedOrdinal` and when
   `lastFlowerDecayOrdinal >= currentOrdinal`; it never upgrades grade (monotone bounds).
7. `persistedFlowerSaleGrade` takes the worst of the stamped grade and the decayed snapshot, so a
   stale label cannot outlive decay.
8. `flowerDemandRolloverSnapshot` rebuilds per-crop counters/settlement keys from persisted rows only
   (no hidden store).

## Guard paths (fail-safe checks)

- `flowerHarvestReady` rejects non-flowering, exhausted and out-of-window stands.
- `flowerHarvestReady` at completion re-check throws a `TypeError` only for an impossible completion
  state; normal refusal is handled at booking (`CROP_NOT_MATURE`) or queue (`COOLING_REQUIRED`).
- `bushelOnlyLotBlock` returns `FLOWER_BUNCH_ONLY` for a bunch lot on any bushel/test-weight/crush/
  oilseed path rather than converting.
- `hold_flowers` rejects non-ornamental/non-bunch lots (`NON_ORNAMENTAL_LOT`) and ignores caller
  grade/temperature/price args.

## Non-reprobe caveats recorded in the report

- Economic result is "Not verifiable" (no probe).
- `greenhouse-climate.ts` has no live field caller for `sunflower_flowers`.
- `FINAL_PLANTING_DAYS` missing the flower row means `finalPlantingCoverage` returns
  `no_deadline_priced` and `plantingWindowDeadlines` skips the crop.
- The annual stand survives the crop-year boundary (F-07), the primary 730-day caveat.
