# Findings and fixes — `corn_header_8row`

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/` (no runtime probe). Counts: **Critical 0 · High 6 · Medium 8 · Low 1**. Prior audits were consulted only for ID/probe context; current status is re-derived from source.

---

## F-01 (High) — Published 700000¢ opening resale is not the persisted resale

**Current:** `catalog/data/equipment.json:913-916` publishes condition 60 / `resale_value_cents: 700000`. `engine/scenario.ts#STARTING_FLEET_VALUE_FACTOR = 0.6` (`:42`) and the opening-fleet mapper (`:356-364`) persist `resaleValueCents = 700000 × 60 × 0.6 / 100 = 252000` and `fullConditionValueCents = 420000`. `resaleValueAtCondition` (`engine/machinery.ts:266-278`) and NAV (`engine/scoring.ts:461-462`) consume 252000. The persona's "published 700000¢ resale at condition 60" is not the persisted truth.
**Required:** the published figure must be the condition-60 resale, or docs must state the 0.6 basis and publish 252000¢.
**Fix:** in `engine/scenario.ts#STARTING_FLEET_VALUE_FACTOR` / starting-fleet mapping, stop condition-scaling when catalog `resale_value_cents` is already condition-adjusted (factor 1 for headers), **or** update `lat.md/machinery-labor.md` and the entity prompt to state 252000¢ opening resale / 420000¢ full-condition basis.
- Positive regression: open `standard`, call `get_machinery_status`; assert `resaleValueCents === 700000` at condition 60 (or documented 252000 with basis 420000).
- Negative regression: assert opening machinery NAV does not silently lose 448000¢ versus the published basis; fail if docs still claim 700000 as persisted resale.

## F-02 (High) — `HEADER_SWITCH_HOURS` is reported, never charged

**Current:** `engine/machinery.ts#HEADER_SWITCH_HOURS = 1` (`:433`) feeds `checkMachineConfigure` switch hours (`:514-516`); the only consumers are the `configure_machine` result payload (`tools/registry/machinery-configure.ts:416-417`) and `switchKm` added to an active order's distance (`registry-work-order-activation.ts:643-658`). No operator-hour or capacity consumer exists; `SWITCH_TRAVEL_KMH = 8` (`:436`) is the trip speed, not a cutting rating.
**Required:** exchanging a grain header for this one consumes about one hour of real operator time, charged once.
**Fix:** in `tools/registry/machinery-configure.ts#invoke` (`:361-421`), debit `check.switchHours` through `engine/labor.ts#updateWorkerDay` / the scheduler's work-order hour accounting and persist a `headerSwitchHours` stamp; make the unbound `plannedOnly:true` case explicitly charge nothing.
- Positive regression: with a live harvest order, call `configure_machine headerId=corn_header_8row` after a grain header; assert operator/order hours increase by 1 and `switchKm = 8`.
- Negative regression: repeat the identical configure with no header change; assert `switchHours = 0`, no extra operator hour and no extra distance.

## F-03 (High) — Header width / 8 kph rating do not reach capacity

**Current:** `catalog/data/equipment.json:699-700` sets `working_width_m: 6.1`, `working_speed_kph: null`. `tools/registry-work-orders.ts#createOperationWorkOrder:316-326` builds the plan from caller args `implementWidthM` default 6 and `speedKmh` default 6; neither key is in the provider schema inventory (`input-schema-fallbacks.ts`), so a provider always gets 6 m / 6 kph while direct callers can inflate capacity. `engine/physics.ts#planOperation:66-78` uses those values.
**Required:** the mounted header's 6.1 m width and a published ~8 kph rating set the harvest ceiling; a caller cannot claim a wider/faster implement.
**Fix:** in `tools/registry-work-orders.ts#createOperationWorkOrder` (`:316-326`), resolve `implementWidthM`/`speedKmh` from the catalog entry bound to `machine.headerId` and ignore caller overrides (echo in `ignoredArgs`); add schema filtering in `tools/input-schema-fallbacks.ts`.
- Positive regression: create a harvest order on a fixed field with this header; assert `areaRateAcH` matches 6.1 m × 8 kph physics.
- Negative regression: submit `implementWidthM: 30, speedKmh: 12`; assert engine uses 6.1/8, returns `ignoredArgs`, and capacity is unchanged.

## F-04 (High) — Header can be mounted on a non-combine

**Current:** catalog validation enforces `kind === 'header' ⇒ mount === 'combine'` only at load (`catalog/equipment.ts#validateMachine:201-205`). Runtime `configure_machine` checks the header record's `kind` (`tools/registry/machinery-configure.ts:104-118`) but never the target machine's `kind`/`mount`; `engine/machinery.ts#checkMachineConfigure:463-524` has no combine predicate; activation repeats the gap (`registry-work-order-activation.ts:852-883`).
**Required:** mounting this header on a tractor/truck is rejected with `IMPLEMENT_INCOMPATIBLE`.
**Fix:** add `headerMount`/power-unit kind to `engine/machinery.ts#checkMachineConfigure` (`:463-524`) and pass `boundEquip?.kind ?? boundEquip?.mount` from both `tools/registry/machinery-configure.ts#invoke:143-153` and `tools/registry-work-order-activation.ts:852-862`; return `IMPLEMENT_INCOMPATIBLE` reason `header requires combine mount`.
- Positive regression: `configure_machine machineId=<tractor> headerId=corn_header_8row` → `IMPLEMENT_INCOMPATIBLE`, no `headerId` stamped.
- Negative regression: same call with a combine → `OK`, header stamped and crop scope honored.

## F-05 (High) — Priced 18% soybean-mismatch loss is unreachable

**Current:** `engine/harvest.ts#HEADER_MISMATCH_LOSS_PCT = 18` and `#headerMismatchOutcome:280-294` apply loss + 5% dockage only when `input.headerMismatch === true` (`:430-437`). No work-order builder sets `effectData.headerMismatch`; the only read is `effectHeaderMismatch` at `crop-completion.ts:1161`. Live mismatches are refused at creation (`tools/registry-work-order-harvest.ts:123-159`) and at activation (`engine/scheduler/machine-capability.ts:169-200`, where the priced value only fills `mismatchLossPct` in rejection data); `maybeActivateCropWorkOrder` then converts that rejection into `QUEUED` (`registry-work-orders.ts:1517-1529`). The defining mismatch case never reaches a lot or a sale price.
**Required:** forcing this header on soybeans/small grains produces a real 18% bushel loss and dockage, or the priced branch is removed and the hard rejection documented honestly.
**Fix:** (a) add an explicit `mismatchOverride` in `harvest_field` that sets `effectData.headerMismatch = true` after acknowledging `IMPLEMENT_INCOMPATIBLE` (so `harvestToInventory:430-437` executes), and stop re-queueing that rejection at `registry-work-orders.ts:1517-1529`; or (b) delete the priced branch and document mismatch as a hard rejection with a reported estimate.
- Positive regression: corn header forced on soybeans → lot quantity `round(yield × 0.82)`, value carries 5% dockage, and the loss is visible on `sell_spot`.
- Negative regression: grain header on soybeans → no mismatch loss and no rejection; corn header on corn → no loss.

## F-06 (Medium) — Combine settings: published window not persisted, no writer, dual debit paths

**Current:** `engine/machinery.ts#COMBINE_SETTING_WINDOWS:1033-1039` is a frozen constant; `machine.combineSettings` has a type/invariant (`state/land-state.ts:59`, `invariants-foundation.ts:324-346`) but **no writer** in `src/`; `harvest.ts#combineSettingsInBounds:242-258` has no caller. Tool bounds are looser (0–30 mm, 400–1500 rpm, 2–12 kph; `registry-work-order-harvest.ts:181-202`). Completion prices settings loss (`crop-completion.ts:995-999`) and stamps `combineLossApplied:true` (`:1162`), so the tick path `machinery-system.ts#applyCombineLoss:736-819` skips the lot (`:796`) — no double debit, but two authorities. Status tools do not expose settings.
**Required:** one persisted window and one settlement debit; settings observable; out-of-window settings rejected or priced consistently.
**Fix:** move `COMBINE_SETTING_WINDOWS` into a persisted catalog/config field read by `combineRotorLossPct` and the work-order gate; call `combineSettingsInBounds` at `registry-work-order-harvest.ts:181-219`; make `applyCombineLoss` the single debit site (stop stamping `combineLossApplied` at completion or pass settings-only there); add `combineSettings` to `get_machinery_status`.
- Positive regression: concave 30 mm → `COMBINE_SETUP_OUT_OF_BOUNDS`; in-window settings → no rotor loss; status shows persisted windows.
- Negative regression: assert exactly one loss debit per lot (no double `combineLossApplied` path).

## F-07a (Low) — `repairStructureToolEntries` does not exist

**Current:** no symbol `repairStructureToolEntries` in `src/`, `tests/` or `lat.md/`. `tools/registry/machinery-repair.ts#repairToolEntries:29` contains `repair_machine` (works on any fleet machine, including the header, `:30-295`) and `repair_structure` (structure-only, `:297-395`).
**Fix:** update the prompt/`lat.md/` tool map to reference `tools/registry/machinery-repair.ts#repairToolEntries → repair_machine` for the header, and state `repair_structure` is not a machine path.
- Positive regression: spec link resolves to a real exported symbol.
- Negative regression: no agent calls `repair_structure` on a header expecting success.

## F-07b (Medium) — Repeat repair claim is not rejected

**Current:** `tools/registry/machinery-repair.ts#invoke:39-71` has no `readyTick`/`outOfService` pending guard. At full condition but `outOfService:true` after a first repair, `MACHINE_AT_FULL_CONDITION` is skipped (`:65-71`), a minimal visit is quoted and a second ledger post + timer push occurs (`:217-262`). The dispatcher's content-hash idempotency only dedupes an identical `callId`; a distinct call recharges.
**Required:** a second claim while a repair is pending fails safely with a specific code and no new charge/timer reset.
**Fix:** at `machinery-repair.ts:60-71`, reject when `machine.outOfService === true && (machine.readyTick ?? 0) > state.clock.ticks` with `REPAIR_ALREADY_PENDING` carrying `readyTick`; do not post or mutate.
- Positive regression: first `repair_machine` sets out-of-service; immediate second call → `REPAIR_ALREADY_PENDING`, cash/ledger/condition unchanged.
- Negative regression: after `readyTick` elapses, a fresh repair at condition <100 succeeds with one charge.

## F-08a (Medium) — Storm damage skips stored headers

**Current:** `engine/infrastructure-assets.ts#applyStructureWeatherDamage:343-429` iterates only `state.structures`; live caller `engine/events.ts:608-615`. A header stored in the shed takes no storm condition/write-down; only `applyFloodAssetExposure:466-537` touches machines, gated on an active flood plus overdue open flood incident (`events.ts:617-634`).
**Fix:** extend the helper (or add `applyMachineStormDamage`) to apply severity-scaled condition/write-down to laid-up/stored machine entries, with a `MACHINE_STORM_DAMAGE` notice naming `repair_machine`; wire beside `events.ts:610`.
- Positive regression: storm event with an uncovered header → condition/resale drop + notice.
- Negative regression: covered/laid-up header → no storm write-down.

## F-08b (Medium) — Cold exposure skips headers (no fuel tank)

**Current:** `engine/machinery-system.ts#applyMachineColdExposure:1064-1136` returns early for `fuelTankL === undefined` (`:1087`). The header's `fuel_capacity_l: null` (`equipment.json:716`) means `scenario.ts:348-371` sets no tank. An uncovered header in freeze loses no condition; `laidUp` protection (`:1088-1090`) therefore protects nothing.
**Fix:** drop the `fuelTankL` precondition for implements/kind `header` and use `machineColdExposureLossPct` with a published header cold-susceptibility band; keep `laidUp` protection.
- Positive regression: sub-freezing night, header not laid up → condition loss + `MACHINE_COLD_EXPOSURE` notice.
- Negative regression: laid-up header → no loss.

## F-09 (Medium) — Price-figure semantics differ from the persona

**Current:** `equipment.json:706-708` labels 2200000 as `purchase_price_cents`, 1155000 as `used_price_cents`, 49500 as `lease_cents_per_month`. `leaseMachineCostCents` (`equipment-acquisition.ts:71-76`) is monthly×months; there is no daily-hire tool. The persona calls 1155000 "replacement/finance" and 49500 "daily hire".
**Fix:** label 1155000 as used-market price and 49500 as monthly lease in the entity prompt and `lat.md/machinery-labor.md`; if daily hire is required, add a `hire_machine_days` tool priced from a catalog daily rate.
- Positive regression: a daily-hire probe resolves a real per-day rate.
- Negative regression: no agent books a "day" of hire at the 49500¢ monthly rate.

## F-10 (Medium) — Lodging / tangled stand does not reach header loss

**Current:** lodging reaches yield via `engine/yield.ts#lodgingStressFactor:167-171` and weather-derived lodging (`:356`), but `engine/harvest.ts#combineLossFromSettings:189-239` accepts only settings; there is no lodging/stand-condition field on harvest `effectData`. `buildObservation` publishes `trafficable` but no lodging readout.
**Fix:** add `lodgingPct`/`standCondition` to harvest `effectData` from field/stand state, apply a bounded additive header-loss term in `combineLossFromSettings`, and publish a lodging alert before commitment (`observe-alerts.ts`).
- Positive regression: lodged corn stand shows higher `rotorLossPct` and lower lot quantity than a standing stand at identical settings.
- Negative regression: standing, stone-free stand at ≤8 kph keeps the base loss.

## F-11 (High) — Header never wears or grounds on the normal combine-bound path

**Current:** the machinery tick finds an operating order only where `order.machineId === machine.machineId` (`engine/machinery-system.ts:159-166`); `hours = 0` for every other fleet machine and the machine is returned unchanged (`:167`). A harvest order binds one machine (the combine), so the separately-inventoried header never receives `applyMachineWear`, `breakdownHazard`, `rollBreakdown` or `outOfService`. `machine-capability.ts:74-92` checks `machineGrounded` only on the bound machine and looks up the header in the catalog (not `state.machinery`), so a grounded header cannot block work. `equipment.json:914` also gives the header `engine_hours: null`, so no service clock accumulates.
**Required:** wear from actual header work hours/acres, condition-driven hazard, and grounding that removes the header from usable capacity.
**Fix:** bind both power unit and header on harvest orders (add `headerMachineId` to work-order state) and have `createMachinerySystem` apply `applyMachineWear`/`rollBreakdown` to the header machine from the same `lastProgressHours`; make `machineCapabilityVerdict` check the header machine's `machineGrounded` and `outOfService` from `state.machinery`, not just the catalog.
- Positive regression: after 20 header work-hours, header condition drops, hazard rises, and a condition-<40 header yields `MACHINE_OUT_OF_SERVICE` at activation.
- Negative regression: with the combine bound but no header hours, header condition is unchanged and no false grounding occurs.

## F-12 (Medium) — No condition-based imminent-service alert for headers

**Current:** service alerts fire only when `machineHoursUntilService(machine) <= 0` (`engine/observe-alerts.ts:717-727`; `machinery.ts#machineHoursUntilService:155-163`). A header with `engine_hours: null` (`equipment.json:914`) keeps `lastServiceEngineHours = 0` and accumulates no hours on the normal path (F-11); no `condition < X` alert exists before failure.
**Fix:** add a condition-band alert in `engine/observe-alerts.ts` keyed on `machine.condition` and `GROUNDED_CONDITION` (`machinery.ts:332`) with enabling tool `repair_machine`, published before the breakdown.
- Positive regression: header condition 45 → imminent-service alert naming `repair_machine`.
- Negative regression: condition ≥70 → no alert.

## F-13 (Medium) — Harvest lot bypasses bin-capacity and moisture gates

**Current:** `crop-completion.ts:1348` appends the graded lot to `state.inventory` unconditionally. `storageCapacityAvailable` (`storage-logistics.ts:229-234`) and `binEntryAllowed` (`drying.ts:740`) only gate explicit `manage_storage` / `bin_entry` actions (`tools/registry/storage.ts:711-717,1128-1156`; `tools/registry/operations.ts:476`); `advanceWetHoldingClocks` (`storage-logistics.ts:263-313`) is driven from `market-system.ts:233` for lots that already carry a holding clock. The header's wet output is credited without a bin check at harvest.
**Required:** delivered lots are gated by bin headroom, safe moisture and entry safety, and above-safe-moisture lots start a wet-holding clock.
**Fix:** in `crop-completion.ts:1348`, route the lot through the storage-capacity/moisture gate (or refuse with a specific `BIN_FULL` / `MOISTURE_UNSAFE` code and a `manage_storage` enabling tool) and stamp `wetHoldingHours`/`wetHoldingLimitHours` when moisture exceeds `safeStorageMoisture`.
- Positive regression: full bin or unsafe moisture → specific rejection, no inventory credit, enabling tool named.
- Negative regression: dry lot with bin headroom → lot credited with a storage structure and no wet clock.
