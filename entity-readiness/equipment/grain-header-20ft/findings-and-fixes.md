# Findings and fixes — grain_header_20ft

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** = partial mechanic, hidden state, material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/` (no runtime probe). Counts: Critical 0 · High 5 · Medium 6 · Low 2.

---

## F-01 (High) — Published 800000¢ opening resale is not the persisted resale

**Current:** `catalog/data/equipment.json:910` publishes `resale_value_cents: 800000` for the header at condition 60 (`:907-910`). `engine/scenario.ts#STARTING_FLEET_VALUE_FACTOR = 0.6` (`:42`) computes `resaleValueCents = 800000*60*0.6/100 = 288000` and `fullConditionValueCents = 480000` (`:356-364`). `resaleValueAtCondition` (`engine/machinery.ts:266-278`) then returns 288000¢ at condition 60. The starting-fleet mapping is live for the `standard` opening (`scenario.ts:346-374`).
**Required:** Either the published 800000¢ is the condition-60 persisted resale, or the docs/persona must state that 800000¢ is a pre-factor basis and 288000¢ is the opening resale.
**Fix:** In `engine/scenario.ts#STARTING_FLEET_VALUE_FACTOR` / starting-fleet mapping, stop double-scaling condition when catalog `resale_value_cents` is already condition-adjusted (set factor to 1 for header-like entries), **or** update `lat.md/machinery-labor.md` and the entity prompt/spec to state the 0.6 factor and publish 288000¢ as the condition-60 resale with 480000¢ as the full-condition basis.
- Positive regression: open `standard`, `get_machinery_status`, assert header `resaleValueCents === 800000` at condition 60 (or documented 288000 with basis 480000).
- Negative regression: assert opening NAV machinery bucket does not silently lose 512000¢ versus the published basis; fail if docs still claim 800000 as persisted resale.

## F-02 (High) — `HEADER_SWITCH_HOURS` is reported, never charged

**Current:** `engine/machinery.ts#HEADER_SWITCH_HOURS = 1` (`:433`) feeds `checkMachineConfigure` switch hours (`:514-516`); the only consumer of `switchHours` is the `configure_machine` result payload (`tools/registry/machinery-configure.ts:416`). `switchKm` is added to a bound order's distance (`:383-388`); with no active order the result is `plannedOnly:true` (`:418-420`). `#SWITCH_TRAVEL_KMH=8` (`:436`). No engine/labour path consumes the hour.
**Required:** Switching a corn header for this one consumes about one hour of real operator time (capacity and cost), chargeable once per switch.
**Fix:** In `tools/registry/machinery-configure.ts#invoke` (`:361-421`), consume `check.switchHours` through the existing labour/work-order duration path (e.g., debit operator hours on the bound order via `engine/labor.ts#updateWorkerDay` or the scheduler's work-order hour accounting) and persist a `headerSwitchHours` stamp; make the unbound `plannedOnly` case explicit that no time is charged.
- Positive regression: with a live harvest order, call `configure_machine headerId=grain_header_20ft` (from corn header); assert operator hours/work-order required hours increase by 1 and `switchKm=8`.
- Negative regression: repeat the identical configure call with no header change; assert `switchHours=0` and no extra operator hour or distance.

## F-03 (High) — Header width / 8 kph rating do not reach capacity; capacity is caller-controlled

**Current:** `catalog/data/equipment.json:665-666` sets `working_width_m: 6.1`, `working_speed_kph: null`. No engine consumer of `working_width_m` (`grep` in `engine/` empty). `tools/registry-work-orders.ts#createOperationWorkOrder` builds the plan from caller args `implementWidthM` default 6 and `speedKmh` default 6 (`:316-320`); `engine/crop-operations.ts#machinePhysicsForOrder` returns only weight/pressure/lane (`:96-144`). `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph=8` (`engine/machinery.ts:1038`) is an unrelated constant; `harvest_field` accepts 2–12 kph (`tools/registry-work-order-harvest.ts:183-201`).
**Required:** The mounted header's 6.1 m width and 8 kph rating set the harvest ceiling; a caller cannot claim a wider/faster implement to inflate capacity.
**Fix:** In `tools/registry-work-orders.ts#createOperationWorkOrder` (`:316-326`), resolve `implementWidthM`/`speedKmh` from the catalog entry bound to `machine.headerId` (header `working_width_m`, header/combine speed rating) and ignore caller overrides (echo them in `ignoredArgs`); add a matching closed-schema filter in `tools/input-schema-fallbacks.json`.
- Positive regression: create a harvest order on a 10-acre field with this header; assert `plan.areaRateAcH` matches 6.1 m × 8 kph physics.
- Negative regression: submit `implementWidthM: 30, speedKmh: 12`; assert the engine uses 6.1/8, returns `ignoredArgs`, and capacity is unchanged.

## F-04 (High) — Header can be mounted on a non-combine

**Current:** Catalog validation enforces `kind==='header' ⇒ mount==='combine'` only at load (`catalog/equipment.ts:201-204`). Runtime `configure_machine` checks the header record's `kind==='header'` (`tools/registry/machinery-configure.ts:104-118`) but never the target machine's `kind`/`mount`; `checkMachineConfigure` (`engine/machinery.ts:463-524`) has no combine predicate; activation (`tools/registry-work-order-activation.ts:803-883`) repeats the same gap.
**Required:** Mounting this header on a tractor or any non-combine is rejected with `IMPLEMENT_INCOMPATIBLE`.
**Fix:** Add a `headerMount` input (catalog `mount`) to `engine/machinery.ts#checkMachineConfigure` (`:463-524`) and pass `boundEquip?.kind`/`mount` from both `tools/registry/machinery-configure.ts#invoke` (`:143-153`) and `tools/registry-work-order-activation.ts` (`:852-862`); return `IMPLEMENT_INCOMPATIBLE` with reason `header requires combine mount`.
- Positive regression: `configure_machine machineId=<tractor> headerId=grain_header_20ft` → `IMPLEMENT_INCOMPATIBLE`, no `headerId` stamped.
- Negative regression: `configure_machine machineId=<combine> headerId=grain_header_20ft` → `OK`, `headerId` stamped, crop scope honored.

## F-05 (High) — Priced 18% header-mismatch loss is unreachable

**Current:** `engine/harvest.ts#HEADER_MISMATCH_LOSS_PCT = 18` (`:263`), `headerMismatchOutcome` (`:280-294`), applied in `harvestToInventory` only when `input.headerMismatch === true` (`:430-437`). No code sets `headerMismatch:true` on work-order `effectData`; the only read is `effectHeaderMismatch` (`engine/crop-completion.ts:1161`). Live mismatches are refused at order creation (`tools/registry-work-order-harvest.ts:123-159`) and activation (`engine/scheduler/machine-capability.ts:169-200`), where `headerMismatchOutcome` is used only to populate `mismatchLossPct` in the rejection data.
**Required:** A header mismatch on soybeans/corn produces a real 18% bushel loss and dockage when the order is forced through, not merely a numbered notice.
**Fix:** Either (a) add an explicit `mismatchOverride` in `harvest_field` that sets `effectData.headerMismatch=true` after acknowledging `IMPLEMENT_INCOMPATIBLE`, so `harvestToInventory` executes the priced branch (`harvest.ts:430-437`), or (b) remove the priced branch and document that mismatch is a hard rejection with a reported loss estimate (`machine-capability.ts:196-197`).
- Positive regression: with a corn header forced on soybean, harvested lot quantity is exactly `round(yield × 0.82)` and value carries the 5% dockage.
- Negative regression: with `grain_header_20ft` on soybean, no mismatch loss and no rejection.

## F-06 (Medium) — Combine settings: published window not persisted, dual loss paths, unused helper

**Current:** `engine/machinery.ts#COMBINE_SETTING_WINDOWS` (`:1033-1039`) is a frozen constant (4–20 mm, 600–1200 rpm, ≤8 kph) not read from state/config. `engine/harvest.ts#combineSettingsInBounds` (`:242-254`) has no caller. `machine.combineSettings` has a shape/invariant (`engine/state/land-state.ts:59`, `invariants-foundation.ts:324-346`) but no writer; `applyCombineLoss` reads it (`machinery-system.ts:754-775`). Completion stamps `combineLossApplied:true` (`crop-completion.ts:1162`), so the tick pass skips the lot (`machinery-system.ts:796`). Tool bounds are looser (0–30, 400–1500, 2–12; `registry-work-order-harvest.ts:181-202`). Status tool does not show settings.
**Required:** Published windows come from persisted config; settings observable; one settlement path; no unvalidated setting treated as calibrated.
**Fix:** Move `COMBINE_SETTING_WINDOWS` into a persisted config/bundle field read by both `engine/machinery.ts#combineRotorLossPct` and `tools/registry-work-order-harvest.ts` bounds; call `combineSettingsInBounds` at the work-order gate; make `applyCombineLoss` the single debit site by either removing `combineLossApplied` stamping at completion or passing settings-only at completion and applying the tick debit; add `combineSettings` to `get_machinery_status`.
- Positive regression: set concave 30 mm → `COMBINE_SETUP_OUT_OF_BOUNDS` instead of silently pricing; in-window settings → no rotor loss.
- Negative regression: assert exactly one loss debit per lot (no double `combineLossApplied` path) and status exposes the persisted window.

## F-07a (Low) — `repairStructureToolEntries` does not exist

**Current:** No symbol `repairStructureToolEntries` in `src/`, `tests/` or `lat.md/`. `tools/registry/machinery-repair.ts` exports `repairToolEntries` (`:29`) containing `repair_machine` (works on fleet machines including the header, `:30-295`) and `repair_structure` (only `state.structures`, `:297-395`).
**Fix:** Update the prompt/`lat.md` tool map to reference `tools/registry/machinery-repair.ts#repairToolEntries` → `repair_machine` as the header repair path, and state that `repair_structure` is not a machine/header path.
- Positive regression: spec link resolves to a real symbol.
- Negative regression: no agent tries `repair_structure` on a header expecting success.

## F-07b (Medium) — Repeat repair claim is not rejected

**Current:** `tools/registry/machinery-repair.ts#invoke` (`:39-71`) has no `readyTick`/`outOfService` guard. When a header is at full condition but `outOfService:true` after a first repair, the `MACHINE_AT_FULL_CONDITION` branch is skipped (`:65-71`), a 1-cent visit is quoted (`engine/machinery.ts:590-596`), a second ledger post occurs (`:236-262`) and `readyTick` is pushed out (`:217-233`).
**Required:** A second claim while the repair is pending must fail safely with a specific code and no new charge/timer reset.
**Fix:** At `machinery-repair.ts:60-71`, reject when `machine.outOfService === true && (machine.readyTick ?? 0) > state.clock.ticks` with `REPAIR_ALREADY_PENDING` carrying `readyTick`; do not post or mutate.
- Positive regression: first `repair_machine` sets out-of-service; immediate second call → `REPAIR_ALREADY_PENDING`, cash/ledger unchanged, condition unchanged.
- Negative regression: after `readyTick` elapses, a fresh repair at condition <100 succeeds with one charge.

## F-08a (Medium) — Storm damage skips stored headers

**Current:** `engine/infrastructure-assets.ts#applyStructureWeatherDamage` (`:343-429`) iterates only `state.structures`; live caller `engine/events.ts:608-615`.
**Fix:** Extend the helper (or add a sibling `applyMachineStormDamage`) to apply the same severity-scaled condition/write-down to machines stored in a machine shed (`machine.laidUp` or an implement storage seam), with a `MACHINE_STORM_DAMAGE` notice naming `repair_machine`; wire it next to `events.ts:610`.
- Positive regression: a storm event while the header is uncovered reduces its condition/resale and raises a notice.
- Negative regression: covered/laid-up header takes no storm write-down.

## F-08b (Medium) — Cold exposure skips headers (no fuel tank)

**Current:** `engine/machinery-system.ts#applyMachineColdExposure` (`:1064-1136`) returns early for machines with `fuelTankL===undefined` (`:1087`). The header has `fuel_capacity_l:null` (`equipment.json:689`), so `scenario.ts:365-371` does not set `fuelTankL`. An uncovered header in freeze takes no condition loss; a laid-up header is protected by `:1088-1090` but nothing damages the uncovered one.
**Fix:** Remove the `fuelTankL` precondition for implements/kind `header` and use the existing `machineColdExposureLossPct` (`engine/machinery.ts:1011-1028`) with a published header cold-susceptibility band; keep the `laidUp` protection.
- Positive regression: sub-freezing night, header not laid up → condition loss + `MACHINE_COLD_EXPOSURE` notice.
- Negative regression: laid-up header → no loss.

## F-09 (Medium) — Price-figure semantics differ from the persona

**Current:** `equipment.json:672-674` labels 2800000 as `purchase_price_cents`, 1470000 as `used_price_cents`, 63000 as `lease_cents_per_month`. `lease_machine` is a 12-month lease with monthly payments (`tools/registry/machinery.ts:683+`), not a daily hire; there is no daily-hire tool.
**Fix:** In the entity prompt/`lat.md/machinery-labor.md`, label 1470000 as used/replacement market price and 63000 as monthly lease (12-month term); if daily hire is required, add a `hire_machine_days` tool priced from a catalog daily rate.
- Positive regression: a daily-hire probe resolves a real per-day rate.
- Negative regression: no agent books a "day" of hire at the 63000¢ monthly rate.

## F-10 (Medium) — Lodging / tangled stand does not reach header loss

**Current:** Lodging reaches yield quality via `engine/yield.ts#lodgingStressFactor` (`:167-171`) and `agronomy.ts:1004-1077`; `engine/harvest.ts#combineLossFromSettings` (`:189-239`) accepts only settings; there is no lodging field on harvest `effectData`. `buildObservation` publishes `trafficable` (`observe.ts:512,533`) but no lodging readout.
**Fix:** Add `lodgingPct`/`standCondition` to harvest `effectData` from field/stand state, apply a bounded additive header-loss term in `combineLossFromSettings`, and publish a lodging alert before commitment (`engine/observe-alerts.ts`).
- Positive regression: lodged soybean stand shows a higher `rotorLossPct` and lower lot quantity than a standing stand on the same settings.
- Negative regression: standing, stone-free stand at ≤8 kph keeps the base loss.

## F-11 (Low) — No condition-based imminent-service alert

**Current:** Service deadline fires only when `machineHoursUntilService(machine) <= 0` (`engine/observe-alerts.ts:717-727`); a header with engineHours `null` (`equipment.json:909`) keeps `lastServiceEngineHours = engineHours ?? 0` (`scenario.ts:354`), so no hours accumulate for the header. No `condition < X` alert exists; only post-breakdown `MACHINE_BREAKDOWN → repair_machine` (`:1499`).
**Fix:** Add a condition-band alert in `engine/observe-alerts.ts` using `machine.condition` and `GROUNDED_CONDITION` (`engine/machinery.ts:332`) with enabling tool `repair_machine`, before the failure.
- Positive regression: header condition 45 raises an imminent-service alert naming `repair_machine`.
- Negative regression: condition ≥70 raises none.
