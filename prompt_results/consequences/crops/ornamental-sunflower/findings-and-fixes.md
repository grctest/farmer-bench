# Findings and fixes — ornamental sunflower (`sunflower_flowers`)

All findings are **source-verified** unless marked otherwise. None is runtime-probed.
Severity scale used here (shared-contract shape): **Critical** = wrong settlement, minted value,
double post or corrupted persisted truth; **High** = a required consequence gate is bypassed or a
large value/quality leak is reachable; **Medium** = an incomplete seam with a bounded economic,
persistence or observability effect; **Low** = observability/documentation gap with no direct
value leak.

## Resolved since prior audit

Prior reports in this folder are historical. Checked against current source:

- **Prior F1 (High) "Missed cut season writes no carry-over marker"** → **still open**, renamed
  F9 here. `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:689-693`) still
  has no `sunflower_flowers` entry. No implementing symbol exists.
- **Prior F2 (Medium) "No dedicated pollination-shortfall alert"** → **still open**, renamed F10
  here. `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` still uses the hive
  count only for the bloom-spray risk. No implementing symbol exists.
- **Prior F3 (Low) "Frost hardiness is provisional"** → **still open by design**.
  `FROST_CROP_HARDINESS_C.sunflower_flowers = 2` (`src/farmbench/engine/weather.ts:77`) is listed
  in `FROST_HARDINESS_PROVISIONAL_CROP_IDS` (`src/farmbench/engine/water-rights.ts:1280-1282`).
  No calibrated threshold exists; no fix beyond a variety trial.
- **Prior claims corrected (historical → current).** The prior gate-08 said the demand cap is
  "38–39"; current source is `FLORIST_DEMAND_MIN_BUNCHES = 120` /
  `FLORIST_DEMAND_MAX_BUNCHES = 480`. The prior verification cited
  `assertFlowerCutRolloverReplay` at `crop-zones.ts:1110` as an export; it is a module-local
  function at line 1137. The prior report treated `flowerDemandRolloverSnapshot` as a live
  rollover mechanism; it has no caller (F13).

---

## F1 (High) — Unheld flower lots decay at cooler setpoints and cooler capacity never gates a sale

- **Where.** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (1264-1363): when
  `lot.storageStructureId` is undefined, `linkedCooler` is undefined but the code still forwards
  `quality.holdingTempC`/`holdingRhPct` (1312-1320) stamped at harvest.
  `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` (160-169) treats any numeric
  holding temperature as `mode: 'cooler'`.
  `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (1542-1549) stamps
  `holdingTempC: cooling.holdingTempC` (3.5 °C), `holdingRhPct` 92.5 but never sets
  `storageStructureId` and never reserves cooler capacity.
  `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` (506) is called only
  by `src/farmbench/tools/registry/storage.ts#holdFlowers` (1758) and the readout alert.
  `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (799-814) checks
  only `flowerCoolingGate` existence; `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`
  (470) checks none.
- **Caller chain.** `harvest_field` → `runScheduler` → `applyCropWorkOrderCompletion` →
  `applyFlowerHarvestCompletion` (lot minted, setpoints stamped, no cooler link) →
  Night `createAgronomySystem` → `advanceStoredCropQuality` (cooler-rate decay) →
  `sell_direct`/`settle_florist_demand` (no capacity check).
- **Persisted before → after.** Before: one `FL-<order>` lot, `quantity` N integer, grade
  `florist_a`, `storageQuality { holdingTempC: 3.5, holdingRhPct: 92.5, storedYearIndex,
  storedDay, flowerQuality { remainingVaseLifeDays: 10 } }`, no `storageStructureId`; cooler
  holds 0/2,400. After one Night: `remainingVaseLifeDays` 9 (1.0/day), cooler still 0/2,400,
  lot still `florist_a`. A one-acre three-cut season can reach 5,400 bunches, more than twice
  the cooler's 2,400-bunch capacity, yet every lot is priced as if cooled.
- **Ledger/NAV effect.** No cooler capacity or holding charge is attached to the lot; NAV keeps
  the premium value while decay runs at the ideal rate. Holding in a failed cooler is strictly
  worse (spoilage ×1.25 and a forced `cull` at `settleFloristDemand`), so the dominant strategy is
  never to call `hold_flowers`.
- **Evidence class.** source-verified.
- **Exact fix.** (1) In `advanceStoredCropQuality`, when `lot.storageStructureId` is undefined for
  an ornamental lot, pass `holdingMode: 'no_cooler'` (or omit holdingTempC/Rh) so the 24 °C/55 %
  default applies. (2) In `applyFlowerHarvestCompletion`, either assign the lot to
  `cooling.structureId` and reserve its bunches through `flowerCoolerCapacityGate`, or require a
  successful `hold_flowers` before the lot can settle. (3) Add
  `flowerCoolerCapacityGate` to the direct and florist sale paths.
- **Positive regression.** Plant/cut 1 ac with a cooler, `manage_storage action=hold_flowers
  {lotId}` → OK; assert `storageStructureId === 'flower_cooler'`, cooler load = lot quantity,
  one Night reduces `remainingVaseLifeDays` by 1.0, `sell_direct` to `florist_direct` settles at
  the persisted grade.
- **Negative regression.** Cut 1 ac without holding → assert the sale path refuses (`COOLER_FULL`
  or `COOLING_REQUIRED`) or the Night decay equals the no-cooler rate (4.75/day), and the cooler
  load stays 0. Assert a 2,500-bunch unheld lot cannot price as cooled.

## F2 (High) — Zoned flower cut bypasses the whole-field cooling gate and cooler stamps

- **Where.** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` harvest branch
  (1006-1266) has no `flowerCoolingGate`/`COOLING_REQUIRED` branch and no cooler setpoints,
  unlike `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (1459-1492).
  `src/farmbench/engine/crop-zones.ts#harvestZone` (1339-1349) builds
  `flowerStorageQuality` with `cropId`, `storedYearIndex`, `storedDay`, `handlingClass`,
  `storageLossPct`, `flowerQuality` but no `holdingTempC`/`holdingRhPct`/`storageStructureId`.
- **Caller chain.** `create_harvest_work_order` on a zoned field →
  `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` (675) →
  scheduler zone completion → `applyZoneDECommit` → `harvestZone` → lot minted.
- **Persisted before → after.** Before: zoned stand at flowering, no flower cooler, zone `Z-01`
  active. After: inventory gains `L-<field>-Z-01-sunflower_flowers-Y<year>-cut1` with grade
  `florist_a`, no `storageStructureId`, no `holdingTempC`; no `COOLING_REQUIRED` notice or
  paused order. Night decay is 4.75/day (no stamp), unlike the whole-field lot at 1.0/day.
- **Ledger/NAV effect.** Cut labour posts per zone (correct), but no cooler requirement is
  priced; the lot can be settled through `settle_florist_demand` or (after building a cooler)
  `sell_direct` with no cold-chain step.
- **Evidence class.** source-verified; the zoned path is exercised without a cooler in
  `tests/unit/engine/enh-flower-cut-settlement.test.ts` ("zoned cut settlement").
- **Exact fix.** In the harvest branch of `applyZoneDECommit`, before `harvestZone`, call
  `flowerCoolingGate(next)` for flower crops; on failure queue the order with
  `pausedReason: COOLING_REQUIRED` and a notice, mirroring `applyFlowerHarvestCompletion`. Pass
  the cooler's `holdingTempC/holdingRhPct` into `ZoneHarvestInput.storageQuality` (or assign the
  cooler), and apply the same crew/PPE gate if the whole-field path keeps it.
- **Positive regression.** Zoned cut with a serviceable cooler → lot has `holdingTempC 3.5`,
  `holdingRhPct 92.5`, cut counter +1, one cut-labour posting per zone.
- **Negative regression.** Zoned cut with no cooler → no lot, order paused/queued with
  `COOLING_REQUIRED` and `enablingTool: build_structure`, cooler load unchanged.

## F3 (Medium) — `settle_florist_demand` has no cooling gate

- **Where.** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (470-671) never
  calls `flowerCoolingGate` or `flowerCoolerCapacityGate`; the tool is registered at
  `src/farmbench/tools/registry/diversification.ts` order 136.6.
- **Caller chain.** `settle_florist_demand {cropId: 'sunflower_flowers'}` → `settleFloristDemand`
  → lot removal + cash posting.
- **Persisted before → after.** Before: a bunch lot exists (e.g., from a zoned cut, or the cooler
  was sold after harvest) and no flower cooler exists. After: lot settled, `flowerDemand`
  settlement appended, cash debited and `crop_sales` credited. `sell_direct` on the same state
  would return `COOLING_REQUIRED`.
- **Ledger/NAV effect.** Cash and crop_sales post with no cold-chain service; inventory leaves at
  premium grade.
- **Evidence class.** source-verified.
- **Exact fix.** At the top of `settleFloristDemand` (before the once-key is burned), call
  `flowerCoolingGate(state)`; return a refusal code `COOLING_REQUIRED` with
  `enablingTool: build_structure|repair_structure` and no mutation, as the direct channel does.
- **Positive regression.** Build the cooler, then `settle_florist_demand` → `OK`, one posting,
  one settlement record.
- **Negative regression.** No cooler → `COOLING_REQUIRED`, no posting, no settlement record, lot
  unchanged.

## F4 (Medium) — The `hold_flowers` recovery hint resolves to `hold_produce`, which refuses flower lots

- **Where.** `src/farmbench/engine/enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES` line 5
  (`hold_flowers: 'hold_produce'`); `src/farmbench/tools/registry/storage.ts#storageToolEntries`
  `hold_produce` (3126) requires `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop`
  (717), which only matches `handling_class: 'produce'`; `sunflower_flowers` is `ornamental` in
  `grain-handling.json`. The alert at `src/farmbench/engine/observe-alerts.ts#flowerCoolerAlerts`
  (2675) says "hold flowers with hold_produce".
- **Caller chain.** `flowerCoolerAlerts` → `resolveEnablingTool('hold_flowers')` → `hold_produce`
  → `NON_PRODUCE_CROP`.
- **Persisted before → after.** No state change: the tool returns `NON_PRODUCE_CROP` with
  `{ cropId: 'sunflower_flowers' }`; the lot keeps no `storageStructureId`.
- **Ledger/NAV effect.** None directly, but the intended cold-chain recovery cannot be followed
  from the alert.
- **Evidence class.** source-verified.
- **Exact fix.** Map `hold_flowers` to `manage_storage` and carry the action in the hint text
  (`manage_storage action=hold_flowers`), or make `hold_produce` delegate ornamental bunch lots
  to `holdFlowers`. Update the alert message at 2675.
- **Positive regression.** `manage_storage {action: 'hold_flowers', lotId}` on a sunflower lot →
  `OK`, `storageStructureId` set.
- **Negative regression.** `hold_produce {lotId}` on the same flower lot still refuses
  (`NON_PRODUCE_CROP`) rather than silently applying produce rot; `hold_produce` on a pumpkin
  lot still works.

## F5 (Medium) — Persisted flowering heat never reaches the florist grade

- **Where.** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` flower branch
  (920-959) calls `evaluateFlowerQuality` without `floweringHotDays`;
  `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (56-80) supports it via
  `FLOWERING_HEAT_RULES`. Both harvest callers omit it:
  `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (1447-1457) and
  `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (1034-1045). The stand persists
  `floweringHotDays` (`src/farmbench/engine/crop-kill-gates.ts`, `agronomy.ts:1973`,
  `crop-zones.ts:835-837`).
- **Caller chain.** hot bloom → `evaluateCropKillGates` → `floweringHotDays` on stand →
  harvest overlay (not passed) → `flowerHarvestGrade` (heatLossPct 0).
- **Persisted before → after.** Before: stand `floweringHotDays: 5`, `cumulativeQuality` ~1.
  After harvest: lot grade `florist_a` (stress 100). With the term wired: heatLossPct = 3 % × 5 =
  15 → stress 85 → `florist_b`.
- **Ledger/NAV effect.** The lot and its postings are over-graded by one rung in this example;
  NAV overstates by the grade haircut difference (8 %) until sale.
- **Evidence class.** source-verified.
- **Exact fix.** Add `floweringHotDays` to the stand fields `harvestQualityOverlay` reads and pass
  `floweringHotDays: input.stand.floweringHotDays ?? 0` into `evaluateFlowerQuality` in the flower
  branch (920-932).
- **Positive regression.** Harvest with 5 persisted hot days → grade `florist_b` (or lower), value
  factor 0.92, and the same grade in the lot and the harvest summary.
- **Negative regression.** Harvest with 0 hot days → grade unchanged vs. today; non-flower crops
  unchanged (the branch is flower-only).

## F6 (Medium) — `sclerotinia` host-group pressure is not consumed at flower harvest

- **Where.** `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (1652-1677)
  includes `sunflower_flowers: 'sclerotinia'` and is read by `#rotationPathogenPressure` (1722)
  at planting; `#sclerotiniaTimingGrade` (2092) is consumed only for `dry_bean`/`sunflower` at
  lines 1160-1175. No flower path passes `sclerotiniaPressure` or `sprayedProtectant`.
- **Caller chain.** Prior `sunflower`/`dry_bean` season → `refinedRotationQualityFactor`
  (planting fitness) only; harvest overlay for flowers never reads the pressure.
- **Persisted before → after.** Field history `[dry_bean Y0]`; plant `sunflower_flowers` Y1.
  Before: flower lot grade derives from cumulativeQuality/infection only, no sclerotinia
  timing factor. The planting factor is lower but there is no harvest disease discount and no
  protectant decision.
- **Ledger/NAV effect.** No harvest-stage grade ceiling or value discount; the protectant spray
  has no flower payoff, so its cost is pure loss if bought.
- **Evidence class.** source-verified.
- **Exact fix.** In the flower branch of `harvestQualityOverlay`, compute
  `rotationPathogenPressure(input.field.fieldHistory, input.cropId)` and apply
  `sclerotiniaTimingGrade({ sprayedProtectant, diseasePressure })` through one documented
  mapping to the florist ladder (e.g., multiply `valueFactor` and map `US No. 2 → florist_b`,
  `sample → cull`). Alternatively document explicitly that the host group is planting-only and
  remove the harvest claim.
- **Positive regression.** Rotate after a high-pressure `dry_bean` season, no protectant →
  flower valueFactor < 1 and grade no better than `florist_b`; with a timely protectant →
  valueFactor ≥ 0.9.
- **Negative regression.** Clean history → valueFactor exactly 1 and grade unchanged; the
  oilseed `sunflower` path keeps its existing `US No. 2`/`sample` labels (no flower alias).

## F7 (Medium) — A culled settlement remainder keeps its premium book value in NAV

- **Where.** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (583-613) rewrites
  a partially taken lot's leftover to `grade: 'cull'` and `flowerQuality.grade: 'cull'` without
  changing `valueCents`; `src/farmbench/engine/scoring.ts#rawNavSums` (771-775) sums
  `lot.valueCents` into NAV.
- **Caller chain.** `settle_florist_demand` → `settleFloristDemand` → leftover cull lot →
  `computeNav` (NAV) / `flowerEnterpriseBudget` (cull share).
- **Persisted before → after.** Before: lot 1,000 bunches, `florist_a`, `valueCents` 675,000
  (675/bunch). Settle 300 → after: 700 bunches, grade `cull`, `valueCents` still 675,000. The
  cull quote is about 126/bunch, so the true value is ~88,200: NAV overstates by ~586,800
  cents until sale/disposal.
- **Ledger/NAV effect.** No ledger entry; a pure NAV overstatement of the culled remainder.
- **Evidence class.** source-verified; the cull remainder itself is pinned by
  `tests/flower-demand.test.ts` ("settlement sells within cap, culls unsold supply").
- **Exact fix.** When the leftover is relabelled `cull`, re-price it with
  `settledLotPriceCents` at the cull grade (or scale `valueCents` by the grade-haircut ratio) so
  the lot's book value matches the persisted grade; record the write-down in the settlement data.
- **Positive regression.** Settle a 300-bunch lot with a 300 cap → no leftover, no write-down,
  NAV unchanged beyond the cash sale.
- **Negative regression.** Settle a 1,000-bunch lot with a 300 cap → leftover 700 cull valued at
  the cull quote; NAV drops by the difference exactly once, and a later `flower_cull` sale realizes
  the same basis.

## F8 (Medium) — The flower cooler is valued twice in NAV

- **Where.** `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure` (578-642)
  adds both a `StructureState` with `fullResaleValueCents: 500_000` and an infrastructure asset
  of kind `flower_cooler`. `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents`
  (27-40) prices that asset at `infrastructureRegistrationCostCents('flower_cooler')` =
  `FLOWER_COOLER_CAPITAL_CENTS` 400,000 × condition. `src/farmbench/engine/scoring.ts#rawNavSums`
  (788-796) adds the structure basis and the infrastructure sub-bucket into the same
  `structures` sum.
- **Caller chain.** `build_structure {structureKind: 'flower_cooler'}` →
  `buildFlowerCoolerStructure` → NAV.
- **Persisted before → after.** Before: no cooler, structures NAV 0, cash C. After: cash
  C−400,000, ledger structures +400,000, one structure row (basis 500,000), one asset row
  (basis 400,000). `rawNavSums.structures` = 900,000: a 400,000 outlay raises NAV by 500,000.
- **Ledger/NAV effect.** +500,000 cents of paper NAV from one build (bounded once because the
  duplicate id is refused).
- **Evidence class.** source-verified.
- **Exact fix.** Exclude a structure-linked asset from `infrastructureAssetNavValueCents` (dedupe
  by `structure.infrastructureAssetId`) or set the structure basis to the asset's residual so one
  physical cooler has one NAV basis.
- **Positive regression.** Build once → NAV delta equals exactly one published basis (400,000
  book or 500,000 resale), not 900,000; the `get_nav_breakdown` audit sub-bucket and structures
  total still reconcile.
- **Negative regression.** Sell the structure → NAV returns to the pre-build basis with no residual asset value; a failed cooler writes down once, not twice.

## F9 (Medium) — No unharvested carry-over marker for `sunflower_flowers` (and the planting-row writer is dead)

- **Where.** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (689-693) lists
  only pumpkin and dry_bean; `#unharvestedCarryoverFitnessFactor` (745) prices 0.06 per marker,
  floor 0.82. `#withPlantingHistoryQuality` (663) has no caller in `src/` (grep), so the
  "planting row without a yield" that the marker reads is not written by current code for any
  crop.
- **Caller chain.** Plant → no history row; rollover → `unharvestedHistoryMarkers` reads
  nothing; next plant → `applyPlantCompletion` → `unharvestedCarryoverFitnessFactor` returns 1.
- **Persisted before → after.** Before: `sunflower_flowers` planted year 0 and never cut;
  `fieldHistory` unchanged. After rollover and replant: no marker, fitness 1. After the fix:
  marker `unharvested_sunflower_flowers` present and fitness 0.94.
- **Ledger/NAV effect.** The successor stand's yield potential is not haircut; a missed season is
  free for this crop.
- **Evidence class.** source-verified.
- **Exact fix.** Add `sunflower_flowers: 'unharvested_sunflower_flowers'` to the marker table and
  write the planting row at plant completion (restore a caller of
  `withPlantingHistoryQuality` or write the row directly in `applyPlantCompletion`), keeping one
  row per crop-year.
- **Positive regression.** Plant, cut at least once, roll over, replant → fitness 1, no marker.
- **Negative regression.** Plant, never cut, roll over, replant → marker present and fitness
  0.94 (bounded); the rotation factor also sees the prior year.

## F10 (Low) — No hive-shortfall or cut-window-closing alert

- **Where.** `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` (3451-3482)
  computes `flowering`, `effectiveHiveCount`, `foragingIds` and `sprayedAtBloom`, then emits only
  the bloom-spray risk. No alert reads the gap to `acres × requiredHivesPerAcre`
  (`src/farmbench/engine/bees.ts#requiredHivesPerAcre` 642, `#pollinationFactor` 688). No alert
  reads the closing date of `flowerCutting.windows` (`flower-contract.ts#flowerCutWindowAllows`).
- **Caller chain.** `get_field_status`/observation → `fieldDecisionProjection`; the agent sees
  `pollinationPct` in `harvestExplainView` but no actionable shortfall.
- **Persisted before → after.** No state change; a missing alert only. At flowering with 0 hives
  on 1 ac the factor is 0.925 versus 1.075 at full coverage.
- **Ledger/NAV effect.** Indirect: the agent cannot see the paid hive opportunity or the closing window in time.
- **Evidence class.** source-verified.
- **Exact fix.** Emit `crop:pollination_shortfall:<field>` when flowering and
  `effectiveHives < acres × requiredHivesPerAcre`, with `enablingTool: manage_bees` and the yield
  factor; emit a `flower_cut_window:<field>:<window>` deadline alert with the window end day and
  `enablingTool: harvest_field` in the last N days.
- **Positive regression.** Hive placed → no shortfall alert; cut window open with days remaining → deadline alert present.
- **Negative regression.** No hive at bloom → shortfall alert with the factor; outside the window → no cut-window alert.

## F11 (Low) — The annual cut allowance renews at the year boundary on a one-year stand

- **Where.** `src/farmbench/engine/crop-completion.ts#advanceCropStandTick` (1880-1895) resets
  `flowerCutting` to the next year at day 365 Night; only perennial valuation stands expire
  (1871-1879). `sunflower_flowers.json` declares `stand_life_years: 1`, enforced by
  `src/farmbench/catalog/crops.ts#assertFlowerCropContract` (161). The renewal is documented in
  `lat.md/flowers.md` and `lat.md/phenology`.
- **Caller chain.** Day 365 Night agronomy tick → reset; a surviving stand can cut again next season.
- **Persisted before → after.** Before: stand year 0 with 1 cut used, `cycleStartYearIndex 0`.
  After: `cutsThisYear 0`, `cycleStartYearIndex 1`; up to 3 more cuts without replanting.
- **Ledger/NAV effect.** A second season of yield from one planting (and one seed cost) if the
  stand survives winter (frost-protected or a warm regime).
- **Evidence class.** source-verified; committed-artifact design doc says renewal is intended.
- **Exact fix.** Either clear annual flower stands at day 365 (mirroring the perennial expiry) because the catalog declares one stand life year, or raise `stand_life_years`/document the multi-season allowance and gate the renewal on remaining stand life. Do not leave the catalog and the reset disagreeing.
- **Positive regression.** If multi-season is intended: a stand with 2 cuts used in year 0 can cut in year 1 and the data reports `standLifeYears > 1`.
- **Negative regression.** With a cleared stand: day 366 has no `cropStand` and `harvest_field` returns `NO_CROP` until replanting.

## F12 (Low) — No irrigation-window peak weight for `sunflower_flowers`

- **Where.** `src/farmbench/engine/water-rights.ts#IRRIGATION_STAGE_WEIGHTS` (911-924) has no
  flower rows; `#irrigationStageWeight` (931) returns 1 at `flowering`.
  `sunflower_flowers.json#water_sensitivity_peak` is `flowering`, and
  `yield.ts#WATER_STRESS_KY.sunflower_flowers.flowering` is 1.25.
- **Caller chain.** `get_field_status`/irrigation advice → `irrigationWindowAdvice`.
- **Persisted before → after.** No state change; readout `inPeakWindow: false` at the declared peak.
- **Ledger/NAV effect.** Indirect: irrigation may be aimed outside the peak by the readout.
- **Evidence class.** source-verified.
- **Exact fix.** Add `'sunflower_flowers:flowering': 1.25` (and a cut_flowers row) to
  `IRRIGATION_STAGE_WEIGHTS`.
- **Positive regression.** `irrigationWindowAdvice('sunflower_flowers','flowering')` → weight 1.25, `inPeakWindow` true, peakStages `['flowering']`.
- **Negative regression.** A crop without a row keeps weight 1 (or 0.7 seedling), unchanged.

## F13 (Low) — `flowerDemandRolloverSnapshot` is a helper with no caller

- **Where.** `src/farmbench/engine/flower-enterprise.ts#flowerDemandRolloverSnapshot` (765-790)
  is exported but has no caller in `src/` (grep). Persistence of demand history is plain state retention.
- **Caller chain.** None.
- **Persisted before → after.** No state change; the snapshot is a read.
- **Ledger/NAV effect.** None.
- **Evidence class.** source-verified.
- **Exact fix.** Call it from the year-boundary/rollover assertion (e.g., alongside
  `assertFlowerCutRolloverReplay`) and assert `settlementCount`, sorted `settlementKeys` and
  `culledBunches` equal the persisted records; or remove the claim that it preserves history.
- **Positive regression.** Clean rollover → the assertion passes and the snapshot matches the persisted settlements.
- **Negative regression.** Tamper one settlement key or culled total → the rollover assertion throws instead of silently resetting.
