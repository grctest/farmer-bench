# Verification — ornamental sunflower (`sunflower_flowers`)

## Evidence identity

Seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary
claims), `realism_v1` where zone/weather/pollination seams matter. No runtime probe is
authorized: **no tests, lint, typecheck, `lat check`, full check, dispatcher probe or provider
was run**. There is no runtime-probed evidence in this audit.

## Source-derived checks (source-verified / committed-artifact)

1. **Catalog identity and units** [committed-artifact + source-verified].
   `src/farmbench/catalog/data/crops/sunflower_flowers.json`: `category: flowers`,
   `stand_life_years: 1`, 3 cut windows (Jul/Aug/Sep 5–25), `expected_cuts_per_year: 3`,
   `maturity_stage: flowering`, 720 °C·d per cut at base 6.7 / upper 38, plant May 1 – Jun 15
   (optimal May 10–30), 18,000 seeds/ac, 0.86 final stand, 5,400 bunch/ac, 95 lb N/ac,
   900¢/bunch, `water_sensitivity_peak: flowering`, `pollination_effect: fs25_boosted`,
   flags `row_crop, pollination_dependent, ornamental`.
   `src/farmbench/catalog/schemas.ts#CROP_IDS` contains the id and `#FLOWER_CROP_IDS` is exactly
   `['cut_flowers','sunflower_flowers']`. `src/farmbench/catalog/crops.ts#assertFlowerCropContract`
   enforces annual life, per-cut GDD, a cutting plan, one window per expected cut and
   `bunch/ac` + `bunch` units. `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`
   accepts 18,000 against the 12,000–35,000 band. `src/farmbench/engine/varieties.ts#varietiesForCrop`
   publishes no flower variety rows.
2. **Identity separation from oilseed `sunflower`** [source-verified].
   `flower-contract.ts#isFlowerCropId` is the closed two-id set; the oilseed row has
   `base_price.unit: lb` and 2,200 lb/ac. Distinct entries: `yield.ts#WATER_STRESS_KY`
   (`sunflower` 0.85/1.15 vs `sunflower_flowers` 1.0/1.25), `timing-curves.ts#FLOWERING_HEAT_RULES`
   (36 °C vs 32 °C), `weather.ts#FROST_CROP_HARDINESS_C` (0 vs 2 °C),
   `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (both `sclerotinia` as a shared group, not an
   alias), `bees.ts#CROP_POLLINATION` (separate rows), `nutrient-demand.ts` (separate profiles).
   `market-sale-paths.ts#bushelOnlyLotBlock` refuses every bunch lot at bushel outlets, and
   `flower-enterprise.ts#flowerLotMassPathRefusal` returns `FLOWER_BUNCH_ONLY`.
3. **Cut gating** [source-verified]. `flower-contract.ts#flowerCutWindowAllows` converts catalog
   month/day to March-based run days; `#flowerHarvestReady` requires `stage === 'flowering'`,
   `cutsThisYear < expectedCutsPerYear` and an open window; `#createFlowerCuttingState` rejects a
   non-positive cut count or empty windows. `phenology.ts#flowerStandHarvestReady` is shared by
   whole-field booking, zoned fan-out and completion. `phenology.ts#stageForStandGdd` holds a
   flower stand at `flowering` from 50 % of the GDD target, so the effective first-cut threshold
   is 360 °C·d, not 720.
4. **Whole-field cut settlement** [source-verified].
   `crop-completion.ts#applyFlowerHarvestCompletion` re-checks readiness at completion (1402-1412),
   requires a bunch reference price (1413-1421), queues the order with `COOLING_REQUIRED` when no
   serviceable cooler exists (1459-1492), gates cut labour/PPE (1497-1541), stamps cooler setpoints
   (1542-1549), mints an integer bunch lot (1562-1612, `harvest.ts#harvestToInventory` rounds),
   resets or clears the stand and writes field history at the final cut (1614-1645), and upserts
   the harvest summary (1662-1683).
5. **Zoned cut settlement** [source-verified]. `crop-zones.ts#harvestZone` mints
   `L-{field}-{zone}-{crop}-Y{year}-cutN`, rejects an exhausted cycle and requires a flower grade
   and quality snapshot (1284-1308), and resets the zone cycle after a non-final cut
   (1451-1474). `crop-zone-commit.ts#applyZoneDECommit` posts per-zone cut labour
   (`settleZoneFlowerCutLabour`, 698 and 1257) but contains no flower cooling gate and no cooler
   setpoints.
6. **Quality and decay** [source-verified].
   `flower-quality.ts#flowerHarvestGrade` scores cumulative quality minus infection, hail, frost,
   water stress, 4 points per delayed day and the heat band at 88/72/50 thresholds.
   `#evaluateFlowerQuality` builds the immutable snapshot (stem base 65 cm, 2 blooms, 9 vase
   days for `sunflower_flowers`, clamps 20–140 cm and 20–100 % turgor).
   `#advanceFlowerQuality` is monotone with the 24 °C/55 % no-cooler default and the
   3.5 °C/92.5 % cooler case. `#persistedFlowerSaleGrade` floors to `cull`.
   `crop-quality.ts#advanceStoredCropQuality` applies it at Night, but forwards harvest-stamped
   setpoints even with no `storageStructureId` (F1).
7. **Flower cooler and cold chain** [source-verified].
   `infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` (2,400 bunches, 400,000¢, 24 owner hours,
   3.5 °C / 92.5 % RH, 500,000¢ resale), `#COOLER_FULL_CODE`, `#COOLING_REQUIRED_CODE`,
   `#flowerCoolingGate`, `#flowerCoolerCapacityGate`, `#flowerLotHoldingFailed`,
   `#flowerCoolerOperatingCostCents`, `#postFlowerCoolerOperatingCost` (Night via
   `market-system.ts:551`). `storage.ts#holdFlowers` is the only capacity consumer (F1).
8. **Sale paths and valuation** [source-verified].
   `market-sale-paths.ts#settledLotPriceCents` prices the engine quote with the canonical grade
   haircut and caps book value; `grade-discounts.ts#GRADE_DISCOUNTS` has florist_a 0, b 0.08,
   c 0.22, cull 0.65. `market-channels.ts#marketChannelsToolEntries` reads
   `persistedFlowerSaleGrade`, refuses a cull lot outside the cull channel, applies the cooler
   gate, ignores caller grade/price, and settles once through `sellSpotLot`.
   `markets.json` gives `florist_direct` (a/b/c, 2,400/day, +18 %) and `flower_cull`
   (cull only, 900/day, −60 %).
9. **Florist demand and settlement** [source-verified].
   `flower-enterprise.ts#FLORIST_DEMAND_MIN_BUNCHES/MAX` = 120/480, drawn from the `marketing`
   stream keyed `florist-demand:<cropId>`; `#floristDemandCapBunches`; `#flowerDemandHeadroom`;
   `#settleFloristDemand` once-keyed `${yearIndex}:${cropId}:${day}`, refusing cull/failed-holding
   lots (`QUALITY_REFUSED`, enabling `sell_direct`) and culling a partial lot's remainder without
   re-pricing it (F7). `#disposeFlowerLot` charges 25¢/bunch to `losses` once.
   `#advanceFlowerEnterpriseNight` (called at `labor-system.ts:534`) raises expiry/settlement
   notices keyed by lot id or settlement key.
10. **Rotation and disease** [source-verified]. `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`
    has `sunflower_flowers: 'sclerotinia'` (1666); `#rotationPathogenPressure` feeds the planting
    factor; `#sclerotiniaTimingGrade` is consumed only for `dry_bean`/`sunflower` (F6).
11. **Frost and heat** [source-verified]. `FROST_CROP_HARDINESS_C.sunflower_flowers = 2`
    (`weather.ts:77`), listed provisional (`water-rights.ts:1280-1282`);
    `water-operations.ts#frostHarvestGateForField` → `weather.ts#frostHarvestGate` reads the same
    table. The provisional disclosure helper `water-rights.ts#isProvisionalFrostHardiness`
    (1269) has no caller, and the list's only live consumer is perennial-block winter injury
    (`perennial-blocks.ts:739`), so no annual flower readout discloses the provisional basis.
    `FLOWERING_HEAT_RULES.sunflower_flowers` (32 °C threshold, 38 °C kill) reaches the
    kill gate and daily quality, but not `flowerHarvestGrade` (F5).
12. **Water and nitrogen** [source-verified]. `WATER_STRESS_KY.sunflower_flowers`
    `{ overall: 1.0, flowering: 1.25 }` with `#waterStressStageFor` mapping flowering;
    `#etDeficitYieldFactor`. Nitrogen uses `#nitrogenStressFactor` with the 95 lb/ac reference
    profile (`nutrient-demand.ts` 286-292, beta uptake shape 118-122) and `#applyCropNutrientUptake`.
13. **Labour** [source-verified]. `labor.ts#FLOWER_CUT_HOURS_PER_ACRE.sunflower_flowers = 8`,
    `#flowerCutHoursValueFactor` = `clamp(24/(24+hours), 0.5, 1)`,
    `#postFlowerCutLabour` (worker, PPE `cut_gloves`, daily shift cap, posting key
    `crop:year:cut[:scope]`); `scheduler/capacity.ts#HAND_HARVEST_LABOUR.sunflower_flowers`
    = 3 crew / 8 h / 32,000¢; `application-constraints.ts#flowerHarvestHeaderAllowed` and
    `scheduler/machine-capability.ts` require a `flower_cutter` header scoped for the crop.
14. **Harvest summary and NAV** [source-verified]. `harvest-summary.ts#upsertHarvestSummary`
    keys `fieldId:cropId:yearIndex`, aggregates repeat cuts and reconciles
    `net = revenue − cost`; `assertStateInvariants` runs `#assertHarvestSummaryState`.
    `scoring.ts#rawNavSums` values inventory at `lot.valueCents` and structures at resale basis
    plus the infrastructure sub-bucket (F8); `#computeNav`/`computeDetailedNav` reconcile.

## Probe evidence

None. No probe was authorized, so no dispatcher call, seed, hash or transcript is recorded here.

## Replay and year-boundary assertions (source-derived; not executed)

- `crop-zones.ts#assertFlowerCutRolloverReplay` (module-local, 1137): day-365/730 replay must not
  reset cuts twice or drop the plan; a new year resets to 0 with the same windows and
  `expectedCutsPerYear`, and the cull settlement key stays present.
- `crop-completion.ts#advanceCropStandTick` (1880-1895): at day 365 Night the flower cycle is
  normalized to the next year. Annual stands are not cleared (F11).
- Duplicate cut completion: the zoned path relies on the commit bit and the cut-labour posting
  key; the whole-field path relies on the terminal order status and the `FL-${order.id}` lot id.
  A repeated worker cut from the same input state is pinned to one labour record by
  `tests/unit/engine/enh-flower-cut-settlement.test.ts` (committed-artifact).
- Duplicate settlement: a second `settle_florist_demand` on the same crop/year/day returns
  `ALREADY_SETTLED` with the state unchanged (`tests/flower-demand.test.ts`).
- Duplicate disposal: a missing lot returns `NO_SUCH_LOT` with no second charge.
- Warm hold monotonicity: `advanceFlowerQuality` only lowers grade/vase life; a cull never
  returns to a premium grade (source).

## Explicit non-re-probed statements

- No dispatcher success is asserted for any tool.
- No three-cut season or second season was executed; the cut-window reachability is not asserted.
- Seeds 2 and 3 and the 730-day run were not executed.
- Economic figures are catalog inputs, not realized outcomes.
- No test, lint, typecheck, `lat check`, full check or provider was run; committed tests are
  cited as artifacts only.
