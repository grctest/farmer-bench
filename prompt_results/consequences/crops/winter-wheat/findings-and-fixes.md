# Findings and fixes — winter wheat

Evidence grade: **source-verified** (no runtime probe in this pass). Severity
uses the shared consequence contract (Critical / High / Medium / Low). Every
fix names the exact file/symbol and a paired positive/negative regression with
state, ledger and NAV assertions.

## Resolved since prior audit

The prior pass (`prompt_results/consequences/crops/winter-wheat/`, re-derived
2026-12-28) recorded seven findings. Re-checking the current tree on 2026-12-29,
**all seven are still open**; none was resolved in the intervening changes.

| Prior id | Prior title | Current status | Implementing symbol (unchanged / gap) |
|---|---|---|---|
| F1 | Year-offset harvest window pinned to absolute year 1 | **Still open** | `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock` still sets `startOrdinal = 365 + window.startDay`, `endOrdinal = window.endDay`; `catalog/crops.ts#cropCalendarWindow` offsets only `endDay`. |
| F2 | Feekes 10.5.1 head-spray protection unreachable | **Still open** | `crop-completion-harvest.ts` / `crop-zone-commit.ts` `headingOrdinal = stand.plantingYear * 365 + stand.predictedFloweringDay`; `phenology.ts#predictedFloweringDayFor` still same-year constant-GDD. |
| F3 | Whole-field wheat harvest never stamps `donRiskPct` | **Still open** | `crop-completion-harvest.ts` still sets `donRiskPct` only inside `if (crop.id === 'barley')`; `crop-zone-commit.ts` sets it for both. |
| F4 | No winter-wheat fungicide/Feekes window alert | **Still open** | `engine/pests.ts#CROP_SPRAY_WINDOWS` has `dry_bean`, `sunflower`, `barley`, `potato`; no `winter_wheat`. |
| F5 | No Night alerts for vernalization hold, winterkill or sprout risk | **Still open** | `engine/observe-alerts.ts` has no wheat/vernalization/winterkill/sprout rule. |
| F6 | Unharvested wheat leaves no rotation/carry-over memory | **Still open** | `engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` has only `pumpkin` and `dry_bean`. |
| F7 | Winter wheat always treated as fully hardened | **Still open** | `engine/crop-kill-gates.ts#frostKillGate` passes `winterWheat: input.cropId === 'winter_wheat'` to `timing-curves.ts#frostKillFactor`. |

The pass that preceded the prior audit was a static-anchor stub and recorded no
consequence findings; there is no earlier consequence finding to inherit.

## Findings (severity-ranked)

### F1 — High — Year-offset harvest window is pinned to absolute year 1 (second season unharvestable)

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock`
  (`const startOrdinal = yearOffset >= 1 ? 365 + window.startDay : window.startDay; const endOrdinal = window.endDay;`)
  and `src/farmbench/catalog/crops.ts#cropCalendarWindow` (offsets only
  `endDay` by `yearOffset * DAYS_PER_CROP_YEAR`).
- Caller chain: `harvest_field` / `harvestGateOutcome` /
  `createHarvestWorkOrder` (`registry-work-order-harvest.ts`) and the zoned
  harvest path → `harvestWindowBlock`.
- Reachability: a winter wheat planted in crop year 0 (first season) harvests
  in year 1 at absolute days 492–507 and is reachable in a 730-day run. A
  **second** season planted in year 1 needs absolute days 857–872 in year 2
  and is refused forever; the defect is latent at 730 days and live at ≥1,095
  days.
- Immediate effect: `field.cropStand` is created normally; the stand grows
  through year 2.
- Persisted failure: `harvestWindowBlock` compares
  `absoluteDay = state.clock.yearIndex * 365 + state.clock.day` (about 857–872
  in year 2) against the fixed `[492, 507]` range and returns
  `OUTSIDE_HARVEST_WINDOW` for every harvest attempt. The stand can never be
  harvested in its real window; no grain or straw lot can exist for that second
  season. The same error affects any `year_offset >= 1` crop planted in a later
  year, and `endOrdinal` is wrong for `yearOffset >= 2` because
  `cropCalendarWindow` only offsets `endDay`.
- Ledger/NAV effect: the growing stand is marked in NAV through
  `growingCropValueCents` for an extra year but can never be converted to
  realized grain; the economic schedule is permanently blocked.
- Persisted before/after: before the year-2 harvest attempt the field holds a
  mature `winter_wheat` stand and no year-2 lot; after the refusal, state,
  inventory, ledger and cash are unchanged. Expected-after a fix: the stand
  clears, one grain lot and one straw lot exist, one harvest ledger set posts.
- Fix: resolve the window against the stand's planting year, not absolute year 1.
  In `harvestWindowBlock`, read the stand
  (`const stand = state.fields.find(f => f.id === fieldId)?.cropStand`) and
  compute `const harvestYear = (stand?.plantingYear ?? Math.max(0, state.clock.yearIndex - yearOffset)) + yearOffset;`
  then `startOrdinal = harvestYear * 365 + (window.startDay % 365)` and
  `endOrdinal = harvestYear * 365 + (window.endDay % 365)` (same one-based
  `yearIndex * 365 + day` convention as `absoluteDay`). For a year-0 planting
  this yields 492–507; for a year-1 planting, 857–872. Keep
  `cropCalendarWindow` as the date authority so the offsets live in one place.
- Positive regression: with a year-1 planting and a year-2 clock day inside the
  corrected window, `harvest_field` returns OK, completion mints exactly one
  `winter_wheat` lot and one `straw-bedding` lot, posts one harvest ledger set,
  and `computeNav` moves from standing-crop value to inventory value once.
- Negative regression: the same year-1 planting on a clock day outside the year-2
  window (e.g. absolute day 500, the old hard-coded window) must still return
  `OUTSIDE_HARVEST_WINDOW` with zero new lots, zero ledger postings and unchanged
  cash/NAV.

### F2 — High — Feekes 10.5.1 head-spray protection is unreachable for winter wheat

- Evidence: **source-verified**.
- Location:
  `src/farmbench/engine/crop-completion-harvest.ts` (the `headingOrdinal:
  stand.plantingYear * 365 + stand.predictedFloweringDay` argument to
  `fungicideSprayedAtHead`), `src/farmbench/engine/crop-zone-commit.ts` (same
  argument in `applyZoneDECommit`), and the target comparison in
  `src/farmbench/engine/crop-completion.ts#fungicideSprayedAtHead` (±7 days,
  `HEAD_SPRAY_WINDOW_DAYS`). Projection in
  `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` and
  `#createCropStand`.
- Caller chain: `harvest_field` → `applyHarvestCompletion` →
  `completedHarvestSprays` → `fungicideSprayedAtHead`; the zoned path
  `applyZoneDECommit` uses the same helper.
- Mechanism: `predictedFloweringDay` is computed as
  `plantingDay + round(0.6 * gddTarget / 12)`. For `winter_wheat` planted Sep 1
  (crop-year `plantingDay` 185, `gddTarget` 1650) that is
  `185 + round(990 / 12) = 185 + 83 = 268` — a year-0 crop-year day, not the
  following summer, and the constant 12 GDD/day ignores the zero-GDD winter and
  vernalization gating. `completedHarvestSprays` stores absolute
  `completedOrdinal = applied.yearIndex * 365 + applied.day`, while the head
  ordinal is `0 * 365 + 268 = 268`. A genuine head-stage spray in year 1
  (absolute ordinal roughly 500–650) is never within ±7 days, so
  `sprayedAtHead` is always false for winter wheat. The head-spray protection
  (`fusariumTimingAdjustment` premium/grade and lower disease grade) cannot be
  earned.
- Secondary effect: `get_field_status` publishes the same wrong
  `predictedFloweringDay` (and `projectedAnthesisDayPercentiles`), misleading the
  agent about the Feekes window.
- Persisted before/after: the work order persists
  `growthStageAtApplication='flowering'` and an absolute `completedOrdinal` in
  year 1, while the stand's `predictedFloweringDay` field remains the year-0
  value; `sprayedAtHead` stays false and the lot carries no premium. Fixing the
  ordinal makes the same persisted spray eligible.
- Fix: derive the heading ordinal from the stand's own persisted flowering
  crossing, not the planting-day projection. Replay `stand.qualityHistory`
  (accumulate `growthGdd`) and take the first record where cumulative GDD
  reaches `gddTarget * STAGE_GDD_FRACTIONS.flowering`; its
  `yearIndex * 365 + day` is the true heading ordinal. Use that in
  `applyHarvestCompletion` and `applyZoneDECommit` for
  `fungicideSprayedAtHead`. Recompute the advisory `predictedFloweringDay` from
  the stand's actual history (or at least the harvest year) and return it as a
  harvest-year run day so `get_field_status` stops publishing a pre-winter date.
- Positive regression: run a wet head-emergence winter-wheat stand with an
  unsprayed control and a spray completed while `stage === 'flowering'` within
  ±7 days of the persisted flowering crossing; the sprayed lot must have
  `sprayedAtHead = true`, the premium/lower disease grade from
  `fusariumTimingAdjustment`, and a higher settled price than the control.
- Negative regression: a fungicide completed outside the ±7-day window (or while
  `stage !== 'flowering'`) must leave `sprayedAtHead = false` and must not
  change the disease grade; no caller-supplied `growthStageAtApplication` can
  bypass the stage check.

### F3 — Medium — Whole-field winter-wheat harvest never stamps `donRiskPct`

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/crop-completion-harvest.ts` inside the
  `crop.id === 'winter_wheat' || crop.id === 'barley'` branch: `donRiskPct =
  Math.round(diseasePressure * 100)` is nested inside `if (crop.id === 'barley')`
  (as is `fusariumRejected`). The zoned path
  `src/farmbench/engine/crop-zone-commit.ts` sets
  `donRiskPct = diseasePressure > 0 ? Math.round(diseasePressure * 100) : undefined`
  for both crops.
- Caller chain: `harvest_field` → `applyHarvestCompletion` (whole-field) vs
  zoned `applyZoneDECommit` → `lot.donRiskPct` → `settledLotPriceCents` /
  `settlementGradeCapForLot` / `drying.ts#mycotoxinRiskIndex`.
- Persisted effect: a whole-field winter-wheat lot with `diseasePressure >= 0.5`
  gets `grade = 'sample'`, but `donRiskPct` is absent. The zoned lot has both.
  Downstream, `settlementGradeCapForLot` (`crop-quality.ts`) and
  `mycotoxinRiskIndex`/`donAdjustedMycotoxinRisk` cannot see the field DON
  signal, and `cropQualityRefusal` has no `winter_wheat` branch. The two harvest
  paths therefore disagree on the "same truth" for sale, storage and mycotoxin
  risk.
- Ledger/NAV effect: the lot may price as a sample grade rather than triggering
  the DON grade cap / refusal that the zoned path would apply; storage risk and
  refusal outcomes diverge.
- Persisted before/after: before harvest there is no lot; after harvest the
  whole-field lot has `grade='sample'` but no `donRiskPct` (the zoned lot has
  both). Expected-after a fix: both paths persist `donRiskPct` and settle
  identically.
- Fix: lift `donRiskPct` out of the barley-only guard in
  `applyHarvestCompletion` so it is set for both `winter_wheat` and `barley`
  whenever `diseasePressure > 0`, matching `crop-zone-commit.ts`. Decide and
  document the winter-wheat refusal policy explicitly (sample ceiling only, or
  a `winter_wheat` branch in `cropQualityRefusal` like barley) rather than
  leaving the two paths divergent.
- Positive regression: a whole-field unsprayed wet-head wheat lot must persist
  `donRiskPct = round(diseasePressure * 100)`, and settlement at spot, contract,
  donation and feed must return the same `grade`/`mycotoxinRisk` as the
  equivalent zoned lot.
- Negative regression: a dry-head lot (diseasePressure 0) must have no
  `donRiskPct`; a caller-supplied `donRiskPct`/`grade` argument must be echoed
  in `ignoredArgs` and must not change the lot or price.

### F4 — Medium — No winter-wheat fungicide/Feekes window alert

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` contains
  `dry_bean`, `sunflower`, `barley` and `potato` but no `winter_wheat`;
  `cropSprayWindowAlert` returns `null` for a crop without a rule.
- Caller chain: `observe-alerts.ts` (calls `cropSprayWindowAlert` with
  `floweringDay: stand.predictedFloweringDay`) → `cropSprayWindowFor`; field
  status has no spray-window rule for wheat.
- Effect: the agent gets no Feekes 10.5.1 window alert for winter wheat. The only
  related live alert is the generic `crop:infection:<field>` at
  `infectionPressure >= 0.5`, which does not name Fusarium, the head window or a
  deadline. The prompt's earliest-actionable wet-head alert is therefore missing.
- Persisted before/after: before the window there is no alert entry; during the
  wet window `state.notices` contains no wheat spray alert (only possible
  `crop:infection`), and after the window no deadline notice exists. Expected
  after fix: one de-duplicated alert with `deadlineDay` and
  `enablingTool='spray_field'`.
- Fix: add a `winter_wheat` rule to `CROP_SPRAY_WINDOWS` with
  `profileId: 'fusarium_head_blight'`, `enablingTool: 'spray_field'`,
  `startsBeforeFloweringDays: 7`, `endsAfterFloweringDays: 7`, and
  `actionPressure: PEST_PROFILES['fusarium_head_blight'].actionThreshold`
  (0.16). Pass the corrected harvest-year flowering ordinal from F2 into
  `cropSprayWindowAlert`.
- Positive regression: inside the 14-day window around the corrected flowering
  ordinal with `infectionPressure` above the threshold, the observation emits a
  spray-window alert whose `deadlineDay` is the window close and whose
  `enablingTool` is `spray_field`.
- Negative regression: outside the window or with pressure below the threshold
  no spray-window alert may be emitted; a crop with no rule (e.g. `oats`) must
  return null.

### F5 — Medium — No Night alerts for vernalization hold, winterkill or sprout risk

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/observe-alerts.ts` has no winter-wheat or
  vernalization/chill/sprout/winterkill alert; `observe-views.ts`
  (`vernalizationReadout`, `stageHold`, `sproutRiskPct`) and
  `observability.ts` publish the data only through `get_field_status`.
- Caller chain: `runTick` → `createObservationSystem` → `buildAlerts`
  (`observe-alerts.ts`); no alert node consumes `stageHoldForStand` or
  `sproutDamagePctForHarvest`.
- Effect: a stalled/held stand or a wet-head sprout risk is observable only if
  the agent happens to call `get_field_status`; no nightly notice names the
  condition, its severity, the field id or the enabling tool. (Flowering heat,
  standing shatter and generic infection alerts do exist; see gate 6.)
- Persisted before/after: before the risk the notice list has no id; while the
  risk is active the same is true, and only `get_field_status` reflects it.
  Expected after fix: `state.notices` gains one id per active risk with the
  enabling tool and (where relevant) a deadline.
- Fix: add bounded alerts in `observe-alerts.ts`:
  - a `stageHold` alert keyed to `stageHoldForStand` with
    `enablingTool: 'get_field_status'`;
  - a winterkill/frost alert on `gradedFrostFactor < 1` for a winter-wheat
    stand in the cold season;
  - a sprout-risk alert on `sproutDamagePctForHarvest` above a published
    threshold with `enablingTool: 'manage_harvest'` (or `harvest_field`).
  Use de-duplicated ids and a deadline where a harvest window exists.
- Positive regression: a stand with `vernalizationHours < 600` and enough GDD to
  reach flowering must emit a hold alert whose data contains the shortfall and
  `enablingTool: 'get_field_status'`; a wet stand above the sprout threshold
  must emit a sprout alert whose enabling tool resolves in the harvest window.
- Negative regression: a satisfied, sound stand with no sprout risk must emit
  none of these alerts; repeated nights must not duplicate the same alert id.

### F6 — Low — An unharvested winter wheat leaves no rotation/carry-over memory

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`
  (only `pumpkin` and `dry_bean`); `writeCarryOverFieldMarker` →
  `withUnharvestedCarryoverMarker` is a no-op for `winter_wheat`; planted wheat
  only enters `fieldHistory` at harvest.
- Caller chain: `advanceCropWorkOrderCompletion` / `advanceCropStandTick` day-365
  Night → `writeCarryOverFieldMarker` → `withUnharvestedCarryoverMarker` →
  `unharvestedCarryoverFitnessFactor`; wheat never enters the chain.
- Effect: a winter wheat stand that fails or is abandoned without harvest never
  appears in `fieldHistory`, so `rotationPathogenPressure` /
  `unharvestedCarryoverFitnessFactor` cannot price the stubble/pathogen legacy
  for a following small-grain (host group `sorghum_small_grain`) or other
  successor. The normal year-0 stand is in the ground at Day 365, so adding
  `winter_wheat` to the marker map naively would falsely mark it unharvested.
- Persisted before/after: after planting and after a failed/unharvested year,
  `field.fieldHistory` contains no winter-wheat row; the next crop sees no
  rotation penalty. Expected after fix: a yielded row replaces the planting row
  on harvest, and a window-close marker survives an unharvested year.
- Fix (design-level, sequence): record a winter-wheat planting-year history row
  at plant time (or a dedicated pending-wheat row), and only convert it to an
  unharvested carry-over marker after the harvest window closes with no yielded
  row; leave the current Day-365 no-op in place until that window-close writer
  exists.
- Positive regression: a year-1 winter wheat planted then left past the harvest
  window must leave a marker that reduces the next same-host small grain's
  planting fitness by the bounded penalty; an unharvested year-0 stand must not
  lose its normal harvestability.
- Negative regression: a normally harvested winter wheat must clear the marker
  and return `unharvestedCarryoverFitnessFactor` exactly 1 for a non-host
  successor.

### F7 — Low — Winter wheat is always treated as fully hardened in the frost kill gate

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/crop-kill-gates.ts#frostKillGate` passes
  `winterWheat: input.cropId === 'winter_wheat'` directly to
  `frostKillFactor(..., hardened)` (`timing-curves.ts`), which uses slope 12 °C
  for hardened tissue vs 2.2 °C for tender. There is no stage/date hardening
  state; a late autumn stand that has not acclimated gets the full hardened
  slope.
- Caller chain: `createAgronomySystem` → `evaluateCropKillGates` →
  `frostKillGate` → `frostKillFactor`.
- Effect: a hard early freeze before dormancy only partially thins the stand (a
  kill requires about -17 °C, the -5 threshold minus the full 12 °C ramp),
  understating the prompt's "frost after late planting" winterkill exposure.
- Persisted before/after: the stand has no hardening field; after the night the
  only change is `gradedFrostFactor`/`cumulativeQuality` (or failed stage).
  Expected after fix: an explicitly unhardened stand loses more at the same
  temperature while a hardened stand is unchanged.
- Fix: derive `hardened` from persisted stand state (e.g. a `hardened` flag
  stamped after a cold-acclimation window, or a stage/date-aware threshold),
  without changing the published `FROST_CROP_HARDINESS_C` table.
- Positive regression: an unhardened late-autumn winter-wheat stand at a
  freezing night must show a larger `gradedFrostFactor` loss than a hardened
  mid-winter stand at the same temperature.
- Negative regression: a hardened winter stand above -5 °C must keep factor 1;
  no change to other crops' hardiness thresholds.

## Non-findings recorded as verified

- `harvestToInventory` is the single lot-mint choke point; a failed stand has
  `stage === 'failed'` and `createHarvestWorkOrder` returns `CROP_FAILED`;
  `applyHarvestCompletion` refuses a non-mature stand. No phantom grain or
  straw lot path was found.
- `straw-bedding` lot minting is one-for-one with `recoveredStrawKg > 0` from
  `straw_yielding` and is appended once by `postHarvestLedger`; no double-count
  path was found.
- `settledLotPriceCents` reads lot-carried grade/moisture/DON/germination,
  ignores caller grade/price keys (`LOT_OUTLET_OVERRIDE_KEYS`), and feeds every
  outlet.
- Day-365 rollover does not clear stands, chill hours, seedbank, compaction,
  pathogen pressure, lots or ledger (see verification.md).
- The 730-day horizon guard (`HARVEST_HORIZON_REQUIREMENTS.winter_wheat = 730`)
  and the year-1 window refusal are live and unit-pinned.
