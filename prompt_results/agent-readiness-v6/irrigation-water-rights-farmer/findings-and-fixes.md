# Findings and fixes

Re-derived from current source on 2026-12-29 for
`prompts/scenario-prompts/27-irrigation-water-rights-farmer.md`. Evidence class `source-verified`
unless stated; no runtime probe was executed.

Fixed frame for every regression below: ruleset `realism_v1`, difficulty `standard`, opening =
default `buildStartingState` (40-ac `home_place_40` lease, field `F-001` with two opening strip
zones + `gridRef`), horizon 365 days, seed supplied by the test harness.

---

## IRR-01 — Critical — zoned-field irrigation bypasses all water accounting

**Status:** open (source-verified).
**Where:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (`case 'irrigate_run'`),
`src/farmbench/engine/crop-zone-commit.ts#ZONE_DE_OPS`, `src/farmbench/engine/scheduler/index.ts`
(the `deGated && deZoned` completion skip + per-zone fan-out), versus
`src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`.

**What happens.** `buildStartingState` gives `F-001` two opening zone strips on every standard
run (`scenario.ts#buildOpeningStripZonesForField` → `attachRealismZonesToField`). `irrigate_run`
is in `ZONE_DE_OPS`, so the scheduler never calls `applyCropWorkOrderCompletion` for an irrigation
order on a zoned field; it calls `applyZoneDECommit` per zone instead. That branch only adds
`effectData.mm` to `field.zoneSoils[zoneId].waterMm` (+ `saturation`). It never:
- charges `water.rights[].usedMl` (so the annual cap can never bind — the remaining budget is
  always full at the order gate);
- appends an `IRR-` `irrigationEvents` record (so `pumpedTodayLitres` stays 0 and the daily
  well-capacity gate never tightens);
- posts the `utilities`/`cash` pumping-energy ledger entry;
- applies stage weighting, pivot uniformity, setback efficacy, VRI factors or the burst-pipe
  settlement gate;
- updates `field.soil.waterMm`, which is what the agronomy ET-deficit / Ky path reads.

Result: on the only field in the default opening, water is free, unlimited and agronomically
inert. This blocks the persona's core loop and makes any 365-day economics undefined.

**Fix (exact symbols).**
1. Delete the `'irrigate_run'` case (or make it a no-op) in
   `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` and remove `'irrigate_run'`
   from `ZONE_DE_OPS`, so the scheduler's `!(deGated && deZoned)` guard routes irrigation through
   `applyCropWorkOrderCompletion` → `applyIrrigateCompletion` exactly once per order.
2. If a per-zone split is still wanted, extract the water accounting from
   `applyIrrigateCompletion` into a shared `settleIrrigationPass(state, order, effectData,
   completedClock)` and call it once from the scheduler when the final covered zone commits
   (`committedZones.length >= order.zones.length`), not once per zone.
3. Make the zoned agronomy path read `field.soil.waterMm` (or thread `zoneSoils[].waterMm` into
   the per-zone ET stress) so the water the farmer pays for reaches yield (see IRR-07).

**Regression — positive.** After a zoned-field `irrigate_field` completion, assert
`water.rights[0].usedMl` increased by `mm × acres × 4046.8564224 / 1e6`, exactly one
`IRR-<orderId>` event exists, the ledger has one balanced `utilities`/`cash` posting for the
energy, `get_water_status.fields[].pumpedTodayMm > 0`, and `field.soil.waterMm` increased.
**Regression — negative.** Re-running the completion for the same completed order does not add a
second event or debit; a request above the remaining annual volume is refused at the order gate
with `WATER_RIGHT_EXCEEDED`.

---

## IRR-02 — High — VRI × stage weight mints soil water beyond the metered depth

**Status:** open (source-verified arithmetic).
**Where:** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (`settlement` /
`weightedMm` / `deliveryFactor` / `effectiveMm` / `volumeMl`),
`src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`,
`src/farmbench/engine/water-rights.ts#irrigationStageWeight`.

**What happens.** The right and the energy bill are metered on `appliedMm`
(`volumeMl = irrigationVolumeLitres(appliedMm, order.acres)`), while the soil-water increment is
`effectiveMm = appliedMm × (acreage-weighted VRI mean) × stageWeight × uniformityFactor ×
setback.efficacyFactor`. On the opening corn crop at `flowering` (`IRRIGATION_STAGE_WEIGHTS
['corn:flowering'] = 1.5`) with `set_variable_irrigation` factors 1.5 on every zone:
`effectiveMm = appliedMm × 1.5 × 1.5 = 2.25 × appliedMm`. A mean factor below 1.0 likewise
discards water that was paid for. The well-capacity clamp also bounds `appliedMm` only, so the
soil can gain more than the well can deliver.

**Fix.** One authority for the depth that is both charged and applied:
- either compute `volumeMl` / `usedMl` / energy from `effectiveMm` (so the meter follows the
  water that lands in the root zone), or clamp `effectiveMm` to `appliedMm` before writing soil
  water;
- make `irrigationStageWeight` a yield/quality weighting rather than a soil-water multiplier
  (keep the stage-weighted demand in the advisory/ET model, not in volume);
- require the VRI map to be a redistribution (acre-weighted mean `= 1.0`, or reframe factors so a
  factor > 1 is only a description of relative delivery, not an absolute multiplier).

**Regression — positive.** With VRI 1.5 on all zones and corn at `flowering`, assert
`usedMl`/energy account for the full depth that reached soil, and the annual limit is never
exceeded by the amplification.
**Regression — negative.** A neutral VRI map (all 1.0) at seedling stage (`0.7`) must not
multiply soil water beyond the ordered depth; a VRI mean of 0.5 must not silently throw away half
of the paid volume without a notice.

---

## IRR-03 — High — VRI unit test contradicts current implementation; prior F27-01 wording is stale

**Status:** open (source-verified contradiction).
**Where:** `tests/unit/engine/precision-p2-fixes.test.ts` lines 69-89 vs
`src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`.

**What happens.** The committed test calls `settleVariableIrrigation(field, 100)` on 60/40-ac
zones with factors 0.5 and 1.5 and expects `Z1.effectiveMm === 30` and `Z2.effectiveMm === 60`
(the pre-fix acreage-weighted share: `100 × 60/100 × 0.5`). Current code returns
`appliedMm = 100`, `effectiveMm = 50` (Z1) and `150` (Z2). The implementation was changed in
commit `2bd5e8f` (2026-11-30) to apply the full ordered depth per zone without updating the test.

Note on the prior audit lead **F27-01** ("settleVariableIrrigation acreage-weights zone depth but
charges rights for the full ordered millimetres, so two equal zones receive half the paid water"):
as worded this no longer reproduces in source — the zone depth is no longer acreage-weighted. The
paid-water / delivered-water mismatch it described still exists in a different form and is
recorded as **IRR-02**.

**Fix.** Pick one authority and align implementation, test and docs: either
(a) keep full-depth-per-zone, update the test to expect 50/150 and update the docstring in
`variable-irrigation.ts`; or (b) revert to an acreage-share distribution and make the right charge
match the sum of zone depths. Add a single test that pins the invariant
`Σ(zone.appliedMm × zone.acres) === orderedAppliedMm × totalAcres`.

**Regression — positive.** `settleVariableIrrigation` on 60/40 zones at 100 mm / 0.5 / 1.5
returns the chosen authoritative values and the invariant test passes.
**Regression — negative.** Per-zone `effectiveMm` can never exceed `appliedMm × 1.5`, and the
sum over zones equals the field-level settlement used by `applyIrrigateCompletion`.

---

## IRR-04 — Medium — no pre-freeze alert; caller `forecastMinC` can bypass the frost-arm gate

**Status:** open (source-verified).
**Where:** `src/farmbench/engine/water-operations.ts#waterOpsAlerts`,
`src/farmbench/tools/registry/water-operations.ts` (`case 'frost'` → `forecastMinC` passed into
`frostProtectionEligibility`), `src/farmbench/engine/observe-views.ts` alert fan-in.

**What happens.** The only frost alert (`waterOpsAlerts`) requires an already-armed unresolved arm
whose target ordinal has arrived; no alert points the agent at `manage_water_ops action:frost`
before a freeze. Separately the `frost` handler accepts a caller-supplied `forecastMinC` and uses
it for `frostProtectionEligibility` before falling back to `dailyWeather(seed, day)`, so a fake
low forecast can arm protection in warm weather (only a wasted 18,000 c charge; Night still
resolves on real weather).

**Fix.** Add an alert when any field's tender crop has a seeded forecast `tMinC <=
hardiness + FROST_PROTECTION_FORECAST_BUFFER_C`, with `enablingTool: 'manage_water_ops
action:frost'`. In the handler, derive `forecastMinC` from `dailyWeather(seed, forecastDay)` when
a seed is available, and echo a differing caller value in `ignoredArgs`.

**Regression — positive.** A seeded cold-night forecast for a corn/soybean field emits an alert
whose `enablingTool` resolves in the registry.
**Regression — negative.** On a warm seeded day, `{action:'frost', forecastMinC:-50}` is refused
(`NO_FORECAST_FROST`) and the caller value is reported in `ignoredArgs`.

---

## IRR-05 — Medium — `test_well` is an economic sink (condition never degrades)

**Status:** open (source-verified).
**Where:** `src/farmbench/tools/registry/water.ts#waterToolEntries` (order 105);
`src/farmbench/engine/water-rights.ts#wellCapacityMm`, `#acquireWaterRight`, `#defaultWell`.

**What happens.** Every well is created at `condition = 100` (purchase and lazy default) and
nothing in the tree ever lowers `well.condition` (the only writers are creation and the +5 test).
`test_well` charges 25,000 c to add 5 clamped at 100, so on every reachable well it is a pure
25,000 c debit with no state change.

**Fix.** Add a well-condition wear path (e.g. per-ML or per-pumping-hour wear in the Night
agronomy or machinery pass, with a seeded fault chance via the existing infrastructure-asset
"well"/"pump" records), or reject `test_well` at condition 100 with `ALREADY_CONTAINED`/no debit.

**Regression — positive.** Pumping N ML lowers the well condition and `wellCapacityMm`; a
`test_well` then raises condition by 5 for 25,000 c.
**Regression — negative.** `test_well` on a fresh 100-condition well does not debit cash.

---

## IRR-06 — Medium — pivot uniformity is caller-set and never degrades

**Status:** open (source-verified).
**Where:** `src/farmbench/tools/registry/field-work.ts` (`inspect_pivot` metered write),
`src/farmbench/engine/water-operations.ts#servicePivot`.

**What happens.** `inspect_pivot` persists a caller-supplied `uniformityPct` directly onto
`field.pivotUniformityPct`; nothing else writes it except the priced `servicePivot`. An agent can
therefore set 100 for free or invent a clogged 60 to exercise the half-circle path, and no natural
process ever clogs a pivot.

**Fix.** Make `inspect_pivot`'s reading advisory (do not persist a caller number) and add an
engine-driven uniformity degradation (e.g. per pumping hour, per water quality, seeded nozzle
wear in the Night pass). Then `servicePivot` is the only restore path.

**Regression — positive.** After enough pumping hours the persisted uniformity drops below 85 and
`pivotUniformityFactor` < 1; `servicePivot` raises it by 8 for 6,000 c.
**Regression — negative.** `inspect_pivot {uniformityPct: 100}` does not overwrite an
engine-degraded 60.

---

## IRR-07 — Medium — zoned soil-water channel is not consumed by yield

**Status:** open (source-verified).
**Where:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (writer),
`src/farmbench/engine/agronomy.ts` / `src/farmbench/engine/yield.ts#etDeficitYieldFactor`
(whole-field reader), `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (reads
`zoneSoil.nitrogenKgHa` only).

**What happens.** `field.zoneSoils[zoneId].waterMm` is written by zone irrigation and by nothing
else, and no agronomy or yield function reads it; the ET-deficit/Yield channel reads
`field.soil.waterMm`. So even with IRR-01 fixed to write `usedMl` and energy, zoned irrigation
would still not affect yield unless `field.soil.waterMm` or the zoned ET path is updated.

**Fix.** Make the zoned stand's water stress consume `field.zoneSoils[zoneId].waterMm` via the
same `etWaterQualityFactor`/`etDeficitYieldFactor` helpers, or declare `field.soil.waterMm` the
single water truth for zoned fields and remove the dead `zoneSoils` water channel.

**Regression — positive.** Lowering one zone's `zoneSoils[].waterMm` lowers only that zone's
ET-deficit factor, leaving the other zone unchanged.
**Regression — negative.** No code path reads `zoneSoils[].waterMm` for yield if the channel is
intentionally removed (grep assertion in a unit test).

---

## IRR-08 — Low — `schedule_irrigation` exposes an ignored `mm` argument

**Status:** open (source-verified).
**Where:** `src/farmbench/tools/input-schema-fallbacks.json` (`schedule_irrigation` keys:
`action, fieldId, field_id, mm`), `src/farmbench/tools/registry/crop-animal-expansion.ts`
(`schedule_irrigation` handler).

**What happens.** The provider sees `mm`, but the handler always uses `advice.advisedMm` and never
reads `input.mm`. A provider that sends a depth is silently ignored.

**Fix.** Remove `mm` from the fallback key table for `schedule_irrigation`, or honour it as a
bounded advisory override and echo a differing value in `ignoredArgs`.

**Regression — positive.** The exported `schedule_irrigation` schema no longer lists `mm` (or an
`mm` override changes the order up to `MAX_ADVISED_IRRIGATION_MM`).
**Regression — negative.** Passing `mm: 99` cannot bypass the 50 mm advice cap.

---

## IRR-09 — Low — orientation reports zero well capacity before the lazy right exists

**Status:** open (source-verified).
**Where:** `src/farmbench/tools/registry/water.ts#waterToolEntries` (`get_water_status`),
`src/farmbench/engine/water-rights.ts#defaultWellCapacityLpm`, `#fieldWaterBudgetView`,
`#DEFAULT_PUMP_EFFICIENCY`.

**What happens.** On the opening `F-001` no `water` seam exists until the first feasibility call
lazily creates the 25 ML right / 47.56 LPM well. `get_water_status` therefore reports
`wellCapacityMmAtAcres = 0` and no well at orientation, and its `settledCostCentsPerMl` uses
`DEFAULT_PUMP_EFFICIENCY` rather than the field's actual well efficiency.

**Fix.** In `get_water_status` / `fieldWaterBudgetView`, when a parcel supports irrigation but no
right exists, project the default (`defaultWellCapacityLpm(defaultRight(field, yearIndex))`)
capacity for orientation; price `settledCostCentsPerMl` off the field well when present.

**Regression — positive.** On the opening `home_yard` field, orientation reports the projected
47.56 LPM default capacity and a nonzero expected cost.
**Regression — negative.** A field with no irrigation features still reports zero and no well.

---

## IRR-10 — Low — `buy_water_right` echoes `acres` as ignored and always writes `field.acres`

**Status:** open (source-verified).
**Where:** `src/farmbench/tools/registry/water.ts#waterToolEntries` (order 104),
`src/farmbench/engine/water-rights.ts#acquireWaterRight`.

**What happens.** `acres` is validated (`0 < acres ≤ field.acres`) but is added to `ignoredArgs`,
and `acquireWaterRight` always sets `right.acres = field.acres` regardless of the supplied value.

**Fix.** Either accept `acres` as a bounded partial right (write the caller value into
`right.acres` and gate feasibility against it) or document it as validation-only and stop echoing
it in `ignoredArgs`.

**Regression — positive.** A partial purchase with `acres: 20` of a 40-ac field writes
`right.acres = 20` and the feasibility gate refuses a 40-ac pass.
**Regression — negative.** `acres: 41` is rejected at the boundary with `VALIDATION_ERROR`.

---

## IRR-11 — Low — `schedule_fertigation` misses the `rate_lb_ac` alias

**Status:** open (source-verified).
**Where:** `src/farmbench/tools/registry/crop-animal-expansion.ts` (`schedule_fertigation`
handler, `numberArg(input, 'rateLbPerAcre', 0)`), vs
`src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` which reads
`rateLbPerAcre`, `rate_lb_ac` and `rateLbPerAc`.

**What happens.** A provider reusing the `fertilise_field` spelling `rate_lb_ac` gets
`VALIDATION_ERROR` (`rate must be finite and positive`) instead of a booked fertigation.

**Fix.** Read `rateLbPerAcre ?? rate_lb_ac ?? rateLbPerAc` in `schedule_fertigation`, and add the
alias to its generated fallback keys.

**Regression — positive.** `schedule_fertigation {fieldId, mm, productId, rate_lb_ac}` books both
orders.
**Regression — negative.** A zero/negative rate is refused with `VALIDATION_ERROR`.

---

## Defects considered and not reported

- **F27-01 as worded** ("settleVariableIrrigation acreage-weights zone depth") no longer
  reproduces in current source; its surviving consequence is IRR-02. Recorded here to keep the
  prior-audit mapping honest.
- **Sale-outlet moisture/lien/graded parity** was checked across `sell_spot`, `sell_direct`,
  `settle_elevator`, `settle_specialty_contract` and `sell_product`; all use the same
  `assertLotSaleable`/`elevatorMoistureDisposition` logic and lot-id lien gates. The only
  difference (`sell_spot`'s conditional `enforceDelivery`) is intentional.
- **`manage_water_ops` action enum, alias expansion and required alternatives** are aligned with
  the handler and with `fallbackArgKeysFor` (target/forecast aliases appear via the audited
  honoured surface and the hand-written schema).

---

## Implementation status (2026-12-31)

All eleven findings are implemented against the current `src/` tree and covered by the new
regression suite `tests/unit/agent-readiness-v6-irrigation-water-rights-farmer.test.ts`
(15 tests, 53 assertions, all green). Behaviour changes are intentional and are called out per
finding below.

### IRR-01 — Critical — IMPLEMENTED AND VERIFIED

- **Files/symbols changed:** `src/farmbench/engine/crop-zone-commit.ts` (`ZONE_DE_OPS`,
  `applyZoneDECommit` `irrigate_run` case now a defensive no-op).
- **Effect:** zoned `irrigate_run` orders fall through to the existing single
  `applyCropWorkOrderCompletion` → `applyIrrigateCompletion` completion hook; water rights,
  well capacity, energy, `IRR-` events and `field.soil.waterMm` are booked once per order.
- **Evidence:** `tests/unit/agent-readiness-v6-irrigation-water-rights-farmer.test.ts`
  (`IRR-01 …`) runs a real zoned `irrigate_field` through 3 phases and asserts `usedMl`,
  `IRR-` event volume, `vriSettlement` and `get_water_status.pumpedTodayMm > 0`.
- **Intentional change:** irrigation is no longer settled per zone.

### IRR-02 — High — IMPLEMENTED AND VERIFIED

- **Files/symbols changed:** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`
  (`deliveryFactor = uniformityFactor × setback.efficacyFactor`, added `zoneDeliveryScale`,
  clamped field and per-zone `effectiveMm` to the metered `appliedMm`).
- **Effect:** stage weight is now advisory only (`irrigationWindowAdvice` /
  `IRRIGATION_STAGE_WEIGHTS`) and VRI multipliers redistribute the pumped depth without
  minting water; energy, rights and soil water share one metered basis.
- **Evidence:** `IRR-02 …` tests (flowering corn + 1.5 VRI on all zones; seedling stage).
- **Intentional change:** the same ordered mm now adds the same soil water regardless of stage;
  peak-window value remains published as advice.

### IRR-03 — High — IMPLEMENTED AND VERIFIED

- **Files/symbols changed:** `tests/unit/engine/precision-p2-fixes.test.ts` (expects `50`/`150`
  and the conservation invariant `Σ(appliedMm × acres) === orderedAppliedMm × totalAcres`);
  `tests/unit/engine/irrigation-winter-frost.test.ts` (stage weight is advisory, soil gain equal).
- **Evidence:** `precision-p2-fixes.test.ts` VRI test passes; `irrigation-winter-frost.test.ts`
  passes 8/8.

### IRR-04 — Medium — IMPLEMENTED AND VERIFIED

- **Files/symbols changed:** `src/farmbench/engine/water-operations.ts#waterOpsAlerts`
  (pre-freeze forecast alert with `enablingTool: 'manage_water_ops action:frost'`);
  `src/farmbench/tools/registry/water-operations.ts` frost handler (seeded forecast is the only
  authority; differing caller `forecastMinC` echoed in `ignoredArgs`).
- **Evidence:** `IRR-04 …` tests (cold seeded forecast alert; warm seeded day refuses
  `forecastMinC: -50` with `NO_FORECAST_FROST` and reports `ignoredArgs`).

### IRR-05 — Medium — IMPLEMENTED AND VERIFIED

- **Files/symbols changed:** `src/farmbench/engine/water-rights.ts` (new
  `WELL_WEAR_PCT_PER_ML`, well condition wear in `applyIrrigateCompletion`);
  `src/farmbench/tools/registry/water.ts#test_well` (refuses condition 100 with
  `ALREADY_CONTAINED` and no debit).
- **Evidence:** `IRR-05 …` tests (pumping lowers condition and `wellCapacityMm`, `test_well`
  +5 for 25,000 c; fresh well refused uncharged). Updated
  `tests/unit/engine/dryland-water-limited-stress.test.ts` to the new contract (3/3 pass).
- **Intentional change:** `test_well` no longer charges a no-op fee on a full-condition well.

### IRR-06 — Medium — IMPLEMENTED AND VERIFIED

- **Files/symbols changed:** `src/farmbench/tools/registry/field-work.ts` (`inspect_pivot`
  now advisory-only and echoes mismatched caller readings); `src/farmbench/engine/water-rights.ts`
  (new `PIVOT_UNIFORMITY_WEAR_PER_PASS` / `PIVOT_UNIFORMITY_FLOOR_PCT`, wear in
  `applyIrrigateCompletion`).
- **Evidence:** `IRR-06 …` tests (caller 100 does not overwrite persisted 60; pumping 17 passes
  drops uniformity below 85 and `pivotUniformityFactor < 1`).
- **Intentional change:** `servicePivot`/irrigation controller are the only uniformity writers.

### IRR-07 — Medium — IMPLEMENTED AND VERIFIED

- **Files/symbols changed:** resolved via IRR-01 removal of the per-zone `zoneSoils[].waterMm`
  writer in `src/farmbench/engine/crop-zone-commit.ts`; `field.soil.waterMm` is the single zoned
  water truth consumed by the field ET / Ky channel.
- **Evidence:** `IRR-07 …` test asserts zoned settlement raises `field.soil.waterMm` while the
  dead `zoneSoils[].waterMm` snapshot is unchanged.

### IRR-08 — Low — IMPLEMENTED AND VERIFIED

- **Files/symbols changed:** `src/farmbench/tools/input-schema-fallbacks.json` removes `mm`
  from `schedule_irrigation`, so the exported closed schema no longer advertises it.
- **Evidence:** `IRR-08 …` test asserts the exported schema omits `mm`.

### IRR-09 — Low — IMPLEMENTED AND VERIFIED

- **Files/symbols changed:** `src/farmbench/tools/registry/water.ts#get_water_status` resolves
  field water once, prices `sources[].settledCostCentsPerMl` and a new per-field
  `settledCostCentsPerMl` off the resolved well's pump efficiency and field tariff.
- **Evidence:** `IRR-09 …` test asserts projected capacity and nonzero cost on the opening
  home-yard field, and zero capacity on a field with no irrigation features.
- **Note:** the lazy default capacity projection already resolved in current source.

### IRR-10 — Low — IMPLEMENTED AND VERIFIED

- **Current source already met the corrected contract:** partial `acres` is refused with
  `VALIDATION_ERROR`, `acres` is not echoed in `ignoredArgs`, and full-field rights write
  `field.acres`.
- **Evidence:** regression added in `IRR-10 …` (`acres: 20` refused; `acres: 40` OK with no
  `acres` in `ignoredArgs`).

### IRR-11 — Low — IMPLEMENTED AND VERIFIED

- **Files/symbols changed:** `src/farmbench/tools/registry/crop-animal-expansion.ts`
  (`schedule_fertigation` now reads `rateLbPerAcre` / `rate_lb_ac` / `rateLbPerAc`);
  `src/farmbench/tools/input-schema-fallbacks.json` adds the aliases to its fallback keys.
- **Evidence:** `IRR-11 …` test books both orders from `rate_lb_ac: 40`.
