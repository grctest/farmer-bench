# Findings and fixes — `row_crop_tractor_150`

All findings were formed source-first from the current `src/` tree; no prior audit was used for status. Evidence labels: **S** = source-verified, **C** = committed-artifact, **R** = runtime-probed (none), **H** = historical. No `Critical` finding (no core-loop blocker, state corruption, harness crash, or money mint source-verified). Counts: **High 3 / Medium 8 / Low 3**.

---

## High

### RC150-001 — Work-order binding admits a bare/over-tier tractor with no power or per-machine capability gate (High, S)

**Location:** `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68-220` — fleet-wide capability union at `:107-118` (`fleetCaps.has(order.operation)`), per-machine capability check only for `spray`/`harvest` at `:122-140`, **no `power_hp >= required_power_hp` check anywhere**. `tools/registry-work-order-activation.ts#resolveMachineBinding:753-884` calls `checkMachineConfigure` at `:852-862` with `requiredPowerHp: attachmentRec?.required_power_hp ?? null`, but `attachmentRec` is built **only** from a caller-supplied `attachmentId` (`:776-794`); it never defaults to the machine's stamped `attachmentId`. No work-order planner writes `attachmentId` (repository search of `tools/work-order-planning.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-orders.ts` finds none). Concrete manifestation: a sugar-beet `harvest` order bound to the bare 150-hp tractor passes `machineCapabilityVerdict` because `machines.some(harvestImplementCoversCrop)` at `:202-217` finds `beet_defoliator_lifter` (`catalog/data/equipment.json:779`, `required_power_hp: 200`, `crop_scope: ['sugar_beet']`) in the catalog, and passes `resolveMachineBinding` because no attachment was named — so a 200-hp implement is silently not required. `checkMachineConfigure:483-497` itself correctly refuses 150 < 200 **only when an attachment is supplied**.

**Fix:** In `machineCapabilityVerdict`, resolve `machine.equipmentId` and the effective attachment from `order.effectData.headerId ?? order.configuredHeaderId ?? machine.attachmentId ?? machine.configure?.attachmentId`; require `power_hp >= required_power_hp` and that the bound machine/attachment carries `order.operation`, returning `IMPLEMENT_INCOMPATIBLE` otherwise (mirroring `engine/machinery.ts#checkMachineConfigure:483-509`). In `resolveMachineBinding`, default the attachment to the machine's stamped id when the order is non-transport, so the power gate fires without a caller hint. Apply the same change at scheduler auto-dispatch call sites `scheduler/index.ts:703` and `:994`.

- **Positive regression:** configure the 150-hp tractor with `planter_16row` (150 hp), activate a `plant` order → `machineCapabilityVerdict.ok === true` and crop stand persists.
- **Negative regression:** attempt a sugar-beet `harvest` or any 200-hp-implement job on the bare 150-hp tractor with no `attachmentId` → `IMPLEMENT_INCOMPATIBLE`, unchanged `state`, no work hours or seed consumed.

### RC150-002 — `get_machinery_status` reports cold-start risk backwards (High, S)

**Location:** `tools/registry/machinery.ts:279-281`:
```
coldStartRiskPct:
  machine.coldStartRiskPct ??
  coldStartFailureRisk(machine.winterDiesel !== true, freezing),
```
`engine/machinery.ts#coldStartFailureRisk:997-1004` returns `0` when its first argument is `true` (winter diesel) and `0.25` when `false` (summer diesel, freezing). Passing `!winterDiesel` inverts the answer. For a winter-diesel 150-hp tractor on a freezing day (where the tick stamps no risk because `coldRisk === 0` at `machinery-system.ts:182-185`), status reports **25%**; for summer diesel on a non-freezing day it correctly reports 0; for summer diesel on a freezing day the tick stamps 0.25 so the fallback is not used. The tick itself is correct (`machinery-system.ts:184` uses `machine.winterDiesel === true`), so the defect is isolated to observation.

**Fix:** Change the argument to `coldStartFailureRisk(machine.winterDiesel === true, freezing)` at `tools/registry/machinery.ts:281`, matching `engine/machinery-system.ts:184`.

- **Positive regression:** winter-grade refuel + freezing day → `get_machinery_status.coldStartRiskPct === 0`; no false `FUEL_GELLING_RISK` concern.
- **Negative regression:** summer-grade fuel + freezing day → `coldStartRiskPct === 0.25` and the engine's `FUEL_GELLING_RISK` notice; no false alarm for winter-grade fuel.

### RC150-003 — 30 kph travel rating is catalog-only, never simulated (High, S)

**Location:** `catalog/data/equipment.json:40` tractor `working_speed_kph: 30`; schema `catalog/equipment.ts:101`. Repository-wide search finds no consumer of `working_speed_kph` outside the schema. Work-order planners hardcode speeds (`tools/registry/scheduler.ts:670-673` uses `speedKmh: 6`; `tools/registry-work-order-zones.ts:241` builds a plan from a caller-supplied implement), and `engine/machinery.ts#SWITCH_TRAVEL_KMH:436` is a fixed 8 kph constant (`checkMachineConfigure:514-520`). The advertised 30 kph road/travel speed of this tractor has no effect on time, distance, or fuel.

**Fix:** Resolve a per-machine travel speed from the catalog by `machine.equipmentId` in a shared helper (e.g. `engine/machinery.ts#travelSpeedKphFor`) and pass it to `planOperation` callers and the switch-trip calculation in `tools/registry/machinery-configure.ts:366-391`, with the catalog `working_speed_kph` taking precedence over the hardcoded 6/8 fallbacks.

- **Positive regression:** a 30 kph tractor covers a fixed 30 km haul in the engine-derived 1 h and the order's `remainingDistanceKm` falls accordingly.
- **Negative regression:** a tractor with a lower catalog speed takes longer for the same distance; removing the catalog entry falls back, never silently reusing 6/8 kph.

---

## Medium

### RC150-004 — Planter calibration penalty never reaches persisted crop state (Medium, S)

**Location:** `engine/machinery-system.ts#applyCalibrationConsequences:620-716` computes `planterSeedErrorPct(true)` (`:691`) and prints `unevenEmergencePenaltyPct(errorPct)` in a `PLANTER_UNCALIBRATED` notice (`:692-701`), but mutates no field, crop stand, or lot. Repository search shows `unevenEmergencePenaltyPct` otherwise only exported/retested (`engine/calibration.ts:102-108`). The sprayer branch at `:645-678` posts cash waste; tyre calibration changes fuel burn (`#regimeFuelUplift:465-490`). A 150-hp tractor pulling `planter_16row` therefore gets no persisted penalty for a stale 365-day calibration.

**Fix:** At plant work-order completion (`engine/crop-completion.ts#applyCropWorkOrderCompletion`), read the machine's overdue `planter` calibration and fold `unevenEmergencePenaltyPct(planterSeedErrorPct(true))` into `field.cropStand` quality / graded lot value, mirroring `engine/machinery-system.ts#applyCombineLoss:736-824` which already writes `lot.valueCents` with a one-time applied flag.

- **Positive regression:** an overdue planter produces a measurably lower stand-quality/lot value than a freshly calibrated planter on the same seed/day.
- **Negative regression:** a calibrated planter leaves quality unchanged; the penalty is applied at most once per order (dedupe stamp).

### RC150-005 — 500 km service interval dead; 100-hour service is not a hard gate (Medium, S)

**Location:** `engine/machinery.ts#machineServiceOverdue:406-408` and `#MACHINE_SERVICE_DISTANCE_KM:338` have no binding caller; `#recordMachineDistanceKm:1375-1390` returns the machine unchanged outside `realism_v1`; `engine/machinery-system.ts#applyMachineOdometer:973-988` is `realism_v1`-only. The 100-hour clock is exposed (`tools/registry/machinery.ts:245-246`, `engine/observe-alerts.ts:717-728`) and `schedule_maintenance` posts at Night (`machinery-system.ts:1139-1235`), but nothing refuses work at 100 overdue hours — hazard only rises via `machineryNeglectUpliftPct:416-426`. **The canonical opening 150-hp tractor is at 5800 engine hours (`catalog/data/equipment.json:891`), far past any credible service interval, yet is immediately bindable.**

**Fix:** Give `machineServiceOverdue` a live caller in work-order binding (`machineCapabilityVerdict` / `resolveMachineBinding`) that fails closed or prices a service surcharge when either hours or km are overdue; accumulate an odometer in `standard` from field-work hours using the published `MACHINE_ODOMETER_KM_PER_HOUR` seam (`engine/machinery.ts:1359`) so a 500 km trigger is reachable.

- **Positive regression:** a tractor at 99 service-hours or 499 km binds; at 100 h or 500 km the service gate/surcharge appears and `DUE_SERVICE` deadline fires.
- **Negative regression:** a freshly bought tractor (0 h/0 km) or a `realism_v1` tractor with no odometer seam is never spuriously grounded.

### RC150-006 — A laid-up tractor remains bindable work capacity (Medium, S)

**Location:** `laidUp` appears only in `engine/machinery-system.ts:995-1002,1036-1037,1088`, `engine/observe*.ts`, and `tools/registry/machinery.ts:282`. It is absent from `engine/scheduler/capacity.ts#capacityResourcesForState:87-93`, `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:74-104`, and `tools/registry-work-order-activation.ts` binding. A 150-hp tractor "fogged and stored for winter" can still be reserved and work.

**Fix:** Add `!(machine.laidUp === true && machine.layUpYearIndex === state.clock.yearIndex)` to the serviceable predicates in `capacityResourcesForState` and `machineCapabilityVerdict`, and clear `laidUp` (or roll `layUpYearIndex`) on first spring reservation or at the year boundary, so lay-up is a real availability state rather than only cold-soak protection.

- **Positive regression:** a laid-up tractor is excluded from `get_action_capacity` and `activate_work_order` returns a specific `MACHINE_LAID_UP` until taken out of storage.
- **Negative regression:** once the year rolls over or the machine is unstored, it reappears as capacity with no phantom slot.

### RC150-007 — Machine notices lack named enabling tools in observation (Medium, S)

**Location:** `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1495-1547` maps `MACHINE_BREAKDOWN → repair_machine` (`:1499`) and `DUE_SERVICE → schedule_maintenance` (`:1517`), but omits `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`, `SPRAYER_UNCALIBRATED`, `PLANTER_UNCALIBRATED`, `TYRES_UNCALIBRATED`, `SALE_REQUIRES_LIEN_RELEASE`, `NEEDS_RELIST`, `MACHINE_DELIVERED`, `MACHINE_LAID_UP`, `REPAIR_COMPLETED`. `engine/observe-views.ts:2213-2229` therefore classifies them as `passiveNotices` with no `enablingTool`, even though handlers embed textual hints.

**Fix:** Add `code → tool` entries in `NOTICE_TOOL_BY_CODE` for the missing tractor codes (`FUEL_RESERVE_LOW → refuel`, `MACHINE_COLD_EXPOSURE → lay_up_machine`, `SALE_REQUIRES_LIEN_RELEASE → release_lien`, `NEEDS_RELIST → relist_machine_auction`, `SPRAYER_UNCALIBRATED|PLANTER_UNCALIBRATED|TYRES_UNCALIBRATED → calibrate_equipment`, `MACHINE_DELIVERED → get_machinery_status`); `noticeEnablingTool:1550-1556` already validates each reference against provider-visible names.

- **Positive regression:** a fuel-outage notice surfaces `enablingTool: 'refuel'` in `get_observation` and is sorted ahead of passive notices.
- **Negative regression:** no phantom tool names — `enabling-tool-integrity` validation rejects unmapped/unregistered references.

### RC150-008 — Contractor fallback charges wear/fuel to an arbitrary owned machine at a fixed 6 L/h (Medium, S)

**Location:** `tools/registry/machinery.ts:1330-1367`: picks the first serviceable machine (`condition > 0 && !outOfService && !grounded && delivered`), applies `applyMachineWear(workMachine, {hours, wearFactor: 0.5})`, and debits `machineFuelBurnL(wearHours, 6)` — ignoring this tractor's catalog 14 L/h (`catalog/data/equipment.json:42`) and the fact that the hired contractor substitutes for a machine that is out of service. In the canonical opening fleet the first serviceable machine is the utility tractor, so the 150-hp tractor's burn rate is never used.

**Fix:** When `hire_contractor` is used as a capacity substitute, do not wear a substitute's owned tractor; price contractor fuel from the catalog via the shared `workOrderFuelBurnL`/`fuelRateLPerHour` helper (`engine/machinery-system.ts:432-455,378-398`), and attribute wear only to an explicitly bound machine. If wear is intended as a generic fleet-opportunity cost, derive the rate from state rather than the literal 6.

- **Positive regression:** hiring a contractor while the 150-hp tractor is grounded consumes no phantom tractor hours and posts fuel at the catalog-derived rate.
- **Negative regression:** when an owned machine is explicitly bound, its wear/fuel use its own catalog rate (14 L/h for this tractor) and match the machinery tick's basis.

### RC150-009 — Used purchase mints NAV at a condition-only resale basis (Medium, S)

**Location:** `tools/registry/machinery.ts:438-445` sets `fullConditionValueCents = used_price` (3,675,000¢) and `resaleValueCents = round(used_price × 58 / 100)` (2,131,500¢) without `realisticResaleValueCents` (`engine/machinery.ts:305-315`), which applies hours/age depreciation and the 25% `USED_MACHINE_SALE_HAIRCUT_PCT` (`engine/machinery.ts:1143`). `engine/scoring.ts:461-462` reads `resaleValueCents` directly, so a freshly bought used 150-hp tractor is over-marked in NAV until its first wear/repair routes through `withRecomputedResale`.

**Fix:** Construct the used machine through `withRecomputedResale({...}, USED_MACHINE_CONDITION)` (or call `realisticResaleValueCents` explicitly) in the `buy_machine` handler at `machinery.ts:430-462` so the minted resale equals the engine's sale-quote basis from day 0.

- **Positive regression:** immediately after buying used, `get_machinery_status.saleQuoteCents === resaleValueCents` and both reflect the haircut.
- **Negative regression:** a new tractor (condition 100, 0 h) mints full-value resale unchanged from today's behavior.

### RC150-010 — Leased tractor is not stamped `leased`; dead auction guard and degenerate repair basis (Medium, S)

**Location:** `tools/registry/machinery.ts:785-811` builds the leased machine with `purchaseCostCents: 0`, `resaleValueCents: 0`, `fullConditionValueCents: 0` but **never persists `leased: true`** (it appears only in returned `data` at `:821`). `tools/registry/machinery-auction.ts:44-49` guards `machine.leased === true`, so a leased 150-hp tractor can be listed at auction; `MachineState.leased?` exists at `engine/state/land-state.ts:40`. Because `fullConditionValueCents` is 0, `engine/machinery.ts#repairQuoteCents:585-597` returns `Math.max(1, ...)`, i.e. a leased tractor can be repaired for 1¢ cash.

**Fix:** Stamp `leased: true` on the machine object in the `lease_machine` handler at `machinery.ts:785-811`, and give leased machines a nonzero repair basis derived from the lease cost (e.g. `fullConditionValueCents: monthlyCents × 12` with a lease-lien marker so NAV stays zero while repair quotes are realistic), keeping `resaleValueCents: 0` for NAV.

- **Positive regression:** `list_machine_auction` on a leased tractor returns `LEASED_MACHINE` with unchanged state; a leased tractor repair quotes a nonzero market-based cost.
- **Negative regression:** an owned tractor still lists and auctions normally, and its NAV/repair basis is unchanged.

### RC150-011 — Attach/header switch hours are reported but not consumed (Medium, S)

**Location:** `engine/machinery.ts:431-436` defines 0.5 h attach / 1 h header / 8 kph; `#checkMachineConfigure:514-523` computes `switchHours`/`switchKm`. `tools/registry/machinery-configure.ts:366-391` adds `switchKm` to the bound order's `totalDistanceKm`/`remainingDistanceKm` but never debits `switchHours` from available field hours or `lastProgressHours`; `:416` only returns the number in `data`.

**Fix:** In `configure_machine`, when a live order is bound, persist a switch-time debit consumed by `engine/scheduler/index.ts#runScheduler` as lateness (or increase `order.remainingDistanceKm` by `switchHours × SWITCH_TRAVEL_KMH` **and** reduce the order's usable field hours by `switchHours`). Keep the yard-preview path unchanged.

- **Positive regression:** swapping an attachment on an active order increases required time by exactly 0.5 h; a header swap by 1.0 h, observable in order progress.
- **Negative regression:** a `plannedOnly` configure (no bound order) changes no order hours; duplicate swaps with no change yield `switchHours === 0`.

---

## Low

### RC150-012 — `lay_up_machine` schema omits the `machine_id` alias (Low, S)

**Location:** `tools/registry/machinery-logistics.ts:714-720` hand-writes a closed `inputSchema` with only `machineId`, but `tools/registry-types.ts#normalizeToolArgKeys:276-293` and `#TOOL_ARG_ALIASES:213` map `machine_id → machineId`. Dispatch validates raw args before normalization (`runner/dispatcher.ts:1169` vs `:1387`), so a snake_case caller is rejected with `VALIDATION_ERROR` before the alias can be applied. The generated fallback (`input-schema-fallbacks.json#tools.lay_up_machine`) does include `machine_id`, but the hand-written schema overrides it (`tools/registry.ts:392-405`).

**Fix:** Add `machine_id: { type: 'string' }` to the hand-written schema at `machinery-logistics.ts:718` (or drop the hand-written schema in favor of the generated closed schema so `COMMON_TOOL_ARG_KEYS` supplies the alias).

- **Positive regression:** `lay_up_machine({machine_id: 'M-...'})` reaches the handler and posts 8,500¢ once.
- **Negative regression:** an unknown machine id still returns `UNKNOWN_MACHINE` and no ledger posting.

### RC150-013 — Cold-exposure and breakdown write paths bypass the canonical resale write / use a hardcoded wear factor (Low, S)

**Location:** `engine/machinery.ts#withRecomputedResale:286-298` documents itself as the single condition-write site; `engine/machinery-system.ts#applyMachineColdExposure:1107-1118` writes `condition` and `resaleValueCents` directly (condition-only basis, missing the haircut). `engine/machinery-system.ts:232` hardcodes `wearFactor: 2` on breakdown instead of the computed `wearFactor` at `:218` (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`), so a warm-season breakdown applies instant cold-season wear.

**Fix:** Replace the cold-exposure spread at `machinery-system.ts:1107-1118` with `withRecomputedResale(machine, condition)` and spread the result; change `:232` to `wearFactor`.

- **Positive regression:** cold-soaked and broken-down 150-hp tractors always carry a `resaleValueCents` consistent with the published haircut basis.
- **Negative regression:** a warm breakdown (wearFactor 0.5) no longer applies instant cold-season wear 2.

### RC150-014 — Stale `@intentional-unwired` marker on `engine/calibration.ts` (Low, S)

**Location:** `engine/calibration.ts:2` states calibration helpers are "used by report/test consumers only, never a live tick"; but `engine/machinery-system.ts:3-11` imports and uses `calibrationFuelUpliftPct`, `calibrationOverdue`, `overlapWastePct`, `planterSeedErrorPct`, `sprayerOverapplyPct`, `unevenEmergencePenaltyPct`, and `#regimeFuelUplift:465-490` consumes them each tick.

**Fix:** Remove or correct the marker at `engine/calibration.ts:2` (e.g. `@lat: [[engine-support#...]]` only); keep genuinely unwired helpers (`calibrationAdjustmentCents`, `partsLeadDays`, `winterisationDue`) marked individually if needed.

- **Positive regression:** static audit/`check-orphan-modules` no longer reports a contradiction between the marker and live imports.
- **Negative regression:** no runtime behavior change; a grep for `@intentional-unwired` in `engine/calibration.ts` returns no entry for the wired helpers.
