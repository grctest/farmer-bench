# Findings and fixes — `cut_flowers`

Re-derived on 2026-12-29 from the current tree. Evidence class for every finding:
`source-verified` (no runtime probe authorized; no tests, lint, typecheck or
`lat check` run). Severity scale per the shared consequence contract:
**Critical / High / Medium / Low**.

## Resolved since prior audit

The prior pass in this folder (2026-12-28) recorded twelve findings. Re-checking
each against the current tree:

| Prior id | Prior finding | Current status | Implementing symbol / reason | Evidence |
|---|---|---|---|---|
| F-01 | Uncooled whole-field lot decays at the refrigerated rate | **Still open** | `crop-completion.ts` still stamps `holdingTempC` on unheld lots; `flowerDecayParameters` still infers `mode: 'cooler'` | source-verified |
| F-02 | Zoned cuts skip nutrient export and the delayed-cut grade penalty | **Still open** | `crop-zone-commit.ts` still has `isFlowerCropId(cropId) ? undefined : settleZonedHarvest(...)` and `daysDelayed: 0` | source-verified |
| F-03 | Annual florist demand cap bypassed by `sell_direct` | **Still open** | `market-channels.ts#sell_direct` still never calls `flowerDemandHeadroom` | source-verified |
| F-04 | Two florist price authorities disagree | **Still open** | `settleFloristDemand` still passes book value without `bookValueIsCostBasisOnly`; `sell_direct` still applies the +18 % premium | source-verified |
| F-05 | No in-season disease / humid-hold mould seam | **Still open** | `PEST_PROFILES.dry_bean_sclerotinia.cropIds` is still `['dry_bean','sunflower']`; no flower mould path | source-verified |
| F-06 | `flowerHarvestGrade` flowering-heat term unreachable | **Still open** | `harvestQualityOverlay` still calls `evaluateFlowerQuality` without `floweringHotDays` | source-verified |
| F-07 | Cut window / readiness not observable; `gddToNextCut` 650-based | **Still open** | `observe-views.ts` / `observability.ts` publish only `cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut` | source-verified |
| F-08 | Provisional frost hardiness not disclosed | **Still open** | `frostHardinessIsProvisional` has no caller | source-verified |
| F-09 | `flower_cutter` specialty gate has no caller | **Partially resolved, still open** | The **equipment** side now fails closed: `machine-capability.ts` requires a bound flower-scoped cutter and rejects a combine header (`IMPLEMENT_INCOMPATIBLE`). The **worker skill** side (`FLOWER_CUT_SPECIALTY.minSkill = 0.6`) is still never consulted by `postFlowerCutLabour` | source-verified |
| F-10 | Annual flower stand carries into year 2 with a reset counter | **Still open** | `advanceFieldCrop` resets `flowerCutting` but never clears a non-perennial stand | source-verified |
| F-11 | Partial settlement culls the remainder of the same lot | **Still open** | `settleFloristDemand` still rewrites any leftover with `grade: 'cull'` | source-verified |
| F-12 | Cooler run-rate vs demand ceiling not observed | **Still open** | `FlowerEnterpriseObservation` has no demand-ceiling revenue line | source-verified |
| prior-prior F-01/F-02 | Symbol-existence artefacts (`flowerCutCycleForYear` not exported; `holdFlowers` not exported) | **Not defects** | `flowerCutCycleForYear` is exported from `phenology.ts:385`; `holdFlowers` is an intentionally private handler reached from `manage_storage action=hold_flowers` (`storage.ts:2643`) | source-verified |

No prior finding is closed by a new implementation in this pass. One new
finding (F-13) is added below.

## Findings (severity-ranked)

### F-01 (High) — uncooled whole-field flower lot decays at the refrigerated rate

- **Where.** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`
  (`heldStorageQuality` spread stamps `holdingTempC: cooling.holdingTempC` and
  `holdingRhPct` onto a lot created with no `storageStructureId`),
  `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`
  (flower branch: `holdingMode` is `undefined`, `holdingTemperatureC` is passed
  from the stamp), `src/farmbench/engine/flower-quality.ts#flowerDecayParameters`
  (`linkedCooler` inferred from a numeric temperature).
- **Caller chain.** `harvest_field` (whole-field) → `applyFlowerHarvestCompletion`
  → lot with `storageQuality.holdingTempC = 3.5` and no `storageStructureId` →
  Night `advanceStoredCropQuality` → `advanceFlowerQuality` → mode inferred
  `'cooler'` → `decayPerDay = 1.0` instead of the 4.75 no-cooler rate.
- **Effect.** Skipping `hold_flowers` on a whole-field crop costs one vase day
  per Night instead of 4.75, and the lot reaches `cull` after ~7 nights instead
  of 2. Contradicts `lat.md/flowers.md` ("Without a cooler the night model falls
  back to `NO_COOLER_TEMPERATURE_C` and `NO_COOLER_RH_PCT`"). The zoned path is
  unaffected (it does not stamp temperatures).
- **Exact fix.** In `advanceStoredCropQuality`, pass an explicit
  `holdingMode: 'no_cooler'` (or omit the temperature/rhumidity arguments)
  whenever `lot.storageStructureId === undefined` or
  `flowerLotCoolingGate(state, lot).ok` is false. In `flowerDecayParameters`,
  require `input.holdingMode === 'cooler'` before using a temperature/RH stamp
  (drop the `linkedCooler` heuristic). Keep the harvest-side stamp as a target
  readout only.
- **Positive regression (fixed).** Calls: `plant_field` → `harvest_field`
  (zone-less, in window) → `end_phase` Night ×2. Assert
  `remainingVaseLifeDays` drops by `2 × 4.75` clamped ≥ 0, `grade === 'cull'`,
  `damagePct >= 75`, no `crop_sales` posting, and NAV reflects the written-down
  `valueCents`.
- **Negative regression (fixed).** Same harvest then
  `manage_storage action=hold_flowers`, Night ×2: assert
  `remainingVaseLifeDays` drops by exactly 2.0 and the grade is unchanged.

### F-02 (High) — zoned flower cuts skip nutrient export and the delayed-cut grade penalty

- **Where.** `src/farmbench/engine/crop-zone-commit.ts` harvest case:
  `const settlement = zone.cropStand === undefined || isFlowerCropId(cropId) ? undefined : settleZonedHarvest({...})`
  and `harvestQualityOverlay({ ..., daysDelayed: 0, ... })` (flower branch).
- **Caller chain.** `harvest_field` (zoned default in `standard`) →
  `createZonedHarvestWorkOrder` → `harvestZone` → zoned commit.
- **Effect.** (a) `settleCropNutrientsAtHarvest` never runs: the zone
  `soilNutrientUptakeKgHa` reset is not matched by a soil N/P/K debit, so the
  per-cut nutrient export disappears on the default path. (b) `daysDelayed` is
  hard-coded 0, so the `−4 × delayedDays` term in `flowerHarvestGrade` is never
  applied on zoned cuts.
- **Exact fix.** In the zoned harvest branch, for `isFlowerCropId(cropId)` call
  `settleCropNutrientsAtHarvest({ soil: zoneSoil, cropId, soilUptakeKgHa: stand.soilNutrientUptakeKgHa ?? ZERO_NUTRIENT_UPTAKE, harvestedYieldPerAcre: flowerBunchesToPounds(cropId, lot.quantity) / zoneAcres, yieldUnit: 'lb' })`
  and write the result into `zoneSoils[zoneId]`; compute
  `daysDelayed = harvestDelayDays(zone.cropStand, completedClock)` and pass it
  into the flower `harvestQualityOverlay` instead of `0`.
- **Positive regression (fixed).** Record `zoneSoils[zoneId]` before a zoned
  `harvest_field`; assert N/P/K decreased by the exported amount (capped by the
  pool) and `residueKgHa` increased. With a cut 10 days past maturity, assert
  the grade is 40 stress points lower than a day-0 cut.
- **Negative regression (fixed).** A cut 2 days after flowering entry yields
  `daysDelayed === 0`; replay of the same order does not double-debit.

### F-03 (High) — seeded annual florist demand cap bypassed by `sell_direct`

- **Where.** `src/farmbench/tools/registry/market-channels.ts` `sell_direct`
  handler (uses `channel.daily_capacity_units` only; no `flowerDemandHeadroom`
  call); catalog `markets.json` `florist_direct`
  (`daily_capacity_units: 2400`, `price_premium_pct: 18`).
- **Effect.** `settle_florist_demand` caps annual florist sales at
  `floristDemandCapBunches` (120–480). `sell_direct channel=florist_direct`
  sells up to 2,400 bunches/day with no annual cap and no
  `flowerDemand.settlements` row, so the seeded demand-cap consequence is
  optional.
- **Exact fix.** For `isFlowerCropId(crop)` and a `direct` channel, route
  through `flowerDemandHeadroom`: refuse with `CAPACITY_EXCEEDED` +
  `enablingTool: 'settle_florist_demand'`, or record a
  `flowerDemand.settlements` row keyed `${year}:${crop}:${day}` and decrement
  headroom. One authority for the annual cap.
- **Positive regression (fixed).** Exhaust the cap with
  `settle_florist_demand`, then `sell_direct(channel='florist_direct',
  crop='cut_flowers', quantity=10)`: assert `CAPACITY_EXCEEDED`, zero inventory
  and cash change, headroom still 0.
- **Negative regression (fixed).** With headroom 400, settle 100 via
  `settle_florist_demand`; headroom becomes 300, a second `sell_direct` of 100
  is refused; the daily counter resets after `end_day` but headroom does not.

### F-04 (High) — two florist settlement routes price the same lot differently

- **Where.** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`
  (passes `bookValueCents` from `lot.valueCents` and `marketPriceForLot` with no
  channel premium and no `bookValueIsCostBasisOnly`) versus
  `src/farmbench/tools/registry/market-channels.ts` `sell_direct`
  (`channelPrice = base × 1.18`, `bookValueIsCostBasisOnly: true` for premium
  channels).
- **Effect.** `applyFlowerHarvestCompletion` sets
  `valueCentsPerUnit = base × quality.valueFactor × flowerCutHoursValueFactor`
  (`24/(24 + 12 × acres)` = 0.667 at 1 acre, 0.5 at 2+ acres). `settledLotPriceCents`
  caps `settleFloristDemand` at this book value unless the caller opts out. A
  1-acre `florist_a` lot settles at ~433 c through `settle_florist_demand` and
  ~767 c through `sell_direct` (≈77 % gap).
- **Exact fix.** Use one price authority: have `settleFloristDemand` pass the
  same `channelPrice` (base × `florist_direct` premium, standing-adjusted) with
  `bookValueIsCostBasisOnly: true`, or drop `flowerCutHoursValueFactor` from the
  lot value basis and keep it as an observation only.
- **Positive regression (fixed).** Split one harvested lot between
  `settle_florist_demand` and `sell_direct(florist_direct)`; assert the per-bunch
  price is identical and the grade haircut is the only discount.
- **Negative regression (fixed).** A `florist_a` lot priced through
  `settle_florist_demand` is never below the `florist_c` haircut or the cull
  haircut, and cull is still refused.

### F-05 (Medium) — no in-season disease or humid-hold mould consequence for `cut_flowers`

- **Where.** `src/farmbench/engine/pests.ts#PEST_PROFILES.dry_bean_sclerotinia`
  (`cropIds: ['dry_bean', 'sunflower']`, `sclerotiniaAffectsCrop` at `:673`);
  `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` passes
  `infectionPressurePct: (stand.infectionPressure ?? 0) * 100`.
- **Effect.** `cut_flowers` shares the `sclerotinia` rotation host group
  (`ROTATION_PATHOGEN_HOST_GROUPS`) but is not in the disease profile, so
  `infectionPressure` stays 0 and the contamination failure class has no
  persisted mutation. There is also no humid-hold mould state in
  `advanceFlowerQuality`.
- **Exact fix.** Add `cut_flowers` to `PEST_PROFILES.dry_bean_sclerotinia.cropIds`
  (or add a flower-specific profile) so `profileForCropState` and
  `infectionPressure` cover the crop; add a humid-hold damage term in
  `advanceFlowerQuality` (e.g. RH > 95 % adds damage) plus a paid cleanup action.
  If out of scope, record it as an explicit gap in `lat.md` and the harvest
  observation.
- **Positive regression (fixed).** Plant `cut_flowers` after `sunflower` on a
  wet sequence; assert `infectionPressure > 0`, lower `cumulativeQuality`, and a
  lower grade than a clean rotation. With RH 98 % holding, `damagePct` rises
  faster.
- **Negative regression (fixed).** Clean rotation, dry weather: `infectionPressure === 0`
  and the grade is unchanged; RH 75 % holding adds no mould damage.

### F-06 (Medium) — `flowerHarvestGrade`'s flowering-heat term is dead

- **Where.** `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`
  computes `heatLossPct` from `input.floweringHotDays`; the live caller
  `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (line 970) does
  not pass it.
- **Effect.** The documented `FLOWERING_HEAT_RULES` grade band never runs. Heat
  still reaches `cumulativeQuality` through `thermalQuality × floweringHeatFactor`
  (`crop-kill-gates.ts`, `agronomy.ts`), so the crop is not immune — the grade
  term is dead code and the doc is wrong.
- **Exact fix.** Either pass `floweringHotDays: input.stand.floweringHotDays`
  (and keep the thermal path as the single heat-loss authority by removing the
  double application), or delete the `heatLossPct` term and correct the doc.
- **Positive regression.** Raise `floweringHotDays` to 5 for a stand above 30 °C;
  assert the documented grade drop happens once (`cumulativeQuality` not reduced
  twice).
- **Negative regression.** Hot days before flowering produce no grade change.

### F-07 (Medium) — cut window and readiness not observable; `gddToNextCut` wrong basis

- **Where.** `src/farmbench/engine/observe-views.ts:5147` and
  `src/farmbench/tools/registry/observability.ts:762` publish only
  `cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut = gddTarget − gddAccrued`
  (650-based). `get_crop_guide` maps only `harvest.kind === 'date_range'`.
- **Effect.** The four catalog windows (run days 92–111, 122–141, 153–172,
  184–203) are not published and the readout implies 325 GDD remaining when the
  stand is already cuttable at `0.5 × 650 = 325` GDD.
- **Exact fix.** Publish `windows` (start/end run days), `nextWindowEndDay` and
  `gddToFlowering` (`max(0, 0.5 × gddTarget − gddAccrued)`) alongside
  `gddToNextCut`; add a `window closing` alert when the last day is within 2
  days and the stand is `flowering` with cuts remaining.
- **Positive regression.** At flowering with 340 GDD on day 100:
  `gddToFlowering === 0`, `windows` present, `nextWindowEndDay === 111`, and a
  closing-day alert names `harvest_field`.
- **Negative regression.** A stand freshly reset after cut 1 returns
  `gddToFlowering > 0` and no closing alert.

### F-08 (Medium) — provisional frost hardiness is never disclosed

- **Where.** `src/farmbench/engine/water-rights.ts#frostHardinessIsProvisional`
  (no caller); `FROST_HARDINESS_PROVISIONAL_CROP_IDS` includes `cut_flowers`;
  `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C.cut_flowers = 2`.
- **Effect.** The agent sees a 2 °C threshold with no provenance, contrary to
  "disclose its provisional status rather than inventing a threshold".
- **Exact fix.** Add `frostHardinessC` and
  `frostHardinessProvisional: frostHardinessIsProvisional(cropId)` to the crop
  readout in `get_field_status` and the frost alert.
- **Positive regression.** `get_field_status` for `cut_flowers` returns
  `frostHardinessC === 2` and `frostHardinessProvisional === true`.
- **Negative regression.** `winter_wheat` returns
  `frostHardinessProvisional === false` with `−5`.

### F-09 (Medium) — the `flower_cutter` worker specialty is not enforced

- **Where.** `src/farmbench/engine/labor.ts#FLOWER_CUT_SPECIALTY` (`minSkill: 0.6`)
  has no caller; `postFlowerCutLabour` checks only `worker.employed`,
  `flowerCutPPEStocked` and the daily shift cap; the owner/crew cash fallback
  in `applyFlowerHarvestCompletion` also bypasses it.
- **Note.** The **equipment** requirement is enforced:
  `src/farmbench/engine/scheduler/machine-capability.ts:943` requires a bound
  flower-scoped cutter and rejects a combine header (`IMPLEMENT_INCOMPATIBLE`).
  Prior F-09 is therefore only half-resolved.
- **Exact fix.** In `postFlowerCutLabour`, reject a worker whose skill is below
  `FLOWER_CUT_SPECIALTY.minSkill` (`WORKER_NOT_QUALIFIED`,
  `enablingTool: 'hire_worker'`), and route the owner/crew fallback through the
  same check.
- **Positive regression.** Skill-0.3 worker → refusal notice, no state change;
  skill-0.7 flower cutter → cut succeeds with one labour posting.
- **Negative regression.** A non-flower harvest with a low-skill operator is
  unaffected.

### F-10 (Medium) — annual flower stand survives the year boundary with a reset counter

- **Where.** `src/farmbench/engine/crop-completion.ts#advanceFieldCrop`
  (day-365 Night resets `flowerCutting = flowerCutCycleForYear(..., yearIndex+1, 1)`;
  only `valuation.kind === 'perennial'` expires);
  `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` multiplies by
  `remainingCuts = expectedCutsPerYear − cutsThisYear`.
- **Effect.** A stand cut fewer than four times in year 0 survives into year 1
  in a mild winter, the counter reads 0, `growingCropValueCents` re-books
  `currentCutValue × 4` for a `stand_life_years: 1` crop, and no seed is
  debited for the second season.
- **Exact fix.** At the crop-year boundary in `advanceFieldCrop`, clear a
  `flowerCutting` stand whose `stand_life_years` is 1 (drop `cropStand` after
  writing the carry-over marker), or keep the counter across the stand life and
  refuse `expectedCutsPerYear` total cuts per stand.
- **Positive regression.** Cut twice in year 0, run to day 365 Night: the field
  has no `flowerCutting` stand (or `cutsThisYear` did not reset), year-1
  `growingCropValueCents` does not re-book four cuts, and `plant_field` in year
  1 records a seed debit.
- **Negative regression.** A stand cut four times in year 0 is cleared at the
  final cut (history once, counter gone).

### F-13 (Low, new in this pass) — the "cooler not serviceable" alert points at a dead-end action

- **Where.** `src/farmbench/engine/observe-alerts.ts:3011`
  (`flowerCoolerAlerts`): for a non-serviceable cooler the alert's
  `enablingTool` is `'manage_storage action=hold_flowers'`.
- **Effect.** `holdFlowers` immediately returns `COOLING_REQUIRED` /
  `repair_structure` for the same state, so the alert's recommended action
  cannot clear it; the real remedy is `repair_structure`.
- **Exact fix.** Use `enablingTool: 'repair_structure'` on this alert (matching
  `flowerCoolingGate`'s `data.enablingTool`), and add `build_structure` when no
  cooler exists.
- **Positive regression.** With a failed cooler, the alert names
  `repair_structure`; `repair_structure` clears the alert and `hold_flowers`
  succeeds.
- **Negative regression.** With a serviceable cooler and spare capacity, no
  `COOLING_REQUIRED` alert appears.

### F-11 (Low) — partial `settle_florist_demand` downgrades the remainder of the taken lot to `cull`

- **Where.** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`
  inventory mapping: any saleable lot with `taken > 0` and a leftover is
  rewritten with `grade: 'cull'` and a cull `flowerQuality.grade`.
- **Effect.** Selling 300 of 500 fresh `florist_a` bunches culls the remaining
  200 even though they are inside vase life, so they can only exit via
  `flower_cull` (−60 %) or paid disposal. Ordering-dependent (inventory order).
- **Exact fix.** Leave the leftover at its persisted grade, or cull it only when
  its `remainingVaseLifeDays <= 0` or the lot was already refused.
- **Positive regression.** 500 `florist_a`; settle 300; left 200 keep `florist_a`
  and a later day's settlement within headroom can sell them.
- **Negative regression.** A lot already `cull` is never sold by
  `settle_florist_demand` (`QUALITY_REFUSED` unchanged).

### F-12 (Low) — no budget/observation links the cooler run-rate to the seeded demand ceiling

- **Where.** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`
  / `#flowerEnterpriseObservation`: `marginCents = revenueCents − costCents`;
  no ceiling line, no alert.
- **Effect.** An agent can lose 300,000+ c/yr on the mandatory cooler with no
  in-band warning; the 400,000 c capital and 624,150 c/yr operating cost exceed
  the 312,000 c maximum sanctioned florist revenue.
- **Exact fix.** Publish `demandCeilingRevenueCents = demandCapBunches × marketPriceForLot`
  in `flowerEnterpriseObservation` and a low-severity alert when the projected
  cooler run-rate over the remaining season exceeds it.
- **Positive regression.** Fresh year: budget reports
  `demandCeilingRevenueCents <= 312,000` and the alert names
  `get_flower_enterprise_budget`.
- **Negative regression.** A year tracking at the ceiling produces no false
  alert.

## Findings summary

| Id | Severity | Area | Evidence |
|---|---|---|---|
| F-01 | High | cold-chain decay for unheld whole-field lots | source-verified |
| F-02 | High | zoned parity: nutrient export + delayed-cut grade | source-verified |
| F-03 | High | annual florist demand cap bypass via `sell_direct` | source-verified |
| F-04 | High | two florist price authorities disagree | source-verified |
| F-05 | Medium | no in-season disease / humid-hold mould seam | source-verified |
| F-06 | Medium | dead flowering-heat grade term | source-verified |
| F-07 | Medium | cut-window/readiness observability; `gddToNextCut` basis | source-verified |
| F-08 | Medium | provisional frost hardiness not disclosed | source-verified |
| F-09 | Medium | `flower_cutter` worker skill unenforced (equipment gate exists) | source-verified |
| F-10 | Medium | annual stand carries into year 2 with a reset counter | source-verified |
| F-13 | Low | failed-cooler alert points at `hold_flowers` dead end | source-verified |
| F-11 | Low | partial settlement culls the remainder of the lot | source-verified |
| F-12 | Low | cooler run-rate vs demand ceiling unobserved | source-verified |

No Critical finding is claimed: the hard gates (flowering + window + cut counter
at booking and completion, cooler requirement, grade persistence, cull refusal,
paid disposal, demand settlement once-key, bushel-unit refusal) all fail closed.
