# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/equipment-35-grain-dryer.md`. Evidence class
`source-verified` only. Runtime behaviour was not re-probed.

## Summary

| Id | Severity | Finding |
|---|---|---|
| GD-01 | High | No acquisition/build path for the dryer; `set_drying_temp` mints a free `state.dryer` |
| GD-02 | High | Dryer resale/disposal/NAV unwired; `scoreFarmRun` ignores `state.dryer` |
| GD-03 | High | No dryer wear, breakdown or service caller; `DRYER_BROKEN` unreachable |
| GD-04 | High | Heat damage above 60 °C unreachable through public tools (setpoint clamps to ceiling) |
| GD-05 | High | Storm/flood exposure does not reach `state.dryer`; weather does not affect drying |
| GD-06 | Medium | 0.018–0.022 calibration band and provisional/calibrated distinction not exposed |
| GD-07 | Medium | Drying clears `wetHoldingHours`, erasing accumulated mycotoxin risk before sale |
| GD-08 | Medium | Dryer fuel-rate unit drift (0.02 used as litres in two fallbacks) |
| GD-09 | Medium | No operator hours or work-order binding for a dryer batch |
| GD-10 | Medium | Commercial drying fee not surfaced on `dry_batch` overflow/estimate |
| GD-11 | Medium | `grain_dryer_controller` 60 ac scale gate exceeds the 40 ac opening farm |
| GD-12 | Low | `refuel_dryer` refusal names `build_structure`, which cannot build a dryer |
| GD-13 | Low | `assertDryerAssetState` accepts an arbitrary `fuelLitresPerBu` up to 100 |

---

## GD-01 — No dryer acquisition; `set_drying_temp` mints a free asset

**Severity:** High. **Evidence:** `source-verified`.

`State.dryer` (`src/farmbench/engine/state/types.ts#DryerAssetState`) is optional
and absent from `buildStartingState`. There is no `build_structure` kind for a
dryer (`src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_BUILD_SPECS`,
`src/farmbench/tools/registry/structures.ts#structuresToolEntries` exposes only
`barn`, `machine_shed`, `grain_bin_hopper`, `flower_cooler`). The only writer
that creates `state.dryer` is `setDryingAirTempC`
(`src/farmbench/engine/drying.ts#setDryingAirTempC`), reached by
`manage_storage action=set_drying_temp`. It creates
`{ id: 'dryer-on-farm', capacityBuPerHour: 500, fuelLitresPerBu: 0.0757 }`
with no cash debit, no owner hours and no `fullResaleValueCents`. Meanwhile
`resolveDryer` (`src/farmbench/tools/registry/storage.ts#resolveDryer`) lets
`dry_batch` run at the provisional 500 bu/h profile with no persisted asset at
all, so the "one dryer" is an implicit free constant.

**Fix:** add a dryer build/acquire path. Add a `grain_dryer` spec to
`STRUCTURE_BUILD_SPECS` (or a dedicated `acquire_dryer` action in
`src/farmbench/tools/registry/storage.ts#storageToolEntries`) that debits
`equipment`/`cash` once, stamps `fullResaleValueCents` and `conditionPct: 100`,
and sets `state.dryer`. Make `setDryingAirTempC` refuse when `state.dryer` is
absent instead of fabricating one, and make `dry_batch` refuse with
`NO_DRYER_ASSET`/`enablingTool` when no dryer is acquired (or keep the implicit
profile but disclose `dryerSource: 'provisional_implicit'` and stop writing a
half-populated asset).

**Positive regression:** `build_dryer` debits cash once, stamps a
`fullResaleValueCents` and `conditionPct: 100`, and a second call returns
`ALREADY_INSTALLED` without a second debit.
**Negative regression:** `set_drying_temp` on a state with no dryer does not
create `state.dryer` for free and returns a coded precondition naming the build
tool.

## GD-02 — Dryer disposal, resale and NAV unwired

**Severity:** High. **Evidence:** `source-verified`.

`dryerResaleValueCents`, `dryerAuctionSettlement` and `withDryerDisposed`
(`src/farmbench/engine/machinery.ts`) have zero production callers; only
`tests/unit/entity-readiness/equipment-grain-dryer.test.ts` calls them.
`src/farmbench/tools/registry/structures.ts#sell_structure` iterates
`state.structures` only, and `sell_machine` iterates `state.machinery.machines`;
neither can sell `state.dryer`. `src/farmbench/engine/scoring.ts#scoreFarmRun`
has no `dryer` reference, so the asset contributes nothing to NAV even when it
exists.

**Fix:** expose a disposal action (e.g. `manage_storage action=sell_dryer` or a
`machinery` `sell_dryer` entry) that asserts `grain_dryer_controller` removal,
requests `dryerAuctionSettlement(state.dryer)`, posts the balanced cash/equipment
entry once and applies `withDryerDisposed`. Add `dryerResaleValueCents` to
`scoreFarmRun` NAV and to `buildObservation` NAV breakdown. Include
`fuelGallonsAvailable` as a liability/inventory read if fuel is pre-paid.

**Positive regression:** selling a 80 %-condition dryer with
`fullResaleValueCents: 1_000_000` posts net = gross − 3 % commission − 15_000 c
once, removes `state.dryer` and the controller, and updates NAV by −gross+basis.
**Negative regression:** a dryer with no `fullResaleValueCents` sells for 0 and
a second `sell_dryer` returns `PRECONDITION_FAILED` with no second posting.

## GD-03 — No dryer wear, breakdown or service caller

**Severity:** High. **Evidence:** `source-verified`.

`state.dryer.conditionPct` is read by `dryerIsServiced`
(`src/farmbench/tools/registry/storage.ts#dryerIsServiced`) and by
`dryerServiceAdjustedBatch`, but no writer ever reduces it. `serviceDryer`
(`src/farmbench/engine/infrastructure-assets.ts#serviceDryer`, 15,000 c) has no
production caller. `dryBatch`'s `DRYER_BROKEN` refusal names
`enablingTool: 'repair_infrastructure_asset'`, but the dryer is not an
infrastructure asset kind. `buildObservation` has no pre-failure alert.

**Fix:** add a Night wear pass for `state.dryer` (condition loss per running
hour, seeded breakdown roll, `outOfService` + `readyTick`), a `service_dryer`
action calling `serviceDryer`, and point `DRYER_BROKEN.enablingTool` at that
action. Raise a `storage:dryer_condition` alert in
`src/farmbench/engine/observe-alerts.ts` when `conditionPct` is below a warning
band.

**Positive regression:** running `dry_batch` for 10 h lowers `conditionPct` and
a seeded breakdown sets `outOfService`, after which `dry_batch` returns
`DRYER_BROKEN` and `service_dryer` restores it for 15,000 c once.
**Negative regression:** with a healthy dryer no `service_dryer` charge posts,
and a replayed `service_dryer` in the same tick cannot double-charge.

## GD-04 — Heat damage above 60 °C is unreachable

**Severity:** High. **Evidence:** `source-verified`.

`setDryingAirTempC` (`src/farmbench/engine/drying.ts#setDryingAirTempC`) clamps
the persisted setpoint to `maxDryingAirTempCForCrop` (60 °C generic, 35 °C dry
bean) and `effectiveDryingAirTempC` returns the crop ceiling when no setpoint
exists. `heatDamageShare` returns 0 at or below `MAX_DRYING_AIR_TEMP_C`, so no
public sequence can ever drive the running air temperature above the threshold:
the overheat branch and the `heat_damaged` grade are dead in normal play.

**Fix:** either let `set_drying_temp` persist an over-ceiling setpoint with an
explicit `OVERHEAT_RISK` warning (and let the engine price the damage on the
next batch), or add an explicit `overrideCeiling` action that is audited and
bounded. Do not clamp silently when the caller asked for >60 °C.

**Positive regression:** requesting 70 °C persists 70 °C, `dry_batch` returns a
non-zero `heatDamageShare`, `grade: 'heat_damaged'` and a haircut value.
**Negative regression:** requesting 60 °C yields `heatDamageShare: 0` and leaves
the grade unchanged.

## GD-05 — Storm, flood and weather do not reach the dryer

**Severity:** High. **Evidence:** `source-verified`.

`applyStructureWeatherDamage`
(`src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`,
called from `src/farmbench/engine/events.ts`) iterates `state.structures` and
`extendedSystems.infrastructure.assets` only; `state.dryer` is never touched.
`protectAssetsFromFlood` does the same. `estimateDrying` and `planDryerBatch`
take no weather input, so ambient temperature/humidity affect only
`aerationEquilibriumMoisturePct` (through `aerateGrainLot`).

**Fix:** include `state.dryer` in the storm write-down and flood-protection
lists (and in `applyStructureWeatherDamage`'s `damagedIds`), and pass the day's
weather into `planDryerBatch` if ambient conditions are intended to change
drying difficulty (or remove that promise from the documentation).

**Positive regression:** a storm event reduces `state.dryer.conditionPct` and
`outOfService` triggers `DRYER_BROKEN`; `protectAssetsFromFlood` stamps
`dryer.floodProtectedThroughDay`.
**Negative regression:** a claimed flood protection is not free — an
unprotected dryer takes the seeded damage while a protected one does not.

## GD-06 — Calibration band not exposed

**Severity:** Medium. **Evidence:** `source-verified`.

The calibrated band lives in
`src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_MACHINERY`
(`dryingFuelGalPerBuPerPoint: { min: 0.018, max: 0.022 }`) and
`dryingFuelGalPerBuPerPoint()` returns the midpoint 0.02. No tool method
returns the band, no calibration action exists, and `dryingRows` in
`src/farmbench/engine/observe-views-slices.ts` publishes the 0.02 point value
without a `provisional` or `calibratedBand` label. There is no catalog row for
the dryer (the catalog has no `dryer` matches).

**Fix:** add `fuelRateBand: { min, max }`, `fuelRateSource:
'calibrated_midpoint'` and a `provisional: false`/`calibrated: true` provenance
field to `dryBatch` and `dryingRows`, sourced from `CALIBRATED_MACHINERY`.
If a calibratable dryer profile is intended, add a `set_dryer_calibration`
action bounded to the band.

**Positive regression:** `get_storage_status` publishes the band and the source
label; an out-of-band calibration request is refused.
**Negative regression:** a caller-supplied `fuelLitresPerBu` or
`capacityBuPerHour` in `dry_batch` stays in `ignoredArgs` and does not move
fuel burn.

## GD-07 — Drying erases accumulated mycotoxin risk

**Severity:** Medium. **Evidence:** `source-verified`.

`dryGrainLot` calls `clearWetClockIfDry`
(`src/farmbench/engine/drying.ts#clearWetClockIfDry`), which removes
`wetHoldingHours` once the dried moisture is under the safe ceiling.
`ownMycotoxinRiskIndexForCoStorage` and `effectiveGradeForLot` derive the
sample-grade gate from `lot.wetHoldingHours`, so a lot that sat wet for days and
crossed `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` returns to its original grade as
soon as it dries. Only field `donRiskPct` survives.

**Fix:** persist a `dryingRiskSnapshot` (or keep the accumulated
`wetHoldingHours`) on the lot across drying so `effectiveGradeForLot` still
enforces the sample-grade threshold for badly handled grain, or document that
drying cures storage mycotoxin and remove the after-drying sample-grade promise.

**Positive regression:** a 30 % lot with warm wet hours that reaches index ≥ 50,
then dried to 15 %, still settles as `sample` at `sell_spot`/`settle_elevator`.
**Negative regression:** a clean lot dried from 20 % to 15 % keeps its grade and
does not become `sample`.

## GD-08 — Dryer fuel unit drift

**Severity:** Medium. **Evidence:** `source-verified`.

`src/farmbench/tools/registry/storage.ts#PROVISIONAL_DRYER_FUEL_LITRES_PER_BU`
is `0.02`, claimed as litres/bu/point, which equals 0.00528 gal and is 3.785×
below the calibrated `0.0757 L` (= 0.02 gal) used by `setDryingAirTempC`
(`DRYER_FUEL_GALLONS_PER_BU_PER_POINT * DRYER_LITRES_PER_GALLON`). The Night
controller in `autoGrainDrying` likewise falls back to
`DRYER_FUEL_GALLONS_PER_BU_PER_POINT` (gallons) as
`DryerState.fuelLitresPerBu`. Actual `dry_batch` gallons are computed with the
calibrated gallons authority, so the live burn is right, but `plan.fuelLitres`
and `dryerServiceAdjustedBatch` fuel-starve maths are off ~3.8× when no
persisted dryer exists.

**Fix:** replace both fallbacks with
`dryerProvisionalFuelLitresPerBu()` (which is
`DRYER_FUEL_GALLONS_PER_BU_PER_POINT * DRYER_LITRES_PER_GALLON`).

**Positive regression:** a no-dryer `planDryerBatch` of 1,000 bu × 5 points
reports `fuelLitres ≈ 378` and `fuelGallons ≈ 100`.
**Negative regression:** `dryerServiceAdjustedBatch` fuel-starve maths divides
litres by litres, not gallons by litres, and rejects an under-filled tank at
the calibrated rate.

## GD-09 — No operator hours or work-order binding

**Severity:** Medium. **Evidence:** `source-verified`.

`dryBatch` is synchronous and posts no owner or hired operator hours, and it
mints no work order (`src/farmbench/tools/registry/storage.ts#dryBatch`).
`dryingBatchId` records `hours` (dryer runtime) but no labour record. An agent
can dry 5,000 bu in one call with no labour capacity charge.

**Fix:** charge owner hours (or bind an operator) proportional to the batch
hours, or create a `dry_grain` work order through
`src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` with capacity
binding, while keeping the synchronous settlement path for the actual dry.

**Positive regression:** a 1,000 bu batch at 500 bu/h consumes 2 operator hours
against the day's owner-hour budget.
**Negative regression:** a batch past the day's 12 h owner cap returns a coded
`NO_OPERATOR`/`EXCEEDS_SHIFT_CAP` with no state mutation.

## GD-10 — Commercial drying alternative not surfaced

**Severity:** Medium. **Evidence:** `source-verified`.

`commercialDryingFeeCents` is reachable through elevator settlement
(`src/farmbench/engine/elevator.ts#elevatorDryingFeeCents`) and Night
(`src/farmbench/engine/market-system.ts`), but the dryer's own capacity-overflow
response (`dryBatch`, code `CAPACITY_EXCEEDED`) reports `overflowBu` without the
commercial fee, and `estimateStorage` does not report it.
`dryerServiceAdjustedBatch` computes the fee but is unwired.

**Fix:** include `commercialDryingFeeCents` and
`commercialDryingAlternative: 'elevator_or_commercial'` in the
`CAPACITY_EXCEEDED` and `estimate` payloads, using
`commercialDryingFeeCents` + `commercialScheduleFromFeeBand` (the single price
authority).

**Positive regression:** a 10,000 bu batch at 500 bu/h with a 10 h window
returns `overflowBu: 5,000` and a non-zero commercial fee equal to
`commercialDryingFeeCents(5_000, points, schedule)`.
**Negative regression:** no caller-supplied
`commercialDryingFeeCents`/rate key can lower the quoted fee.

## GD-11 — Controller scale gate exceeds the opening farm

**Severity:** Medium. **Evidence:** `source-verified`.

`AUTOMATION_ASSET_PROFILES.grain_dryer_controller.minScale` is 60 acres
(`src/farmbench/engine/automation-profiles.ts`), while
`buildStartingState` opens with one 40 ac field (`F-001`). The
`buy_automation` purchase returns `SCALE_NOT_MET` in season 1 unless the agent
expands, leaving the dryer automation unreachable in a single-season dryer-only
run.

**Fix:** lower `minScale` to the opening scale (or scale on harvested bushels
rather than acres), or publish the gate as an explicit prerequisite in
`buy_automation`'s `SCALE_NOT_MET` payload naming `buy_land`/`create_lease`.

**Positive regression:** a 40 ac opening can buy `grain_dryer_controller` once
with 900,000 c cash; a second buy returns `PRECONDITION_FAILED`.
**Negative regression:** a <40 ac farm (or 0 c cash) receives `SCALE_NOT_MET`
or `INSUFFICIENT_CASH` with no ledger entry.

## GD-12 — `refuel_dryer` names an impossible enabling tool

**Severity:** Low. **Evidence:** `source-verified`.

`refuelDryer` (`src/farmbench/tools/registry/storage.ts#refuelDryer`) returns
`enablingTool: 'build_structure'` when `state.dryer` is absent, but
`build_structure` has no dryer kind. The agent is sent in a loop.

**Fix:** once GD-01 adds a dryer build action, name that action; until then
return `enablingTool: 'manage_storage'` with `action: 'dry_batch'` or the new
acquire action.

**Positive regression:** calling `refuel_dryer` with no dryer returns a code
whose `enablingTool` names a tool that actually creates a dryer.
**Negative regression:** following the enabling tool does not fail with
`UNKNOWN_STRUCTURE_KIND`.

## GD-13 — Invariant does not bound `fuelLitresPerBu` to the band

**Severity:** Low. **Evidence:** `source-verified`.

`assertDryerAssetState`
(`src/farmbench/engine/state/invariants-extra.ts#assertDryerAssetState`) accepts
`fuelLitresPerBu` up to 100 and `capacityBuPerHour` up to 100,000, with no
reference to `CALIBRATED_MACHINERY`. A future writer (or imported save) could
persist an arbitrarily favourable rate.

**Fix:** bound the invariant to the calibrated band (or the provisional
profile) for engine-created assets.

**Positive regression:** a dryer with `fuelLitresPerBu: 0.0757` validates and a
value of `0.001` throws.
**Negative regression:** `assertStateInvariants` rejects a save whose dryer
fuel rate is outside the published band.

---

## Not re-reported (resolved in current source)

- `COMMON-06` (`recommendationId` in the closed `buy_machine` schema) resolved
  via `fallbackArgKeysFor`.
- `COMMON-08` (`lay_up_machine` Night no-op) resolved with explicit codes.
- Invariants run on post-invoke state from the dispatcher.
- `applyMachineOdometer` runs in every ruleset.
- `estimateDrying` and `dryerBatchFuelGallons` are live at engine/drying.ts.

---

## Implementation status (2026-01-02)

All original audit evidence above is preserved. Every finding below is now
implemented and verified by a targeted regression test or probe.

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| GD-01 | High | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts` (`DRYER_BUILD_SPEC`); `src/farmbench/tools/registry/storage.ts` (`buildDryer`, `setDryingTemp`, `refuelDryer`, `repairDryer`, `MANAGE_STORAGE_ACTIONS`, dry-batch data); `src/farmbench/tools/input-schema-fallbacks.ts` (`amountCents`) | `equipment-grain-dryer-gd.test.ts` "build_dryer debits once..." and "set_drying_temp refuses without a dryer..." |
| GD-02 | High | Implemented and verified | `src/farmbench/tools/registry/storage.ts` (`sellDryer`); `src/farmbench/engine/scoring.ts` (`dryer` NAV bucket, `NavBreakdown.dryer`, `dryerResaleValueCents`) | `equipment-grain-dryer-gd.test.ts` "sell_dryer posts net once..." and "farm NAV includes the dryer resale basis" |
| GD-03 | High | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts` (`applyDryerRuntimeWear`, `DRYER_WEAR_PCT_PER_HOUR`, `DRYER_CONDITION_WARNING_PCT`, `serviceDryer` clears `breakdownEventId`); `src/farmbench/tools/registry/storage.ts` (wear in `dryBatch`); `src/farmbench/engine/automation-effects.ts` (Night wear); `src/farmbench/engine/observe-alerts.ts` (`dryerConditionAlert`) | `equipment-grain-dryer-gd.test.ts` "a 10h batch lowers condition..." and "a worn dryer publishes a pre-failure condition alert" |
| GD-04 | High | Implemented and verified (pre-existing overCeiling opt-in) | `src/farmbench/engine/drying.ts` (`setDryingAirTempC` `allowOverCeiling`), `src/farmbench/tools/registry/storage.ts` (`setDryingTemp`) | `ambient-humidity-aeration-farmer.test.ts` over-ceiling suite; `equipment-grain-dryer.test.ts` DRYER-006 |
| GD-05 | High | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts` (`applyStructureWeatherDamage`, `protectAssetsFromFlood`, `applyFloodAssetExposure`); `src/farmbench/engine/state/types.ts` (`DryerAssetState` storm/flood fields) | `equipment-grain-dryer-gd.test.ts` "storm damage lowers dryer condition and flood protection spares it" |
| GD-06 | Medium | Implemented and verified | `src/farmbench/engine/drying.ts` (`dryingFuelRateBand`); `src/farmbench/tools/registry/storage.ts` (dry-batch + estimate payloads); `src/farmbench/engine/observe-views-slices.ts` (drying rows + dryer block); `src/farmbench/tools/registry/observability.ts` (`get_storage_status` band + source) | `equipment-grain-dryer-gd.test.ts` "estimate publishes the band..."; `bun -e` probe printed `fuelRateBand` 0.018–0.022 and `fuelRateSource: calibrated_midpoint` |
| GD-07 | Medium | Implemented and verified | `src/farmbench/engine/drying.ts` (`dryingRiskSnapshot` in `dryGrainLot`, `ownMycotoxinRiskIndexForCoStorage`); `src/farmbench/engine/state/storage-state.ts` (`dryingRiskSnapshot`) | `equipment-grain-dryer-gd.test.ts` "a badly wet lot remains sample after drying; a clean lot does not" |
| GD-08 | Medium | Implemented and verified (pre-existing) | `src/farmbench/tools/registry/storage.ts` (`PROVISIONAL_DRYER_FUEL_LITRES_PER_BU = 0.0757`); `src/farmbench/engine/infrastructure-assets.ts` (`dryerProvisionalFuelLitresPerBu`) | `equipment-grain-dryer.test.ts` DRYER-003; `enh-drying-fuel.test.ts` |
| GD-09 | Medium | Implemented and verified | `src/farmbench/tools/registry/storage.ts` (`dryBatch` owner-hours charge + `OWNER_HOURS_EXCEEDED` gate) | `equipment-grain-dryer-gd.test.ts` "a 10h batch consumes owner hours and an over-cap batch is refused" |
| GD-10 | Medium | Implemented and verified | `src/farmbench/tools/registry/storage.ts` (`CAPACITY_EXCEEDED` + estimate publish `commercialDryingFeeCents`, `commercialDryingAlternative`) | `equipment-grain-dryer-gd.test.ts` "overflow quotes the commercial fee" |
| GD-11 | Medium | Implemented and verified | `src/farmbench/engine/automation-profiles.ts` (`grain_dryer_controller.minScale` 60 → 40); controller readiness test updated for the 40 ac opening | `equipment-grain-dryer-gd.test.ts` "the opening 40 ac farm meets the controller scale gate"; `grain-dryer-controller-readiness.test.ts` GDC-F2 |
| GD-12 | Low | Implemented and verified | `src/farmbench/tools/registry/storage.ts` (`refuelDryer`/`repairDryer` name `enablingAction: 'build_dryer'`) | `equipment-grain-dryer-gd.test.ts` "refuel without a dryer names build_dryer" |
| GD-13 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts` (`DRYER_FUEL_LITRES_BAND`, `assertDryerAssetState`) | `equipment-grain-dryer-gd.test.ts` "accepts a calibrated rate and rejects an impossible one" |

### Intentional behaviour changes

- `state.dryer` is no longer minted for free by `set_drying_temp`; the opening
  farm must call `manage_storage action=build_dryer` (1,200,000 c, 8 owner
  hours, stamps 1,000,000 c full-condition resale basis). `dry_batch` still
  runs the implicit provisional profile with `dryerSource:
  'provisional_implicit'` when no asset exists.
- `refuel_dryer` now requires the acquired dryer; the previous free
  provisional provisioning was removed.
- `grain_dryer_controller.minScale` lowered from 60 to 40 acres so the opening
  farm can buy it once.
- Dryer purchase and sale post to the `equipment` ledger account; the sale
  removes the linked `grain_dryer_controller` automation asset in the same
  write.
- Dryer fuel calibration is published, not caller-settable: the invariant
  rejects an out-of-band persisted fuel rate, while `dry_batch` continues to
  echo caller fuel/capacity keys in `ignoredArgs`.
- A persisted pre-paid fuel tank (`fuelGallonsAvailable`) remains expensed at
  purchase, so it is not re-valued as an inventory asset on NAV; the NAV line
  is the condition-scaled dryer resale basis.

### Verification commands run (2026-01-02)

- `bun test tests/unit/entity-readiness/equipment-grain-dryer-gd.test.ts` — 14 pass, 0 fail.
- `bun test tests/unit/entity-readiness/equipment-grain-dryer.test.ts` — 24 pass, 0 fail.
- `bun test tests/unit/engine/grain-dryer-controller-readiness.test.ts` — 13 pass, 0 fail.
- `bun test tests/unit/ambient-humidity-aeration-farmer.test.ts` — 9 pass; 2 pre-existing failures unrelated to the dryer (aeration stamp 41 vs 39, sell_spot DELIVERY_REQUIRED).
- `bun test tests/unit/engine/enh-drying-fuel.test.ts tests/unit/engine/enh-dryer-night.test.ts` — 8 pass, 0 fail.
- `bun test tests/unit/wire-canonical-helpers.test.ts tests/unit/engine/automation-effects-model.test.ts` — 18 pass, 0 fail.
- `bun test tests/unit/v6-markets-storage.test.ts` — 13 pass, 0 fail.
- `bunx biome check` on all touched files — no errors in the changed files (pre-existing warnings remain).
- `bun -e` probe: `get_storage_status` returns `fuelRateBand` 0.018–0.022 and `fuelRateSource: calibrated_midpoint`.
