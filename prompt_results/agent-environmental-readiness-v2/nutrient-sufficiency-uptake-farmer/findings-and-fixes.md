# Findings and fixes - nutrient sufficiency and uptake (re-audit)

Static re-audit after remediation. Evidence labels: **source-verified** (read in
current `src/`), **committed-artifact** (checked-in data/doc), **historical**
(previous audit), **runtime-probed** (none). **No runtime probe was run**: no
tests, no `bun run check`, no 365-day season (operator compute limit). Every
claim below is read from current source or docs.

## Remediation claims from the prompt notes - verified

- `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication` exists
  (fertilizer.ts:31-47), validates each factor to [0,1] and multiplies them.
  **source-verified**
- `src/farmbench/engine/soil.ts#nitrateLeachingKgHa` exists (soil.ts:494-517),
  is consumed by `updateSoilWithFlux` (soil.ts:610-616) and
  `get_nitrogen_balance` (observability.ts:2696-2710). **source-verified**
- **H-1 (uptake hidden) - Resolved.** The sufficiency profile with `phQuality`
  is published: `nutrientUptakeProfile` (nutrient-demand.ts:724-774) is returned
  by `get_nutrient_status` (observability.ts:2599-2646) and by the field
  decision card `nutrientAdvice` (observe-alerts.ts:3544-3630).
  **source-verified**
- **M-2 (pH live only) - Partially resolved.** `phQuality` is now in the
  published profile (nutrient-demand.ts:772), but pH is still consumed only by
  the unzoned scalar stand path (`phQualityFactor(cropNutrients.soil.ph)`,
  agronomy.ts:2017-2019). In the scored zoned mode nothing reads pH for yield
  (see C1). **source-verified**
- **M-3 (no physiology proof) - Resolved.** A paired lens exists:
  `nutrient-sufficiency-uptake-farmer` in `COUNTERFACTUAL_SPECS`
  (lifecycle-drivers-environmental.ts:825-831, soil N/P/K FERTILE vs DEPLETED
  priced through NAV). It is a soil-status proxy, not an uptake-curve probe, but
  it does pair sufficient-vs-deficient arms. **source-verified**

## Resolved since previous audit

- H-1 uptake hidden: profile + `phQuality` now published (see above).
- M-3 no physiology proof: paired `nutrient-sufficiency-uptake-farmer` lens
  registered (lifecycle-drivers-environmental.ts:825-831).

## Disposition of the previous findings file

| Old id | Status | Where |
|---|---|---|
| MH1 urea rain hard-coded to 0 | **Still present** | M6 below; crop-operations.ts:507-514 unchanged |
| M1 cell-path mineralization without debit | **Still present** | M7 below; live in spatial/kernels.ts:145-148 |
| L1 no "uptake paused" reason | **Still present** | L1 below |
| L2 sufficiency is a lagging ratio | **Still present** | M2 below (worse: wrong denominator too) |
| L3 two pH-adjacent penalties, no combined view | **Partially resolved** | L6 below; lime staleness now itemized in explain |

## Open findings

### Critical

#### C1. Nutrient sufficiency and pH never reach realized yield in the scored zoned mode

- **Evidence (source-verified):** every opening field ships with zones, a grid
  and distinct zone soils (scenario.ts:731-749) and the single mode has zones
  and grid on by default (run-config.ts:82-86). Whole-field planting therefore
  fans out per zone: `parseZoneScope` maps a whole-field verb to all zone ids
  (zone-fanout.ts:82-137), `planPlantFanout` emits one line per zone
  (registry-work-order-planting.ts:1946-1976), and the scheduler skips the
  legacy whole-field completion on zoned fields (scheduler/index.ts:2644-2677).
  The zone plant commit only writes `zones` and never sets `field.cropStand`
  (crop-zone-commit.ts:780-1004; `writeZones` 211-240). Zone stands are advanced
  by `advanceAllZones` with **no quality argument** (agronomy.ts:2123-2170), so
  `advanceZoneTick` fills `nutrientQuality: 1` and no pH term
  (crop-zones.ts:686-843, defaults at 800-820). `applyCropNutrientUptake` and
  `phQualityFactor` run only when `field.cropStand !== undefined`
  (agronomy.ts:1431-1442, 2017-2019). Zoned harvest settlement never applies
  `gridQualityFactorFor` (crop-zone-commit.ts:633-639); the grid `q_day`
  consumers are whole-field harvest (crop-completion-harvest.ts:655-674),
  whole-field flower harvest (crop-completion.ts:1429), the explain view
  (observe-views.ts:3003) and zone NAV marks (realism/zone-nav.ts:34-63).
- **Impact:** on the default scored path, fertilizer and lime change pools,
  costs and the in-season NAV mark but cannot change harvested yield. The
  persona's whole edge - keeping sufficiency in range - is settlement-inert, and
  `get_nutrient_status` returns no sufficiency profile at all because it reads
  `field.cropStand` only (observability.ts:2595-2609).
- **Fix:** give zone advance the same physiology as the field path - in
  `advanceZoneTick` (crop-zones.ts:686) compute per-zone quality by calling
  `applyCropNutrientUptake(zoneSoil, zone.cropStand, gdd)` and
  `phQualityFactor(zoneSoil.ph)` (or pass a `quality` object from agronomy's
  zone loop), and fold `gridQualityFactorFor(state, field.id, zoneId)` into
  `settleZonedHarvest` (crop-zone-commit.ts:307) so exactly one nutrient
  multiplier prices each lot. Keep the scalar and grid paths mutually exclusive
  per stand rather than applying both.

### High

#### H1. Three unreconciled nutrient books with different readers and writers

- **Evidence (source-verified):** the raster is seeded from `field.soil`, not
  zone soils (`allocSoilsForField`, grid-tick.ts:613-624). Zoned fertilize/lime
  write `field.zoneSoils` (crop-zone-commit.ts:1635-1650) and mirror the delta
  into the raster (queueZoneRasterDeltas, crop-zone-commit.ts:1565-1605).
  Per-cell uptake debits only the raster (grid-tick.ts:1103-1118). Every
  agent-facing readout shows `field.soil`: `get_field_status`
  (observability.ts:591-599), `get_nutrient_status` (2629-2634),
  `get_nitrogen_balance` (2672), and NAV prices `field.soil` only
  (`environmentalQualityBreakdown`, scoring.ts:569-627). `get_zone_detail`
  exposes no soil at all (see M3).
- **Impact:** the agent reads a pool its nutrient actions never touch. On a
  zoned field even an unscoped fertilize/lime order is routed to zone commits
  and the whole-field completion is skipped (scheduler/index.ts:2644-2677), so
  `field.soil` - the pool in every readout and in the NAV soil bucket - cannot
  be moved by fertilizer or lime at all; zoned inputs are invisible except as
  cost; the grid burn summary reads a third pool that diverges from both.
- **Fix:** make `zoneSoils` the authoritative pool in zoned mode, mirror it into
  the raster each tick (one writer), publish it in `get_zone_detail` and the
  field observation, and price `zoneSoils` in `environmentalQualityBreakdown`
  instead of (or aggregated with) `field.soil`.

#### H2. Zoned fertilizer consumes inventory without posting the fertilizer expense

- **Evidence (source-verified):** the whole-field completion posts debit
  `fertilizer` / credit `inventory` for the consumed value
  (crop-operations.ts:592-611). The zone path's `consumeFertilizer`
  (crop-zone-commit.ts:1667-1701) only decrements inventory lots; the fertilize
  branch (1286-1433) has no `postLedgerEntry`. Input purchase capitalizes to
  `inventory` via `prepaid_expenses` (input-market.ts:921-931, 1078-1089), so
  the asset is on the books when the zone pass eats it.
- **Impact:** every zoned fertilizer pass leaves the ledger's inventory account
  overstated and fertilizer expense understated by the applied value. NAV still
  falls with the physical lot (the inventory bucket prices lots, scoring.ts:771-779),
  but the balance sheet, cash-flow statement and tax position are wrong -
  understated expense means overstated taxable income and overpaid tax
  (`stateDerivedTaxPosition`, registry/finance-tax.ts).
- **Fix:** in the zone fertilize branch, after `consumeFertilizer`, post the same
  balanced entry with the consumed value and `completedClock` (share one helper
  with `applyFertilizerWorkOrder` so the two paths cannot drift).

#### H3. Zoned lime applies pH with no inventory consumption or expense

- **Evidence (source-verified):** the zone lime branch (crop-zone-commit.ts:1369-1388)
  calls `applyLimeToZones` and writes zone soils, but never consumes lime tons
  and never posts. The whole-field `applyLimeWorkOrder` consumes tons and posts
  the expense (crop-operations.ts:702-791). `createLimeVraWorkOrders`
  (registry-work-order-lime.ts:290+) creates zone-scoped lime orders.
- **Impact:** lime applied through zones is free - pH rises, inventory is not
  drawn, no cost is booked - and the same reserved tons can be re-ordered after
  the order completes. It is a repeatable free-input path (and a ledger
  asymmetry even though zoned pH currently does not price yield, C1).
- **Fix:** consume the reserved lime tons and post the balanced expense per zone
  in the lime branch, mirroring `applyLimeWorkOrder`, and stamp `field.lime`
  with `completedClock`.

### Medium

#### M1. Grid/cell nutrient demand is flat and not GDD-gated

- **Evidence (source-verified):** per-tick demand is
  `totals.nitrogenKgHa / GRID_TICKS_PER_YEAR` (grid-tick.ts:1076-1090;
  `GRID_TICKS_PER_YEAR` 115; totals from `nutrientTotalsForStand` 1867-1913).
  The cell kernel takes that slice as given (`nutrientCellTick`,
  spatial/kernels.ts:139-181). The scalar path instead distributes demand by
  beta CDF over the elapsed GDD interval (`nutrientDemandForGddInterval`,
  nutrient-demand.ts:647-676, used at crop-nutrients.ts:234-240). `gddTick` is
  computed separately (grid-tick.ts:1120-1126) and never gates demand, and
  kernels run only on dirty chunks (1789-1831). lat.md/spatial-realism.md:23
  documents the flat slice as designed.
- **Impact:** the raster sufficiency signal that feeds `q_day` and NAV marks is
  not stage-shaped; it draws nutrients on zero-GDD (frozen/winter) ticks, and
  only when a chunk is dirty, so it is simultaneously over-drawn in winter and
  under-drawn across the season. The prompt's "stage-shaped uptake over thermal
  time" is true only on the unzoned path.
- **Fix:** compute per-tick demand from
  `nutrientDemandForGddInterval(total, layers.gddAccum[cell], layers.gddAccum[cell] + gddTick, gddTarget, shapes[nutrient])`
  and skip demand when `gddTick <= 0`, or delete the raster nutrient draw and
  read `zoneSoils` (with a real per-zone uptake model).

#### M2. `nutrientUptakeProfile` publishes a miscalibrated sufficiency ratio

- **Evidence (source-verified):** the denominator is the **full-season**
  potential at `yieldScale` 1 (`cropPotentialNutrientUptakeKgHa(cropId, nutrient, input.yieldScale ?? 1)`,
  nutrient-demand.ts:743-748); both callers omit `yieldScale`
  (observability.ts:2599-2609; observe-alerts.ts:3548-3558) and nothing nets
  thermal progress. The numerator is cumulative season-to-date soil uptake
  (crop-completion.ts:1917-1925). `nutrientSufficiencyBand` calls <0.6
  "deficient" (nutrient-demand.ts:708-717), and its `excessive` branch is
  unreachable because both inputs are capped at 1.
- **Impact:** even a perfect crop reads "deficient" through most of the season
  (early progress), and can never reach 1 at season end when
  `yieldPotentialPerAcre` is below the baseline target yield. The agent is
  pushed to over-apply N - in exactly the mode where N has no yield return
  (C1).
- **Fix:** make the denominator the demand to date
  (`nutrientDemandForGddInterval(total × yieldScale, 0, stand.gddAccrued, stand.gddTarget, shape)`)
  and add a forward row (remaining seasonal demand vs pool) so the read is
  actionable; pass the stand's real `yieldScale`.

#### M3. `get_zone_detail` advertises per-zone soil but returns none

- **Evidence (source-verified):** the description says "soil/stand/prescription/progress"
  (observability.ts:1228-1229) but the returned data (1336-1371) has no soil
  field; `zoneSoils` appears in no tool file (grep-verified).
- **Impact:** the agent cannot read the pool that zoned fertilizer/lime write
  or that zoned harvest exports - the main observation gap behind H1.
- **Fix:** add `soil` (N/P/K, pH, OM, and a sufficiency band) to the zone detail
  payload from `field.zoneSoils?.[zoneId] ?? field.soil`.

#### M4. `get_nutrient_status` hides `cropId` from the provider schema; `growthStageAtApplication` is a no-op echo

- **Evidence (source-verified):** the description advertises
  "cropId/crop/crop_id" (observability.ts:2574) but the handler accepts only
  `cropId`/`crop_id` (2581-2584), and the provider-facing fallback schema for
  the tool is `["action","fieldId","field_id","growthStageAtApplication"]`
  (`TOOL_ARG_KEYS_BY_NAME` in input-schema-fallbacks.json). `growthStage` is
  read (2591-2594) and echoed (2638) but never used by `nutrientUptakeProfile`.
- **Impact:** a native tool caller cannot scope the profile to a crop, and on a
  zone-planted field (no `field.cropStand`) no profile is produced at all; the
  stage argument looks meaningful but is not.
- **Fix:** add `cropId`/`crop`/`crop_id` to the per-tool arg keys (or drop the
  aliases from the description), and either consume `growthStageAtApplication`
  in the profile or remove it from schema and description.

#### M5. Spreader uniformity is caller-declared and notice-only

- **Evidence (source-verified):** `createFertilizerWorkOrder` reads
  `uniformityPct`/`wornSpreader`/`calibrationDaysAgo` from caller input only
  (registry-work-orders.ts:1568-1582) - no machinery lookup, despite the
  documented "persisted machine condition is the authority"
  (nutrient-timing.ts:350-356). `spreaderOutcome.actualRateLbPerAcre` is used
  only in an audit note and result data (registry-work-orders.ts:1890-1929);
  the order stores the planned `rateValue` (1821) and completion applies
  `effectData.rateLbPerAcre` (crop-operations.ts:570-576).
- **Impact:** a worn spreader still delivers the full planned nutrient to the
  soil; the warning is cosmetic and calibrating/replacing the spreader has no
  agronomic consequence.
- **Fix:** resolve worn/calibration from the bound spreader in
  `state.machinery`, persist the metered rate on `effectData`, and apply it (or
  its factor) in `applyFertilizerWorkOrder`.

#### M6. Urea rain-before-incorporation is hard-coded to zero at completion (old MH1 - still present)

- **Evidence (source-verified):** crop-operations.ts:507-514 passes
  `rainMmBeforeIncorporation: 0`; `ureaIncorporationEfficacy` drops
  unincorporated urea to 0.55 at >=15 mm rain (nutrient-timing.ts:304-330);
  `ureaIncorporationEfficacyFromHistory` (106-126) has no caller (grep). No
  multi-day precip history exists in state, only `field.rainMmLast24h` and
  `seasonPrecipMm` (field-state.ts:264-266).
- **Impact:** unincorporated urea is always scored at 0.8, never 0.55, so N
  retention and yield are optimistic exactly after a storm - the risky case
  the rule models.
- **Fix:** pass `field.rainMmLast24h` (or add a bounded daily precip history to
  `FieldState`) into `ureaIncorporationEfficacyFromHistory` from
  `nitrogenRetentionEfficacyForOrder`; never hard-code 0.

#### M7. Cell-path mineralization credits N without an organic-matter debit (old M1 - still present)

- **Evidence (source-verified):** `nutrientCellTick` takes
  `nitrogenKgHa + mineralizedN` as available (spatial/kernels.ts:145-148);
  grid-tick supplies `max(0, OM-3) * 0.125` (grid-tick.ts:1077-1082) and debits
  the pool clamped at zero, with a comment admitting the credit has no
  OM-to-N authority (1103-1118). The test-only
  `applyCropNutrientUptakeToCell` (spatial-nutrients-spray-health.ts:310-420)
  still adds the same credit (361-364) and then calls `applyNutrientFlux`
  (375-383), which throws `nutrient nitrogen flux exceeds available soil pool`
  when uptake exceeds the pool.
- **Impact:** N is created from nothing in the raster book, breaking the mass
  balance the field path enforces; the dead function can throw a harness error
  if it is ever revived.
- **Fix:** debit the cell's organic N by the mineralized amount (or delete the
  credit and rely on `updateSoilWithFlux`'s real mineralization), and delete or
  fix the dead cell function.

#### M8. Fixation suppression is unreachable for grain legumes

- **Evidence (source-verified):** `cropNitrogenFixationFraction` suppresses
  fixation by soil N only when `returnsToOrganicPoolAtTermination === true`
  (nutrient-demand.ts:538-548), and only `cover_mix` sets that flag (267).
  Soybean, dry bean and alfalfa keep their full fixation fraction regardless of
  soil N (167-175, 218-230, 252-260), even though callers pass soil N
  (crop-nutrients.ts:244; grid-tick.ts:1094).
- **Impact:** heavy N applications never suppress legume fixation, so N
  credits are over-issued and over-application is masked on legumes.
- **Fix:** key suppression on `includesBiologicalNitrogenFixation` instead of
  the cover-only flag, or document explicitly why only cover crops suppress.

### Low

#### L1. No stage-aware "uptake paused" reason in the field readout (old L1 - still present)

- **Evidence (source-verified):** the field path draws zero demand on zero-GDD
  ticks (agronomy.ts:1376-1378, `quarterlyCropGdd` 1164-1226), and the
  observation publishes GDD and cumulative uptake but no reason
  (observe-views.ts:3891-3905); no `uptakePausedReason` exists (grep).
- **Fix:** publish `uptakePausedReason` (`frozen`/`waterlogged`/`no-stand`) next
  to the sufficiency readout.

#### L2. Nutrient alert fires on adequate pools

- **Evidence (source-verified):** the low alert triggers on
  `erosionLossKgHa > 0 || phosphorusKgHa > 12 || potassiumKgHa > 90`
  (observe-alerts.ts:1262-1274). Opening soils are P 10-20, K 90-150
  (soil.ts:177-187), so the alert is permanent noise on most fields and never
  fires for N deficiency or bad pH.
- **Fix:** trigger on low sufficiency/pH or a real runoff condition instead of
  fixed P/K levels.

#### L3. P/K burn thresholds are unreachable in a 365-day run

- **Evidence (source-verified):** `PK_BURN_MIN_SOIL_KGHA = 1500` and ratio 25
  (spatial-nutrients-spray-health.ts:81-91, 274-293). Opening P is 10-20 kg/ha
  and K 90-150 (soil.ts:177-187); the highest P rate is 300 lb/ac P2O5
  (~59 kg P/ha per pass, nutrient-timing.ts:455-462). Even ten passes stay far
  below 1,500 kg/ha.
- **Impact:** the phosphorus/potassium burn channels are effectively dead, so
  over-application of P/K has no quality cost.
- **Fix:** lower the absolute floor to a reachable pool or document the channel
  as multi-year-only.

#### L4. `lat.md` claims a field-path organic-matter mineralization credit that the code does not have

- **Evidence:** lat.md/nutrient-herd-detail.md:17 says
  "`applyCropNutrientUptake` credits organic-matter mineralization at 0.125
  kg/ha/day per point above 3%"; crop-nutrients.ts:189-319 has no such credit.
  Real mineralization is nightly in `updateSoilWithFlux` with a pool debit
  (soil.ts:593-657).
- **Impact:** an agent reading the design doc expects uptake to be topped up by
  OM, which never happens on the field path (while the dead cell function does
  exactly that).
- **Fix:** correct the doc (recommended) rather than adding the credit.

#### L5. Harvest settlement returns `exportedKgHa`/`returnedKgHa` with no consumers

- **Evidence (source-verified):** `settleCropNutrientsAtHarvest` returns both
  (crop-nutrients.ts:328-409); grep finds no reader outside the function.
- **Fix:** remove them from the return surface or surface them in the harvest
  report.

#### L6. Two pH-adjacent penalties still lack a combined view (old L3 - partially resolved)

- **Evidence (source-verified):** `phQualityFactor` enters only stand quality
  (agronomy.ts:2019), while lime staleness prices through
  `soilGradingQualityFactor` (soil-grading.ts:497, 547) and is now itemized as
  the `soil-grading` limiter (observe-views.ts:3174-3214). The two are not
  combined and pH quality has no limiter of its own.
- **Fix:** add an explicit pH-quality limiter and a combined pH block (current
  pH, quality factor, lime staleness, expected pH after lime).

#### L7. `get_nitrogen_balance` treats rain as drainage on untiled fields

- **Evidence (source-verified):** when `field.drainage` is undefined the tool
  passes `rainMmLast24h` as `drainageMm` into `nitrateLeachingKgHa`
  (observability.ts:2696-2710; soil.ts:494-517).
- **Impact:** overstates leaching (all rain counted as drainage, ignoring
  infiltration/ET/runoff) on exactly the fields without tile drainage.
- **Fix:** derive drainage from the soil water flux, or label the number as an
  upper-bound estimate.
