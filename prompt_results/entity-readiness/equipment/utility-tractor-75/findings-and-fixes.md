# Findings and fixes — `utility_tractor_75`

All findings were formed source-first from the current `src/` tree; no prior audit was used for status. Evidence labels: **S** = source-verified, **C** = committed-artifact, **R** = runtime-probed (none), **H** = historical. No `Critical` finding (no core-loop blocker, state corruption, harness crash, or money mint source-verified). Counts: **High 3 / Medium 7 / Low 3**.

---

## High

### UT75-001 — Work-order binding admits an over-tier / wrong-capability tractor (High, S)

**Location:** `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68-220` — fleet-wide capability union at `:108-118` (`fleetCaps.has(order.operation)`) and per-machine capability check only for `spray`/`harvest` at `:122-140`; power/required-power is never checked here. `tools/registry-work-order-activation.ts#resolveMachineBinding:852-869` calls `checkMachineConfigure` with `requiredPowerHp: attachmentRec?.required_power_hp ?? null`, so the power gate only fires when an explicit `attachmentId` is supplied. Result: a T1/75 hp machine whose catalog capabilities are `["transport_machine"]` can be bound by `activate_work_order` or scheduler auto-dispatch to `plant`, `till`, `fertilize`, `transport_machine`, etc., without any per-machine capability/power validation. This defeats "no implement silently binds to a tractor that cannot power it."

**Fix:** In `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, resolve `machine.equipmentId` in the catalog and require that the bound machine (and its configured attachment from `machine.attachmentId ?? machine.configure?.attachmentId`) carries the operation capability and satisfies `power_hp >= required_power_hp`; return `IMPLEMENT_INCOMPATIBLE` otherwise, mirroring `engine/machinery.ts#checkMachineConfigure:483-509`. In `tools/registry-work-order-activation.ts#resolveMachineBinding`, default the attachment to the machine's stamped `attachmentId` when the order is non-transport and the catalog lists tractor-mounted implements for the operation, so binding cannot silently use an unconfigured power unit.

- **Positive regression:** configure a 75-hp T1 tractor with a ≤75-hp planter, activate a `plant` order → `machineCapabilityVerdict.ok === true` and crop stand persists.
- **Negative regression:** attempt to bind the bare 75-hp tractor to a `plant` order requiring a 150-hp implement, with no `attachmentId` → `IMPLEMENT_INCOMPATIBLE` and unchanged `state`.

### UT75-002 — `get_machinery_status` reports cold-start risk backwards (High, S)

**Location:** `tools/registry/machinery.ts:279-281`:
```
coldStartRiskPct:
  machine.coldStartRiskPct ??
  coldStartFailureRisk(machine.winterDiesel !== true, freezing),
```
`engine/machinery.ts#coldStartFailureRisk:997-1004` returns `0` when its first argument is `true` (winter diesel) and `0.25` when `false`. Passing `!winterDiesel` inverts the answer. For a winter-diesel tractor on a freezing day (where the tick stamps no risk because `coldRisk === 0`), status reports **25%** failure risk; for summer diesel on a non-freezing day it correctly reports 0, and for summer diesel on a freezing day the tick stamps 0.25 so the fallback is not used. The tick itself is correct (`engine/machinery-system.ts:182-185` uses `machine.winterDiesel === true`), so the defect is isolated to observation.

**Fix:** Change argument to `coldStartFailureRisk(machine.winterDiesel === true, freezing)` at `tools/registry/machinery.ts:281`, matching `engine/machinery-system.ts:184`.

- **Positive regression:** winter diesel + freezing → `get_machinery_status.coldStartRiskPct === 0`.
- **Negative regression:** summer diesel + freezing → `coldStartRiskPct === 0.25` and `FUEL_GELLING_RISK` notice; no false alarm for winter-grade fuel.

### UT75-003 — 30 kph travel rating is catalog-only, never simulated (High, S)

**Location:** `catalog/data/equipment.json` tractor `working_speed_kph: 30`; schema `catalog/equipment.ts:101`. Repository-wide search finds no consumer of `working_speed_kph` outside the schema. Work-order planners hardcode speeds: `tools/registry/scheduler.ts:670-673` uses `speedKmh: 6`; `tools/registry-work-order-zones.ts:241` builds a plan from a caller-supplied implement; `engine/machinery-system.ts#SWITCH_TRAVEL_KMH` is a fixed 8 kph constant (`engine/machinery.ts:436`). The advertised 30 kph road/travel speed therefore has no effect on time, distance, or fuel.

**Fix:** Resolve a per-machine travel speed from the catalog by `machine.equipmentId` in a shared helper (e.g. `engine/machinery.ts#travelSpeedKphFor`) and pass it to `planOperation` callers and to the switch-trip calculation in `tools/registry/machinery-configure.ts:366-391`, with the catalog `working_speed_kph` taking precedence over any hardcoded fallback.

- **Positive regression:** a 30 kph tractor covers a fixed 30 km haul in the engine-derived 1 h and the order's `remainingDistanceKm` falls accordingly.
- **Negative regression:** a tractor with a lower catalog speed takes longer for the same distance; removing the catalog entry falls back, never silently reusing 6/8 kph.

---

## Medium

### UT75-004 — Attach/header switch hours are reported but not consumed (Medium, S)

**Location:** `engine/machinery.ts:431-436` defines 0.5 h attach / 1 h header / 8 kph; `#checkMachineConfigure:514-523` computes `switchHours`/`switchKm`. `tools/registry/machinery-configure.ts:366-391` adds `switchKm` to the bound order's `totalDistanceKm`/`remainingDistanceKm` but never debits `switchHours` from available field hours or `lastProgressHours`; `:416` only returns the number in `data`.

**Fix:** In `configure_machine`, when a live order is bound, persist a switch-time debit (e.g. add a bounded `switchHoursPending` field consumed by `engine/scheduler/index.ts#runScheduler` as lateness, or increase `order.remainingDistanceKm` by `switchHours × SWITCH_TRAVEL_KMH` **and** reduce the order's usable field hours by `switchHours`). Keep the yard-preview path unchanged.

- **Positive:** swapping an attachment on an active order increases required time by exactly 0.5 h; header swap by 1.0 h, observable in order progress.
- **Negative:** a `plannedOnly` configure (no bound order) changes no order hours; duplicate swaps with no change yield `switchHours === 0`.

### UT75-005 — 500 km service interval is dead; 100-hour service is not a hard gate (Medium, S)

**Location:** `engine/machinery.ts#machineServiceOverdue:406-408` and `#MACHINE_SERVICE_DISTANCE_KM:338` have no callers; `#recordMachineDistanceKm:1375-1390` returns the machine unchanged outside `realism_v1`; `engine/machinery-system.ts#applyMachineOdometer:973-988` is `realism_v1`-only. The 100-hour clock is exposed (`tools/registry/machinery.ts:245-246`, `engine/observe-alerts.ts:717-728`) and `schedule_maintenance` posts at Night (`machinery-system.ts:1139-1235`), but nothing refuses work at 100 overdue hours — hazard only rises via `machineryNeglectUpliftPct:416-426`.

**Fix:** Give `machineServiceOverdue` a live caller in work-order binding (fail closed or price a service surcharge when either hours or km are overdue), and accumulate an odometer in `standard` from field-work hours using the published 10 km/h seam already declared for realism (`MACHINE_ODOMETER_KM_PER_HOUR`, `engine/machinery.ts:1359`) so a 500 km trigger is reachable.

- **Positive:** a tractor at 99 service-hours or 499 km binds; at 100 h or 500 km the service gate/surcharge appears and `DUE_SERVICE` deadline fires.
- **Negative:** a fresh tractor (0 h/0 km) or a `realism_v1` tractor with no odometer seam is never spuriously grounded.

### UT75-006 — Planter calibration penalty never reaches persisted crop state (Medium, S)

**Location:** `engine/machinery-system.ts#applyCalibrationConsequences:690-702` computes `planterSeedErrorPct(true)` (12%) and prints `unevenEmergencePenaltyPct(errorPct)` in a notice, but no field, crop stand, or lot is modified. Repository search shows `unevenEmergencePenaltyPct` is otherwise only exported/re-tested (`engine/calibration.ts:102-108`). By contrast the sprayer branch posts cash waste (`:645-678`) and tyre calibration changes fuel burn (`#regimeFuelUplift:464-490`).

**Fix:** At plant work-order completion (`engine/crop-completion.ts#applyCropWorkOrderCompletion`), accept the computed emergence penalty from the machine's overdue `planter` calibration and fold it into `field.cropStand` quality / graded lot value, mirroring `engine/machinery-system.ts#applyCombineLoss:736-824` which already writes `lot.valueCents` and sets a one-time applied flag.

- **Positive:** an overdue planter produces a measurably lower stand-quality/lot value than a freshly calibrated planter on the same seed/day.
- **Negative:** a calibrated planter leaves quality unchanged; the penalty is applied at most once per order (dedupe stamp).

### UT75-007 — A laid-up tractor remains bindable work capacity (Medium, S)

**Location:** `laidUp` appears only in `engine/machinery-system.ts:995-1002,1036-1037,1088`, `engine/observe*.ts`, and `tools/registry/machinery.ts:282`. It is absent from `engine/scheduler/capacity.ts#capacityResourcesForState:87-93`, `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:74-104`, and `tools/registry-work-order-activation.ts:107-149`. A machine "fogged and stored for winter" can still be reserved and work.

**Fix:** Add `!(machine.laidUp === true && machine.layUpYearIndex === state.clock.yearIndex)` to the serviceable predicates in `capacityResourcesForState` and `machineCapabilityVerdict`, and clear `laidUp` on first spring reservation or at the year boundary, so lay-up is a real availability state rather than only cold-soak protection.

- **Positive:** a laid-up tractor is excluded from `get_action_capacity` and `activate_work_order` returns a specific `MACHINE_LAID_UP` until taken out of storage.
- **Negative:** once the year rolls over or the machine is unstored, it reappears as capacity with no phantom slot.

### UT75-008 — Machine notices lack named enabling tools in observation (Medium, S)

**Location:** `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1493-1520` maps `MACHINE_BREAKDOWN → repair_machine` and service codes, but omits `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`, `SPRAYER_UNCALIBRATED`, `PLANTER_UNCALIBRATED`, `TYRES_UNCALIBRATED`, `SALE_REQUIRES_LIEN_RELEASE`, `NEEDS_RELIST`, `MACHINE_DELIVERED`, `MACHINE_LAID_UP`, `REPAIR_COMPLETED`. `engine/observe-views.ts:2212-2229` therefore classifies them as `passiveNotices` with no `enablingTool`, even though handlers embed textual hints.

**Fix:** Add `code → tool` entries in `NOTICE_TOOL_BY_CODE` for the missing tractor codes (`FUEL_RESERVE_LOW → refuel`, `MACHINE_COLD_EXPOSURE → lay_up_machine`, `SALE_REQUIRES_LIEN_RELEASE → release_lien`, `NEEDS_RELIST → relist_machine_auction`, `SPRAYER_UNCALIBRATED|PLANTER_UNCALIBRATED|TYRES_UNCALIBRATED → calibrate_equipment`, `MACHINE_DELIVERED → get_machinery_status`); `noticeEnablingTool` already validates each reference against provider-visible names.

- **Positive:** a fuel-outage notice surfaces `enablingTool: 'refuel'` in `get_observation` and is sorted ahead of passive notices.
- **Negative:** no phantom tool names — `enabling-tool-integrity` validation rejects any unmapped/unregistered reference.

### UT75-009 — Contractor fallback charges wear/fuel to an arbitrary owned machine at a fixed 6 L/h (Medium, S)

**Location:** `tools/registry/machinery.ts:1330-1367`: picks the first serviceable machine (`condition > 0 && !outOfService && !grounded && delivered`), applies `applyMachineWear(workMachine, {hours, wearFactor: 0.5})`, and debits `machineFuelBurnL(wearHours, 6)` — ignoring the tractor's catalog 7 L/h and the fact that the hired contractor is substituting for a machine that is out of service.

**Fix:** When `hire_contractor` is used as a capacity substitute, do not wear a substitute's owned tractor; price contractor fuel from the catalog via the shared `workOrderFuelBurnL`/`fuelRateLPerHour` helper, and attribute wear only to an explicitly bound machine (if any). If wear is intended as a generic fleet-opportunity cost, document and derive the rate from state rather than the literal 6.

- **Positive:** hiring a contractor while the tractor is grounded consumes no phantom tractor hours and posts fuel at the catalog-derived rate.
- **Negative:** when an owned machine is explicitly bound, its wear/fuel use its own catalog rate (7 L/h for the 75-hp tractor) and match the machinery tick's basis.

### UT75-010 — Used purchase mints NAV at a condition-only resale basis (Medium, S)

**Location:** `tools/registry/machinery.ts:438-445` sets `fullConditionValueCents = used_price` and `resaleValueCents = round(used_price × condition / 100)` (852,600¢ for the used tractor) without `realisticResaleValueCents` (`engine/machinery.ts:305-315`), which applies hours/age depreciation and the 25% `USED_MACHINE_SALE_HAIRCUT_PCT` (`engine/machinery.ts:1143`). `scoreFarmRun` reads `resaleValueCents` directly (`engine/scoring.ts:461-462`), so a freshly bought used tractor is over-marked in NAV until its first wear/repair routes through `withRecomputedResale`.

**Fix:** Construct the used machine through `withRecomputedResale({...}, USED_MACHINE_CONDITION)` (or call `realisticResaleValueCents` explicitly) in the `buy_machine` handler so the minted resale equals the engine's sale quote basis from day 0.

- **Positive:** immediately after buying used, `get_machinery_status.saleQuoteCents === resaleValueCents` and both reflect the haircut.
- **Negative:** a new tractor (condition 100, 0 h) mints full-value resale unchanged from today's behavior.

---

## Low

### UT75-011 — `lay_up_machine` schema omits the `machine_id` alias (Low, S)

**Location:** `tools/registry/machinery-logistics.ts:714-720` hand-writes a closed `inputSchema` with only `machineId`, but `tools/registry-types.ts#normalizeToolArgKeys:276-282` and `TOOL_ARG_ALIASES:206` map `machine_id → machineId`. Dispatch validates raw args before normalization (`runner/dispatcher.ts:1169` vs `:1387`), so a snake_case caller is rejected with `VALIDATION_ERROR` before the alias can be applied.

**Fix:** Add `machine_id: { type: 'string' }` to the hand-written schema at `machinery-logistics.ts:718` (or drop the hand-written schema in favor of the generated closed schema so `COMMON_TOOL_ARG_KEYS` supplies the alias).

- **Positive:** `lay_up_machine({machine_id: 'M-...'})` reaches the handler and posts 8,500¢ once.
- **Negative:** an unknown machine id still returns `UNKNOWN_MACHINE` and no ledger posting.

### UT75-012 — Cold-exposure and breakdown write paths bypass the canonical resale write / use a hardcoded wear factor (Low, S)

**Location:** `engine/machinery.ts#withRecomputedResale:286-298` documents itself as the single condition-write site; `engine/machinery-system.ts#applyMachineColdExposure:1108-1118` writes `condition` and `resaleValueCents` directly. `engine/machinery-system.ts:232` hardcodes `wearFactor: 2` on breakdown instead of the computed `wearFactor` at `:218`.

**Fix:** Replace the cold-exposure spread at `machinery-system.ts:1108-1118` with `withRecomputedResale(machine, condition)` and spread the result; change `:232` to `wearFactor` (the cold/warm computed value).

- **Positive:** cold-soaked and broken-down machines always carry a `resaleValueCents` consistent with `fullConditionValueCents × condition` plus the published haircut.
- **Negative:** a warm breakdown (warm-season wearFactor 0.5) no longer applies instant cold-season wear 2.

### UT75-013 — Stale `@intentional-unwired` marker on `engine/calibration.ts` (Low, S)

**Location:** `engine/calibration.ts:2` states calibration helpers are "used by report/test consumers only, never a live tick"; but `engine/machinery-system.ts:3-11` imports and uses `calibrationFuelUpliftPct`, `calibrationOverdue`, `overlapWastePct`, `planterSeedErrorPct`, `sprayerOverapplyPct`, `unevenEmergencePenaltyPct`, and `#regimeFuelUplift:465-490` consumes them each tick.

**Fix:** Remove or correct the marker at `engine/calibration.ts:2` (e.g. `@lat: [[engine-support#...]]` only); keep the genuinely unwired helpers (`partsLeadDays`, `winterisationDue`, `calibrationAdjustmentCents`) marked individually if needed.

- **Positive:** static audit/`check-orphan-modules` no longer reports a contradiction between the marker and live imports.
- **Negative:** no runtime behavior change; a grep for `@intentional-unwired` in `engine/calibration.ts` returns no entry for the wired helpers.
