# Findings and fixes — Milking parlor (`milking_parlor`)

Ranking: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

All findings are **source-verified**; none was confirmed by a runtime dispatcher probe. Counts: **Critical 2 / High 4 / Medium 5 / Low 1**.

---

## MP-01 — Critical — Milking is an instant, machine-free action, not a parlor work order

`manage_livestock action=collect product=milk` is the only milking path. Its sole machine check is `equipmentId === 'milking_parlor' && machineDelivered(...)` (`src/farmbench/tools/livestock/registry-livestock.ts:723-743`). It reads no `machineId`, `stalls`, `operator`, `hours` or `workOrderId` (`registry-livestock.ts:664-1002`). `construct` is enumerated in `EQUIPMENT_OPERATIONS` and `WORK_ORDER_OPERATIONS` (`src/farmbench/catalog/equipment.ts:28`; `src/farmbench/engine/scheduler/work-orders.ts:32`) but no tool creates a `construct` order and no completion handler settles it. Consequences: no 6-stall concurrency, no 2–3 h/40 cows, no operator-hours, no `checkMachineConfigure` binding, no `machineCapabilityVerdict`, no pause on breakdown, and no wear accrual. A broken or grounded parlor milks identically to a new one.

**Fix.** Add a parlor-bound milking work-order effect: in `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`, require a delivered, non-grounded, non-`outOfService` machine whose `equipmentId === 'milking_parlor'` (or a serviced robotic milker), bind an operator with adequate skill via `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, create/advance a `construct` work order with `hours = head × publishedHoursPer40Cows / 40 × milkingsPerDay`, and gate on a six-cow concurrent-stall seam. Reject with a specific code when stalls, operator or parlor are unavailable.

- **Positive regression:** with a delivered, serviced parlor, a skilled operator and ≤6 cows in session, collect consumes the published operator-hours and cow-time, draws product units, mints one lot and posts one ledger entry.
- **Negative regression:** with 7 concurrent cows, no operator, a grounded (condition <40) or `outOfService` parlor, collect returns `PARLOR_BUSY`/`NO_OPERATOR`/`MACHINE_OUT_OF_SERVICE`, leaves herd units, milk lots, cash and machine state unchanged, and names the enabling tool.

## MP-02 — Critical — Milking never wears the parlor, so wear/service/breakdown/repair/cold-start are dead for this entity

`applyMachineWear` is called only for machines attached to a progressed work order (`src/farmbench/engine/machinery-system.ts:159-166,232,249`) and in scheduler tillage settlement (`src/farmbench/engine/scheduler/index.ts:1597`). `collectLivestock` stamps only `lastMilkDay`/`lastMilkYear`/`missedMilkings` on the herd (`registry-livestock.ts:930-941`) and never touches `engineHours`, `condition` or `resaleValueCents`. A bought parlor stays at condition 100 / 0 hours forever; a used one stays at 58 / 2000 hours. Therefore `machineHoursUntilService` never counts down, `breakdownHazard` never rolls from milking, `machineWorkRateFactor` never slows milking, `coldStartFailureRisk` never rolls (no fuel tank), and `applyMachineColdExposure` skips it (`machinery-system.ts:1086-1088`).

**Fix.** In the new parlor-bound milking handler call `applyMachineWear(machine, {hours, wearFactor: freezing ? COLD_WEAR_MULTIPLIER : 0.5, weather})` with a parlor-specific `MachineWeatherContext`, write the result into `state.machinery.machines`, and feed `rollBreakdown`/`machineHoursUntilService` from those hours. Give the parlor an explicit cold-regime seam (or document that it is not fuel-driven and add a non-fuel cold-start gate).

- **Positive regression:** a 40-cow 2× day adds the published wear delta to condition and engine hours, recomputes resale once, and decrements hours-until-service; a frozen-weather day uses the 2× cold factor.
- **Negative regression:** a day with no milking leaves condition, hours, resale and service counter unchanged; no breakdown is rolled for an idle parlor.

## MP-03 — High — Leasing mints a permanent free parlor and defeats the auction lease guard

`lease_machine` creates a full machine object with `resaleValueCents: 0`, `fullConditionValueCents: 0`, `purchaseCostCents: 0` and expiry fields (`src/farmbench/tools/registry/machinery.ts:785-811,834-835`). `machineryLeaseNight` only posts rent and deletes schedule rows (`src/farmbench/engine/finance/obligations-night.ts:335-383`); no code reads `leaseExpiryYearIndex/Day` or removes the machine. The auction guard `machine.leased === true` (`src/farmbench/tools/registry/machinery-auction.ts:44-50`) never fires because `leased: true` is written only into the tool's *return data* (`registry/machinery.ts:821`), not onto the machine. After 12 months the agent keeps a usable, NAV-free, auctionable parlor at zero further cost.

**Fix.** Stamp `leased: true` on the machine object in `lease_machine.invoke`; read `leaseExpiryYearIndex/leaseExpiryDay` in `machineryLeaseNight` (or a new Night seam) to remove the machine at expiry and emit a lease-return notice; make `machineCapabilityVerdict` and the collect gate refuse a machine past expiry.

- **Positive regression:** exactly 12 `lease_payment` rows post, the machine is usable until expiry, and at the expiry tick it is removed, NAV drops by its carrying value and `collect` returns `PREREQUISITE`.
- **Negative regression:** `list_machine_auction` on a currently leased parlor returns `LEASED_MACHINE` and creates no listing; a duplicate `settle_machine_auction` returns `AUCTION_CLOSED`.

## MP-04 — High — Parlor condition never changes saleable milk; per-cow state is not written by milking

Nightly milk quantity is `dailyMilkKg(...)` with `milkingsPerDay`, mastitis, feed and tank factors (`src/farmbench/engine/livestock-tick.ts:1032-1049`; `src/farmbench/engine/livestock-tick-helpers.ts:513-539`). Neither reads machine condition; `machineWorkRateFactor` is consulted only by scheduler work orders (`src/farmbench/engine/scheduler/index.ts:600`). `collectLivestock` writes herd-level `lastMilkDay/Year` only (`registry-livestock.ts:930-941`); individual `milkLbDay`/`scc` are stamped at animal creation in realism detail (`src/farmbench/engine/livestock-cohorts.ts:306-322`), not by a milking, and `saleBlocked` is a computed result, not a persisted cow field. A condition-60 parlor therefore produces identical saleable milk to a condition-90 parlor.

**Fix.** Feed `machineWorkRateFactor(condition)` and a condition-based quality factor into `productUnitsPerHead` (`livestock-tick-helpers.ts:513-539`) via a persisted `herd.milkingParlorMachineId`; on each collect, write per-cow `milkLbDay`, `scc`, component and `saleBlocked` seams on `AnimalState` and stamp the machine used.

- **Positive regression:** with identical herds, a parlor at condition 60 yields materially fewer saleable lb and lower cash than one at 90; collect stamps each cow's milk/SCC/component/block state.
- **Negative regression:** with no parlor, collect is rejected; with a dry/off-season herd, no per-cow state changes and no lot is minted.

## MP-05 — High — No parlor calibration seam exists

`CALIBRATION_KINDS = ['planter','sprayer','combine','tyres']` with intervals 365/180/365/365 (`src/farmbench/engine/calibration.ts:35-40,55-63`). `calibrate_equipment` rejects any other kind (`src/farmbench/tools/registry/machinery-logistics.ts:77-91`) and `applyCalibrationConsequences` handles only spray over-application, planter population error and tyre burn (`src/farmbench/engine/machinery-system.ts:620-715`). Vacuum/liner settings are not modelled anywhere, so no calibration can drift, debit or be corrected.

**Fix.** Add `'milking_parlor'` to `CalibrationKind`, an interval and worker-hours entry in `calibration.ts`, a `vacuumKpa`/`linerHours` seam on `MachineState`, and a branch in `applyCalibrationConsequences` that reduces component quality / raises SCC when overdue; expose it through `calibrate_equipment`.

- **Positive regression:** an overdue parlor calibration lowers saleable component value and raises a `CALIBRATION_STATUS` notice; `calibrate_equipment kind:'milking_parlor'` restores output and posts the labour/fee once.
- **Negative regression:** calibrating a planter leaves milk state unchanged; a fresh parlor calibration applies no debit.

## MP-06 — High — Service and breakdown pricing are live but never triggered by parlor work

Service is driven by the agent-set `maintenanceScheduled` flag (`src/farmbench/tools/registry/machinery.ts:636-678`) and `runScheduledMaintenance` restores condition to 100 at 2% of full value + 12,000¢ plus parts (`src/farmbench/engine/machinery-system.ts:1139-1234`). `machineHoursUntilService` (100 h) and `MACHINE_SERVICE_DISTANCE_KM` (500) are advisory only; the 500 km odometer is `realism_v1`-only and work-order-bound (`machinery-system.ts:973-988`). Because milking adds no hours (MP-02), the parlor neither becomes due nor needs service to keep working.

**Fix.** Drive `maintenanceScheduled` eligibility from `machineServiceOverdue`/`MACHINE_SERVICE_DISTANCE_KM` in `schedule_maintenance.invoke`, and feed milking hours into both counters in the handler from MP-01/MP-02.

- **Positive regression:** after 100 milking-hours the tool emits a due notice and Night service restores condition/counters once with one balanced posting.
- **Negative regression:** before 100 h (or with no milking hours) service is rejected as `SERVICE_NOT_DUE` and posts no cash.

## MP-07 — Medium — 3× cadence is handler-reachable but absent from the exported provider schema

`set_milking` reads `timesPerDay`/`times_per_day` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:911-939`), but those keys are absent from the `manage_livestock` provider key list (`src/farmbench/tools/input-schema-fallbacks.json`) and from `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts:574-590`). Dispatch validation uses a separate broad key set that does include them (`src/farmbench/tools/registry.ts:221-240`; `src/farmbench/runner/tool-validation.ts:54-70`), and providers are built from `exportToolSchemas()` (`src/farmbench/providers/prompt.ts:732-751`). A schema-driven agent therefore cannot select 3× milking even though its 15% yield / doubled mastitis tradeoff is implemented.

**Fix.** Add `timesPerDay` and `times_per_day` to `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` in `src/farmbench/tools/input-schema-fallbacks.json` with integer typing in `toolArgSchema`, or declare a closed `inputSchema` on `manage_livestock` enumerating the cadence key.

- **Positive regression:** `exportToolSchemas()` for `manage_livestock` lists `timesPerDay`; a native call with `timesPerDay: 3` sets `herd.milkingsPerDay = 3` and raises the Night mastitis draw to 0.008.
- **Negative regression:** `timesPerDay: 4` returns `VALIDATION_ERROR`; the provider schema still rejects unknown keys.

## MP-08 — Medium — The 6-stall cap and housing capacity are catalog strings, not parlor constraints

The parlor row's "6-stall" appears only in `name` (`src/farmbench/catalog/data/equipment.json:827-828`); no stall field exists on `MachineState` or the catalog schema (`MachineSchema`, `src/farmbench/catalog/equipment.ts:86-125`). Dairy housing cap is a species-level 40 head (`src/farmbench/engine/livestock-constants.ts:7-15`) enforced at purchase by `checkHousingCapacity` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1172`), not by the parlor. No concurrency or over-capacity code exists on collect.

**Fix.** Add `stalls: 6` to the catalog row/`MachineSchema`, persist `parlorStalls` on `MachineState`, enforce a current-session cow count in the MP-01 handler, and reject with `PARLOR_OVER_CAPACITY` naming the waiting order.

- **Positive regression:** six concurrent cows milk; a seventh is queued/rejected with an actionable code and no units consumed.
- **Negative regression:** a herd of 40 with 2× cadence is spread across permitted sessions rather than milked instantaneously.

## MP-09 — Medium — Best/worst yard conditions are invisible at milking and cannot be forced

`weatherWearMultiplier` (mud ×2.5, frozen ×1.6, forced ×1.5) and `isFreezingSeason` are evaluated only from a progressed field work order's soil/weather context (`src/farmbench/engine/machinery.ts:95-118`; `src/farmbench/engine/machinery-system.ts:97-140,168-180`). `collectLivestock` has no weather/floor/force argument and no pre-milking readout of mud, ice, vacuum or heat stress (`registry-livestock.ts:664-743`). `observe-alerts.ts:940-946` can warn about `mudWorkHours`, but a parlor never accumulates them.

**Fix.** Add a `MachineWeatherContext` plus `force` argument to the MP-01 handler, surface parlor-floor/approach conditions in `buildObservation`/`get_machinery_status`, and price forced bad-condition milking through `weatherWearMultiplier` and `terrainFuelUplift`.

- **Positive regression:** a muddy/icy approach with `force: true` posts the documented wear delta and a specific notice; a rejected forced attempt leaves state unchanged.
- **Negative regression:** a clean, dry, level floor applies the 1× baseline with no hidden penalty.

## MP-10 — Medium — No bulk-tank buffer blocks milking when full

`storageCapacityAvailable` is a bin-capacity helper (`src/farmbench/engine/storage-logistics.ts:229-234`) with no dairy caller. `collectLivestock` draws and mints milk lots without checking any tank capacity or cooler capacity; only temperature is checked (`registry-livestock.ts:821-893`). The advertised "bulk-tank buffer blocks milking when full" therefore has no live gate.

**Fix.** Add a persisted bulk-tank capacity/used seam, check `storageCapacityAvailable` (or a milk-specific equivalent) in the collect handler before drawing units, and emit `TANK_FULL` with the next enabling tool.

- **Positive regression:** a full tank returns `TANK_FULL`, leaves units/lots/cash unchanged, and `buildObservation` discloses the next empty/shipping action.
- **Negative regression:** available capacity admits the draw and updates the used volume once.

## MP-11 — Low — Published service triggers are advisory and the named `configureToolEntries` symbol does not exist

`machineHoursUntilService`/`MACHINE_SERVICE_DISTANCE_KM` are read by observations and notices only (`src/farmbench/engine/observe-alerts.ts:717-720`); `schedule_maintenance` is an ungated Evening intent. `applyCalibrationConsequences` is a private function with no parlor branch (`machinery-system.ts:620`). The prompt's `configureToolEntries` is actually exported as `configureMachineToolEntry` (`src/farmbench/tools/registry/machinery-configure.ts:19`), a symbol-level drift that makes the advertised configure surface easy to misread.

**Fix.** Wire the service triggers per MP-06 and update the design docs/prompt references to the real exported name; if a plural barrel is wanted, add `configureToolEntries` as a re-export in `src/farmbench/tools/registry/machinery.ts`.

- **Positive regression:** the named export resolves from the tool barrel and service-due state gates scheduling.
- **Negative regression:** the old plural name still resolves for existing consumers (aliased), and no duplicate tool registration is introduced.

## MP-12 — Medium — Duplicate parlors can be bought and always-on observation omits condition/downtime

`buy_machine` and `lease_machine` reject only a repeated `machineId`, not a repeated `equipmentId` (`src/farmbench/tools/registry/machinery.ts:356-363,726-733`), so multiple `milking_parlor` machines are legal. `buildObservation.infrastructure.machines` publishes only cold-start, laid-up, freezing and mud fields (`src/farmbench/engine/observe.ts:1433-1441`), omitting condition, `outOfService` and `readyTick` that `get_machinery_status` has.

**Fix.** Reject a second `milking_parlor` acquisition unless the existing machine is sold/expired, and add `condition`, `grounded` and `readyTick` to the observation machines view with a repair hint.

- **Positive regression:** a second parlor purchase returns `DUPLICATE_EQUIPMENT`; observation shows `condition: 35, grounded: true, readyTick: …` and an enabling repair tool.
- **Negative regression:** replacing a sold parlor is allowed; an owner-only farm with no machines still observes an empty fleet without error.
