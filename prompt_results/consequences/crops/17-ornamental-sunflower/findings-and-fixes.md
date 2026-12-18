# Findings and fixes — ornamental sunflower (`sunflower_flowers`)

All findings are **source-verified** against current `src/farmbench/**`; none is runtime-probed.
Severity scale (shared consequence contract): **Critical** = wrong settlement, minted value,
double post or corrupted persisted truth; **High** = a required consequence gate is bypassed or a
large value/quality leak is reachable; **Medium** = an incomplete seam with bounded economic,
persistence or observability effect; **Low** = observability/documentation gap with no direct
value leak. No Critical finding was confirmed: cash/revenue once-keys hold throughout.

Counts: **High 3 (F1, F2, F8) · Medium 7 (F3, F4, F5, F6, F7, F9, F11) · Low 4 (F10, F12, F13, F14)**.

## Resolved since prior audit

The last source commit touching the relevant symbols is `4c62961e3` (2026-12-16), which predates
the prior report files (2026-12-18); the intervening work wrote report markdown only. Therefore
**no prior finding was resolved by a source change**, and every prior finding below is re-verified
as still open with current anchors. Historical-only corrections and current status:

- **Prior F1 (High, unheld lots decay at cooler setpoints / capacity never gates sale) → still open (F1).** Current
  `crop-quality.ts#advanceStoredCropQuality:1296-1333` still forwards harvest-stamped
  `holdingTempC/holdingRhPct` when `storageStructureId` is undefined; `flower-quality.ts#advanceFlowerQuality:160-169`
  still treats any numeric temperature as `mode:'cooler'`. `applyFlowerHarvestCompletion:1542-1549` still stamps
  setpoints without linking the cooler.
- **Prior F2 (High, zoned cut bypass) → still open (F2).** `crop-zone-commit.ts` still has no
  `flowerCoolingGate` symbol; `crop-zones.ts#harvestZone:1339-1349` still omits setpoints/structure.
- **Prior F3 (Medium, florist settlement no cooling gate) → still open (F3).** `flower-enterprise.ts#settleFloristDemand:470-671`
  still has no `flowerCoolingGate` call (it only consults `flowerLotHoldingFailed`).
- **Prior F4 (Medium, `hold_flowers` hint resolves to `hold_produce`) → still open (F4).** `enabling-tool-aliases.ts:5`
  still maps `hold_flowers: 'hold_produce'`; `observe-alerts.ts:2675-2676` still says "hold flowers with hold_produce".
  The live action is `manage_storage action=hold_flowers` (`storage.ts:2391`), now extended as F14.
- **Prior F5 (Medium, flowering heat never reaches grade) → still open (F5).** `crop-quality.ts#harvestQualityOverlay:920-932`
  still omits `floweringHotDays` even though `flower-quality.ts#flowerHarvestGrade:56-80` consumes it.
- **Prior F6 (Medium, sclerotinia harvest timing not consumed) → still open (F6).** `crop-quality.ts:1162-1175` still
  gates `sclerotiniaTimingGrade` to `dry_bean`/`sunflower` only.
- **Prior F7 (Medium, culled remainder keeps premium book value) → still open (F7).** `flower-enterprise.ts:583-613`
  still relabels the leftover without re-pricing `valueCents`; `scoring.ts:771-779` still sums it into NAV.
- **Prior F8 (Medium, cooler double-counted in NAV) → still open and re-ranked High (F8).** `buildFlowerCoolerStructure:617-640`
  creates both rows; `scoring.ts:788-796` adds both bases.
- **Prior F9 (Medium, no unharvested carry-over marker) → still open (F9).** `field-history.ts:689-693` still lists only
  pumpkin/dry_bean and `#withPlantingHistoryQuality:663` still has no caller.
- **Prior F10 (Low, no hive/window alert) → still open (F10).** `observe-alerts.ts#fieldDecisionProjection:3451-3482` still
  emits only bloom-spray risk.
- **Prior F11 (Low, annual cut renewal on one-year stand) → still open, re-ranked Medium (F11).** `crop-completion.ts:1883-1895`
  still renews annual flower stands while only perennials expire at `:1871-1879`.
- **Prior F12 (Low, no irrigation peak weight) → still open (F12).** `water-rights.ts#IRRIGATION_STAGE_WEIGHTS:911-924` still
  has no flower rows.
- **Prior F13 (Low, rollover snapshot has no caller) → still open (F13).** `flower-enterprise.ts#flowerDemandRolloverSnapshot:765-790`
  is still the only occurrence; `assertFlowerCutRolloverReplay` is still module-local (`crop-zones.ts:1137`).
- **Prior numeric corrections.** Earlier reports cited a 38–39 bunch demand cap and a 5,000¢
  pollination fee. Current source: `FLORIST_DEMAND_MIN_BUNCHES=120`/`MAX=480` (`flower-enterprise.ts:38-39`) and a
  calibrated 6,500–9,000¢/hive band, midpoint 7,750¢ (`calibrated-livestock.ts:515,553-554`); the catalog's
  `pollination_fee_cents_per_colony: 5000` is superseded. The prior claim that
  `flowerDemandRolloverSnapshot` is a live rollover mechanism is corrected to F13.

---

## F1 (High) — Unheld flower lots decay at cooler setpoints and cooler capacity never gates a sale

- **Where.** `crop-quality.ts#advanceStoredCropQuality:1296-1333`: with `lot.storageStructureId` undefined,
  `linkedCooler` is undefined but `holdingTemperatureC/holdingRhPct` are still forwarded from the
  harvest-stamped quality. `flower-quality.ts#advanceFlowerQuality:160-169` treats a numeric
  holding temperature as `mode:'cooler'`; 3.5 °C gives penalty 0 and 92.5 % gives penalty 0 → decay 1.0/day,
  versus `NO_COOLER_TEMPERATURE_C=24`/`NO_COOLER_RH_PCT=55` → 4.75/day. `crop-completion.ts:1542-1549`
  stamps setpoints but never sets `storageStructureId` or reserves capacity. `flowerCoolerCapacityGate`
  is called only from `storage.ts#holdFlowers:1803` and the readout alert. `flower-enterprise.ts#settleFloristDemand`
  calls `flowerLotHoldingFailed` but that returns `false` for an unheld lot (`infrastructure-assets.ts:558-559`),
  so unheld inventory settles at its persisted grade.
- **Caller chain.** `harvest_field` → `runScheduler` → `applyCropWorkOrderCompletion` →
  `crop-completion-harvest.ts:637` → `applyFlowerHarvestCompletion` (lot minted, setpoints stamped,
  no cooler link) → Night `advanceStoredCropQuality` (cooler-rate decay) → `sell_direct`/
  `settle_florist_demand` (no capacity check).
- **Persisted before → after.** Before: lot `FL-<order>`, integer `quantity` N, grade `florist_a`,
  `storageQuality {holdingTempC:3.5, holdingRhPct:92.5, storedYearIndex, storedDay, flowerQuality{remainingVaseLifeDays:9}}`,
  no `storageStructureId`; cooler load 0/2,400. After one Night: vase life ≈8, still `florist_a`, cooler load 0.
  A 1-acre three-cut season can reach the 5,400-bunch ceiling, more than twice the 2,400-bunch cooler
  capacity, yet every unheld lot prices as if cooled.
- **Ledger/NAV effect.** No holding/capacity charge attaches to the lot; NAV keeps premium book value while
  decay runs at the ideal rate. Holding is strictly dominated by never holding — the intended cold-chain
  consequence is inverted.
- **Evidence class.** source-verified.
- **Exact fix.** (1) In `advanceStoredCropQuality`, for a flower lot with `storageStructureId === undefined`,
  pass `holdingMode:'no_cooler'` and omit `holdingTemperatureC/holdingRhPct` so the 24 °C/55 % defaults apply.
  (2) In `applyFlowerHarvestCompletion`, either assign the minted lot to `cooling.structureId` and reserve its
  bunches through `flowerCoolerCapacityGate`, or refuse settlement until a successful `hold_flowers` exists.
  (3) Add a capacity/holding check to `settleFloristDemand` (see F3).
- **Positive regression.** Plant/cut 1 ac, build cooler, `manage_storage action=hold_flowers {lotId}` → OK;
  assert `storageStructureId === 'flower_cooler'`, cooler load = lot quantity, one Night reduces
  `remainingVaseLifeDays` by 1.0, `sell_direct` to `florist_direct` settles at persisted grade.
- **Negative regression.** Cut 1 ac and never hold → assert Night decay uses 4.75/day (`flower-quality.ts`
  no-cooler rate) and a 2,500-bunch lot cannot price as cooled; assert cooler load stays 0 and no
  premium sale posts without the holding link.

## F2 (High) — Zoned flower cut bypasses the whole-field cooling gate and cooler stamps

- **Where.** `crop-zone-commit.ts#applyZoneDECommit` harvest branch (`:1006-1266`) has no
  `flowerCoolingGate`/`COOLING_REQUIRED` branch; `crop-zones.ts#harvestZone:1339-1349` builds
  `flowerStorageQuality` with grade/snapshot but no `holdingTempC`/`holdingRhPct`/`storageStructureId`.
- **Caller chain.** `create_harvest_work_order` on a zoned field → `registry-work-order-harvest.ts#createZonedHarvestWorkOrder:675`
  → `applyZoneDECommit` → `harvestZone` → lot minted with no cooler requirement.
- **Persisted before → after.** Before: zoned stand at flowering, no serviceable cooler. After:
  inventory gains `L-<field>-Z-01-sunflower_flowers-Y<n>-cut1`, grade `florist_a`, no
  `storageStructureId`, no setpoints; no `COOLING_REQUIRED` notice or paused order. Night decay is
  the no-cooler rate once F1 is fixed; today it is the cooler rate without occupying capacity.
- **Ledger/NAV effect.** Zone cut labour posts per zone (correct), but no cooler requirement is priced;
  the lot settles through `settle_florist_demand` or `sell_direct` with no cold-chain step.
- **Evidence class.** source-verified.
- **Exact fix.** In the harvest branch of `applyZoneDECommit`, before `harvestZone`, call `flowerCoolingGate(next)`;
  on failure queue the order with `pausedReason: COOLING_REQUIRED`, `pausedDay/YearIndex` and a notice keyed
  by order, mirroring `crop-completion.ts:1459-1492`. Pass `cooling.holdingTempC/holdingRhPct` (and the structure
  id) into the zoned lot's `storageQuality`, and reserve capacity through `flowerCoolerCapacityGate`.
- **Positive regression.** Zoned cut with a serviceable cooler → lot has holdingTempC 3.5, holdingRhPct 92.5,
  `storageStructureId` set, `cutsThisYear+1`, one cut-labour posting per zone.
- **Negative regression.** Zoned cut with no cooler → no lot, order queued with `COOLING_REQUIRED` and
  `enablingTool: build_structure`, cooler load unchanged, cut counter unchanged.

## F3 (Medium) — `settle_florist_demand` has no cooling gate

- **Where.** `flower-enterprise.ts#settleFloristDemand:470-671` never calls `flowerCoolingGate` or
  `flowerCoolerCapacityGate`; the tool is registered in `diversification.ts:597-639` at order 136.6,
  phase M/A/E. `flowerLotHoldingFailed` only rejects a lot whose *stamped* cooler has failed; an
  unheld lot (F1/F2) passes.
- **Caller chain.** `settle_florist_demand {cropId:'sunflower_flowers'}` → `settleFloristDemand`
  → lot removal + cash/crop_sales posting.
- **Persisted before → after.** Before: a bunch lot exists with no cooler service (e.g. zoned cut, or cooler
  sold after harvest). After: lot settled, settlement row appended, cash debited and crop_sales credited —
  where `sell_direct` would return `COOLING_REQUIRED` (`market-channels.ts:799-813`).
- **Ledger/NAV effect.** Cash and crop_sales post with no cold-chain service; inventory leaves at premium grade.
- **Evidence class.** source-verified.
- **Exact fix.** At the top of `settleFloristDemand`, before the once-key is burned, call `flowerCoolingGate(state)`;
  return a refusal code `COOLING_REQUIRED` with `enablingTool: build_structure|repair_structure` and no mutation.
  Require `lot.storageStructureId` to equal the serviceable cooler id for each saleable lot, or forward the
  unheld-lot decay rule from F1 so the persisted grade already reflects warm holding.
- **Positive regression.** Build/repair the cooler and hold lots, then `settle_florist_demand` → OK, one posting,
  one settlement record.
- **Negative regression.** No cooler (or lot unheld) → `COOLING_REQUIRED` or warm-decayed grade; no posting,
  no settlement record, lot unchanged.

## F4 (Medium) — `hold_flowers` recovery hint resolves to `hold_produce`, which refuses flower lots

- **Where.** `enabling-tool-aliases.ts:5` (`hold_flowers: 'hold_produce'`); `observe-alerts.ts#flowerCoolerAlerts:2675-2676`
  message "hold flowers with hold_produce before cut" and `enablingTool: resolveEnablingTool('hold_flowers')`;
  `storage.ts#holdFlowers:1758` is an action of `manage_storage` (dispatch at `:2391`), and `hold_produce`
  (`:3126`) requires a `produce` handling profile. `flowerEnterpriseObservation.enablingTools` correctly uses
  `manage_storage action=hold_flowers` (`flower-enterprise.ts:966`), showing the intended spelling.
- **Caller chain.** `flowerCoolerAlerts` → `resolveEnablingTool('hold_flowers')` → `hold_produce` →
  `NON_PRODUCE_CROP` for `sunflower_flowers`.
- **Persisted before → after.** No state change: the tool refuses the ornamental lot; the lot keeps no
  `storageStructureId`.
- **Ledger/NAV effect.** None directly, but the intended cold-chain recovery cannot be followed from the alert.
- **Evidence class.** source-verified.
- **Exact fix.** Map `hold_flowers` to `manage_storage` and carry the action in the hint text
  (`manage_storage action=hold_flowers`), or make `hold_produce` delegate ornamental bunch lots to `holdFlowers`.
  Update `observe-alerts.ts:2675` and the `CAPACITY_EXCEEDED` hint in `diversification.ts:633` accordingly.
- **Positive regression.** `manage_storage {action:'hold_flowers', lotId}` on a sunflower lot → OK,
  `storageStructureId` set.
- **Negative regression.** `hold_produce {lotId}` on the same flower lot still refuses
  (`NON_PRODUCE_CROP`); `hold_produce` on a pumpkin lot still works.

## F5 (Medium) — Persisted flowering heat never reaches the florist grade

- **Where.** `crop-quality.ts#harvestQualityOverlay:920-932` calls `evaluateFlowerQuality` without
  `floweringHotDays`; `flower-quality.ts#flowerHarvestGrade:56-80` supports it via
  `FLOWERING_HEAT_RULES.sunflower_flowers` (threshold 32 °C, 2–4 %/day, `timing-curves.ts:666-674`).
  Both harvest callers omit the input: `crop-completion.ts:1447-1457` and `crop-zone-commit.ts:1034-1045`.
  The stand persists `floweringHotDays` via `crop-kill-gates.ts:156-188` and `agronomy.ts:1973`.
- **Caller chain.** hot bloom → `evaluateCropKillGates` → `stand.floweringHotDays` → harvest overlay
  (not passed) → `flowerHarvestGrade` (heatLossPct 0).
- **Persisted before → after.** Stand `floweringHotDays:5`, `cumulativeQuality ≈1`; current harvest →
  grade `florist_a` (stress 100). With the term wired: heatLossPct = 3 %×5 = 15 → stress 85 → `florist_b`.
- **Ledger/NAV effect.** Lot and postings over-graded by one rung; NAV overstates by the 0.08 haircut until sale.
- **Evidence class.** source-verified.
- **Exact fix.** Add `floweringHotDays: input.stand.floweringHotDays ?? 0` to the `evaluateFlowerQuality`
  call in the flower branch of `harvestQualityOverlay` (`crop-quality.ts:921-932`), and pass it from both
  harvest callers if the overlay input type does not already expose stand fields (it does).
- **Positive regression.** Harvest with 5 persisted hot days → grade `florist_b` or lower, valueFactor 0.92,
  same grade in lot and harvest summary.
- **Negative regression.** 0 hot days → grade unchanged; non-flower crops unchanged (flower-only branch).

## F6 (Medium) — `sclerotinia` host pressure is planting-only for flowers; no harvest timing grade

- **Where.** `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1664-1669` includes
  `sunflower_flowers:'sclerotinia'` shared with `sunflower`/`dry_bean`, and `#rotationPathogenPressure:1722-1740`
  prices planting fitness (`crop-quality.ts:675`). But `#sclerotiniaTimingGrade` is consumed only for
  `dry_bean`/`sunflower` at `:1162-1175`; the flower branch (`:920-959`) passes no pressure or protectant.
- **Caller chain.** prior `sunflower`/`dry_bean` → `refinedRotationQualityFactor` at planting only → no
  harvest disease discount and no protectant decision for the ornamental successor.
- **Persisted before → after.** Field history `[dry_bean Y0]`; plant `sunflower_flowers` Y1: initial quality
  lower, but lot grade derives from cumulativeQuality/infection only — no sclerotinia timing grade.
- **Ledger/NAV effect.** No harvest-grade ceiling/value discount; a protectant spray has no flower payoff.
- **Evidence class.** source-verified.
- **Exact fix.** In the flower branch of `harvestQualityOverlay`, compute
  `rotationPathogenPressure(input.field.fieldHistory, input.cropId)` and apply `sclerotiniaTimingGrade`
  through one documented mapping to the florist ladder (e.g. multiply `valueFactor` and cap grade at
  `florist_b`/`cull`), or document explicitly that the host group is planting-only and remove the
  harvest claim from the prompt contract.
- **Positive regression.** Rotate after high-pressure `dry_bean`, no protectant → valueFactor <1 and grade
  ≤`florist_b`; timely protectant → valueFactor ≥0.9.
- **Negative regression.** Clean history → valueFactor exactly 1; oilseed `sunflower` keeps its US No.2/
  sample labels (no flower alias).

## F7 (Medium) — A culled settlement remainder keeps its premium book value in NAV

- **Where.** `flower-enterprise.ts#settleFloristDemand:583-613` rewrites the leftover to `grade:'cull'` and
  `flowerQuality.grade:'cull'` without changing `valueCents`; `scoring.ts#collectRawSums:771-779` sums
  `lot.valueCents` into NAV.
- **Caller chain.** `settle_florist_demand` → leftover cull lot → `computeNav` / `flowerEnterpriseBudget`.
- **Persisted before → after.** Lot 1,000 bunches `florist_a`, `valueCents` 675,000. Settle 300 →
  700 bunches `cull`, `valueCents` still 675,000. With the published 0.65 cull haircut
  (`settledLotPriceCents` caps the book basis at the grade-adjusted quote), a cull bunch prices at
  ≈0.35 of the 900¢ reference (≈315¢), so the 700-bunch leftover is worth ≈220,500¢ and NAV
  overstates by roughly 454,500¢ until sale or disposal.
- **Ledger/NAV effect.** No ledger entry; pure NAV overstatement on the leftover.
- **Evidence class.** source-verified.
- **Exact fix.** When relabelling the leftover to `cull`, re-price it with `settledLotPriceCents` at the cull
  grade (or scale `valueCents` by the grade-haircut ratio `0.35/1.00`) and record the write-down in the
  settlement data.
- **Positive regression.** Settle a 300-bunch lot with cap 300 → no leftover, no write-down.
- **Negative regression.** Settle 1,000 with cap 300 → leftover 700 cull valued at the cull quote; NAV drops
  by the difference exactly once, and a later `flower_cull` sale realizes the same basis.

## F8 (High) — The flower cooler is valued twice in NAV

- **Where.** `infrastructure-assets.ts#buildFlowerCoolerStructure:617-640` adds a `StructureState`
  (`fullResaleValueCents: 500_000`) and an infrastructure asset (`kind:'flower_cooler'`, basis
  `infrastructureRegistrationCostCents('flower_cooler') = 400_000` at `FLOWER_COOLER_CAPITAL_CENTS`).
  `scoring-nav-helpers.ts#infrastructureAssetNavValueCents:27-40` prices the asset; `scoring.ts:788-796`
  adds structure basis and infrastructure bucket into the same `structures` sum.
- **Caller chain.** `build_structure {structureKind:'flower_cooler'}` → `buildFlowerCoolerStructure` → `computeNav`.
- **Persisted before → after.** Before: no cooler. After: cash −400,000, structures ledger +400,000, one
  structure row (500,000 basis), one asset row (400,000 basis); `rawNavSums.structures` = 900,000 — a
  400,000 outlay raises NAV by 500,000. Bounded once (duplicate id refused) but persistent.
- **Ledger/NAV effect.** +500,000¢ of paper NAV from one build; the published audit sub-bucket and total
  disagree with a single physical asset.
- **Evidence class.** source-verified.
- **Exact fix.** Exclude a structure-linked asset from `infrastructureAssetNavValueCents` (dedupe by
  `structure.infrastructureAssetId`, e.g. skip assets whose id appears in `state.structures[].infrastructureAssetId`),
  or set the structure basis to the asset's residual so one physical cooler has one NAV basis.
- **Positive regression.** Build once → NAV delta equals exactly one published basis (400,000 book or 500,000
  resale), not 900,000; `get_nav_breakdown` sub-bucket reconciles with `structures`.
- **Negative regression.** Sell the structure → NAV returns to pre-build basis with no residual asset value;
  a failed cooler writes down once, not twice.

## F9 (Medium) — No unharvested carry-over marker for `sunflower_flowers` (and the planting-row writer is dead)

- **Where.** `field-history.ts#UNHARVESTED_HISTORY_MARKERS:689-693` lists only pumpkin/dry_bean;
  `#unharvestedCarryoverFitnessFactor:745-764` prices 0.06 per marker with floor 0.82;
  `#withPlantingHistoryQuality:663` has no caller in `src/`, so the "planting row without a yield" the marker
  reads is never written by current code for any crop.
- **Caller chain.** Plant → no history row; rollover → `unharvestedHistoryMarkers` finds nothing; replant →
  `unharvestedCarryoverFitnessFactor` returns 1.
- **Persisted before → after.** `sunflower_flowers` planted Y0 and never cut → `fieldHistory` unchanged;
  after rollover and replant fitness 1. With the fix: marker `unharvested_sunflower_flowers`, fitness 0.94.
- **Ledger/NAV effect.** Successor yield potential is not haircut; a missed flower season is free.
- **Evidence class.** source-verified.
- **Exact fix.** Add `sunflower_flowers: 'unharvested_sunflower_flowers'` to the marker table and write the
  planting row at plant completion (restore a caller of `withPlantingHistoryQuality`, or write the row in
  `applyPlantCompletion`), keeping one row per crop-year so a zero-yield harvest still counts as a harvest.
- **Positive regression.** Plant, cut at least once, roll over, replant → fitness 1, no marker.
- **Negative regression.** Plant, never cut, roll over, replant → marker present and fitness 0.94 (bounded).

## F10 (Low) — No hive-shortfall or cut-window-closing alert

- **Where.** `observe-alerts.ts#fieldDecisionProjection:3451-3482` computes `flowering`,
  `effectiveHiveCount`, `foragingIds`, `sprayedAtBloom` but emits only `bloomSprayHiveRisk`. No alert reads
  `acres × requiredHivesPerAcre` (`bees.ts#requiredHivesPerAcre:642`) or the end day of
  `flowerCutting.windows` (`flower-contract.ts#flowerCutWindowAllows:113-122`).
- **Persisted before → after.** No state change; a missing alert only. At flowering with 0 hives on 1 ac the
  pollination factor is 0.925 versus 1.075 fully covered.
- **Ledger/NAV effect.** Indirect: the paid hive opportunity and closing deadline are invisible in time.
- **Evidence class.** source-verified.
- **Exact fix.** Emit `crop:pollination_shortfall:<fieldId>` when flowering and
  `effectiveHives < acres × requiredHivesPerAcre`, with `enablingTool: manage_bees` and the yield factor;
  emit `flower_cut_window:<fieldId>:<n>` deadline alerts derived from persisted `flowerCutting.windows`
  with the window-end day and `enablingTool: harvest_field`.
- **Positive regression.** Hive placed → no shortfall alert; window open with days remaining → deadline alert.
- **Negative regression.** No hive at bloom → shortfall alert with factor; outside window → no cut-window alert.

## F11 (Medium, prior Low) — Annual cut allowance renews at the year boundary on a one-year stand

- **Where.** `crop-completion.ts#advanceCropStandTick:1883-1895` resets `flowerCutting` to the next year at
  day 365 Night; only `valuation.kind === 'perennial'` stands expire (`:1871-1879`).
  `sunflower_flowers.json` declares `stand_life_years: 1`, enforced at catalog load by
  `catalog/crops.ts#assertFlowerCropContract:161-163` but not consumed at runtime. The renewal is a
  committed-artifact design choice (`lat.md/flowers.md#Repeat-cut lifecycle`), so this is a
  catalog/design disagreement, not a hidden mutation.
- **Caller chain.** Day 365 Night → reset → a surviving stand can cut again in year 1 without replanting.
- **Persisted before → after.** Stand Y0 with 1–2 cuts used, `cycleStartYearIndex 0` → after boundary
  `cutsThisYear 0`, `cycleStartYearIndex 1`; up to three more cuts from one seed.
- **Ledger/NAV effect.** A second season of yield from one planting if the stand survives winter; catalog
  stand life and runtime disagree.
- **Evidence class.** source-verified + committed-artifact.
- **Exact fix.** Either clear annual flower stands at day 365 (mirroring perennial expiry) because the catalog
  declares one stand-life year, or raise `stand_life_years`/document the multi-season allowance and gate the
  renewal on remaining stand life. Do not leave catalog and runtime disagreeing.
- **Positive regression.** If multi-season is intended: a stand with 2 cuts used in Y0 can cut in Y1 and the
  data reports `standLifeYears > 1`.
- **Negative regression.** With a cleared stand: day 366 has no `cropStand` and `harvest_field` returns
  `NO_CROP` until replanting.

## F12 (Low) — No irrigation-window peak weight for `sunflower_flowers`

- **Where.** `water-rights.ts#IRRIGATION_STAGE_WEIGHTS:911-924` has no flower rows; `#irrigationStageWeight:931-941`
  returns 1 at `flowering`. The catalog declares `water_sensitivity_peak:'flowering'` and
  `yield.ts#WATER_STRESS_KY.sunflower_flowers.flowering = 1.25` is live, so the yield consequence exists —
  only the advisory readout is neutral.
- **Persisted before → after.** No state change; `irrigationWindowAdvice` reports `inPeakWindow:false` at
  the declared peak.
- **Ledger/NAV effect.** Indirect: irrigation may be aimed outside the peak by the readout.
- **Evidence class.** source-verified.
- **Exact fix.** Add `'sunflower_flowers:flowering': 1.25` (and `'cut_flowers:flowering': 1.3`) to
  `IRRIGATION_STAGE_WEIGHTS`.
- **Positive regression.** `irrigationWindowAdvice('sunflower_flowers','flowering')` → weight 1.25,
  `inPeakWindow:true`, `peakStages:['flowering']`.
- **Negative regression.** A crop without a row keeps weight 1 (or 0.7 seedling), unchanged.

## F13 (Low) — `flowerDemandRolloverSnapshot` is a helper with no caller

- **Where.** `flower-enterprise.ts#flowerDemandRolloverSnapshot:765-790` is exported but never called in `src/`;
  `assertFlowerCutRolloverReplay` is module-local (`crop-zones.ts:1137`) and guards only zoned cut replay (`:1277`).
- **Persisted before → after.** No state change; the snapshot is a read. Tampering a settlement key or cull total
  is not detected at rollover.
- **Ledger/NAV effect.** None directly; year-boundary durability is asserted only by code inspection.
- **Evidence class.** source-verified.
- **Exact fix.** Call the snapshot from a year-boundary/rollover assertion (alongside the cut-cycle normalizer)
  and compare `settlementCount`, sorted `settlementKeys` and `culledBunches` to the persisted
  `flowerDemand.settlements`; or remove the claim that the helper preserves history.
- **Positive regression.** Clean rollover → assertion passes and snapshot matches persisted records.
- **Negative regression.** Tamper one settlement key/culled total → rollover assertion throws instead of
  silently resetting.

## F14 (Low) — Mis-hinted enabling tools on cooler, capacity, unit and settlement results

- **Where.** `observe-alerts.ts:2693-2694` (`COOLER_FULL` → `sell_product`), `:2713-2714` (`NON_BUSHEL_LOT`
  → "sell through the flower channel with sell_product"), `infrastructure-assets.ts#flowerCoolerCapacityGate:531`
  (`enablingTool:'sell_product'`), `diversification.ts:632-634` (`CAPACITY_EXCEEDED` → `hold_flowers`).
  `sell_product` settles livestock/processed goods and returns a unit-aware redirect for raw crop lots;
  `hold_flowers` is not a registered standalone tool name (the registered action is
  `manage_storage action=hold_flowers`). The canonical refusal in `flower-enterprise.ts:535-537` correctly
  uses `sell_direct`.
- **Persisted before → after.** No mutation; an agent following the hint gets a validation rejection or a
  redirect instead of the florist/cull channel.
- **Ledger/NAV effect.** Indirect: delayed recovery can extend vase-life loss.
- **Evidence class.** source-verified.
- **Exact fix.** Change the four hints to `sell_direct` (unit/capacity/cull) and
  `manage_storage action=hold_flowers` (capacity/shortfall), and route them through the existing
  `resolveEnablingTool`/`noticeEnablingTool` validation so an unregistered name fails at build time.
- **Positive regression.** `COOLER_FULL` and `NON_BUSHEL_LOT` readouts advertise `sell_direct`; following it
  settles a `florist_direct` lot.
- **Negative regression.** `sell_product` on the same raw flower lot still returns the unit-aware redirect
  rather than silently settling; no hint resolves to an unregistered tool name.
