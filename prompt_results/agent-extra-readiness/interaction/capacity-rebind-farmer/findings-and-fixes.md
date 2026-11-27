# Findings and fixes — capacity-rebind farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). No Critical findings were confirmed; the prompt's suspected Critical seam (all capacity frozen at `DEFAULT_CAPACITY_RESOURCES`) is explicitly closed by the probe evidence in stage 5.

---

## F1 — High: truck slots are frozen at the default, so buying trucks cannot rebind haul dispatch

**File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:55-78` — line 73 returns `trucks: base.trucks` with no live derivation; `base` defaults to `#DEFAULT_CAPACITY_RESOURCES:40-44` (`trucks: 1`). Contrast the machine branch at `:62-68,72`, which filters the live fleet. `lat.md/scheduler.md#Capacity:29` states "truck slots are bounded against the `trucks` fleet", which is not implemented.

**Live-caller chain:** `src/farmbench/runner/dispatcher.ts:1310-1313` → `src/farmbench/tools/registry/scheduler.ts#get_action_capacity:156-160` (reports `trucks`) and `src/farmbench/engine/observe.ts:1111` (omits trucks entirely); `src/farmbench/engine/scheduler/index.ts#runScheduler:264,504,533-538,811-813` uses `effectiveResources.trucks` to gate `isHaulOperation` orders (`boundTruckSlots >= truckSlots` keeps them queued). Because `effectiveResources.trucks` is always the base value, the gate never changes.

**`--seed 1` probe:** `probe-hire1` / `probe-capacity` — `buy_machine {equipmentId:'grain_truck_second', used:true}` returned `OK`, added `M-11` with `equipmentId: grain_truck_second` (truck-equipment count 1→2, fleet 10→11, `machinesAfter: 12`), but `trucksSlotBefore: 1`, `trucksSlotAfter: 1`, `directTrucks: 1`. A fresh session also reports `trucks: 1`.

**Impact:** A haul-constrained farm can never raise concurrent haul dispatch by buying trucks; the purchase is a real cash/fleet mutation but capacity-cosmetic. This is precisely the "buying kit changes state but never rebinds a slot" failure mode the lens targets.

**Fix:** In `capacity.ts:62-73`, compute `serviceableTrucks` from `state.machinery.machines` with the same delivered/`condition > 0`/`!outOfService`/`!machineGrounded` filters used for machines, restricted to truck equipment (catalog `equipmentId` freight class or a machine `isTruck` flag), and return `trucks: Math.max(base.trucks, serviceableTrucks)`. Add a `--seed 1` regression asserting `get_action_capacity.trucks` rises from 1 to 2 after the second truck, and that a second haul order can dispatch.

---

## F2 — Medium: the first hire does not raise the tool-visible dispatch slot, and two tool views disagree on crew

**File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots:213-226` always returns `max(1, effectiveCrew - 1)` while the daily reserve is positive; `src/farmbench/engine/observe.ts#buildObservation:1111-1119,455-462` publishes raw `crewSlots = resources.crew`; `src/farmbench/tools/registry/scheduler.ts#get_action_capacity:215-224` publishes `crew`, `effectiveCrew` and reserve-adjusted `schedulableCrew`. `src/farmbench/tools/registry-work-order-activation.ts:704` gates activation on `schedulableCrewSlots`, while `src/farmbench/engine/scheduler/index.ts#runScheduler:326-332` gates dispatch on raw `effectiveResources.crew`.

**Live-caller chain:** `dispatcher.ts:1308-1318` → `registry-work-order-activation.ts:80,704` (activation) and `dispatcher.ts:1308-1318` → `index.ts#runScheduler:264,326-332` (Night/phase tick) and `dispatcher.ts` → `observe.ts:1111` (prompt view).

**`--seed 1` probe:** `probe-hire1` — crew 1: 1 active; crew 2 (`directCrew: 2`, `schedulableCrewTool: 1`): second activation `OK:queued`, `activeAfter: 1`, `queuedAfter: 1`; crew 3 (`schedulableCrewTool: 2`): 2 active. `probe-capacity` — after one hire `Observation.capacity.crewSlots: 2` while `get_action_capacity.schedulableCrew: 1`.

**Impact:** An agent that hires one worker sees `crewSlots` rise 1→2 but still cannot bind a second order; it must hire twice to see a throughput change. The two public tools contradict each other, so a text-only agent cannot predict dispatch from the observation alone.

**Fix:** Use one crew-slot rule everywhere: in `index.ts:326-332`, derive `availableSlots` from `schedulableCrewSlots(effectiveResources.crew, resolveOverheadReserveHours(state, resources))`, and add `schedulableCrew` / `schedulableMachines` to `Observation.capacity` (keeping raw slots under distinct names). Alternatively drop the reserve hold from activation and publish raw slots in both. Add a test that one hire changes both published values consistently.

---

## F3 — Medium: the scheduler tick system computes `phaseCapacity` from a session-start base and never consumes its resource-derived fields

**File/symbol:** `src/farmbench/engine/systems.ts#createStandardSystems:153-161` supplies `resources: options.resources ?? DEFAULT_CAPACITY_RESOURCES`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:981-988` calls `phaseCapacity(completedClock, options.resources)` with that frozen base and passes the same object to `runScheduler` at `:1140-1146`. `src/farmbench/runner/dispatcher.ts#createSession:378-381` also calls `phaseCapacity` and discards the result.

**Live-caller chain:** `createSession` (`dispatcher.ts:360-388`) → `createStandardSystems` (`systems.ts:153-161`) → `createSchedulerSystem.run` (`index.ts:986`) → `runTick` → tool/tick dispatch. Live resources are recomputed only inside `runScheduler` at `index.ts:264`, one layer below the tick's own capacity snapshot.

**`--seed 1` probe:** `probe-capacity.baseline.phaseDefault = {crewHours:12, machineHours:6, truckHours:6}` versus `phaseLive = {crewHours:6, machineHours:60, truckHours:6}` for the same clock. A grep of `index.ts` shows the tick uses only `capacity.windowHours` (`:1049,1096`) and `capacity.fieldHours` (`:1131-1139`); `crewHours`/`machineHours`/`truckHours` from `:988` have no reader. `dispatcher.ts:378-381` is a discarded call.

**Impact:** Today the dispatch slots still rebind because `runScheduler` recomputes internally, so this is a latent defect rather than a live one. Any future dispatch, telemetry, or reserve rule that reads the tick's `capacity.machineHours` would use the frozen default (1 machine) and silently ignore purchases — exactly the suspected seam, one refactor away.

**Fix:** Recompute `const resources = capacityResourcesForState(state, options.resources)` at the top of `createSchedulerSystem.run`, use it for `phaseCapacity` and `runScheduler`, and use `resolveOverheadReserveHours(state, resources)` at `:1131-1139`. Remove the discarded `phaseCapacity` call at `dispatcher.ts:378-381` or store its result.

---

## F4 — Low: `DEFAULT_CAPACITY_RESOURCES.crew` is dead and explicit `crew` bases are discarded

**File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:71` returns `crew: 1 + employed`, ignoring `base.crew`, although the comment at `:51-53` calls `base` a floor; `#DEFAULT_CAPACITY_RESOURCES:40-44` sets `crew: 2`. `lat.md/scheduler.md#Crew capacity caveat:67` says the default is the floor. The same discrepancy is recorded at `agent-readiness-v3/large-crew-multi-foreman-farmer/findings-and-fixes.md#NEW-V3-1`.

**Live-caller chain:** `createSession(run, capacityResources)` (`dispatcher.ts:360-362`) → `session.capacityResources` → `dispatcher.ts:1310-1313` → `capacityResourcesForState:71`; also `runScheduler` (`index.ts:249,264`) and `get_action_capacity` (`registry/scheduler.ts:156-160`).

**`--seed 1` probe:** `baseline.defaultConstant = {crew:2, machines:1, trucks:1}` but `baseline.direct = {crew:1, machines:10, trucks:1}` and `get_action_capacity.crew = 1`; after one hire `crew = 2`. The constant's crew value reaches no result.

**Impact:** A caller that supplies `createSession(run, {crew: 4})` gets crew 1 on an owner-only farm, so a documented configurability knob is inert. Internally consistent, so no crash.

**Fix:** Change `capacity.ts:71` to `crew: Math.max(base.crew, 1 + employed)` to honour the documented floor, or correct the comment and `lat.md/scheduler.md#Crew capacity caveat` to say crew overrides are ignored and the default is vestigial. Add a test with an explicit base.

---

## F5 — Low: contractor hire settles cash and work but never contributes dispatch slots

**File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:55-78` reads only `state.labour.workers` and `state.machinery.machines`; `src/farmbench/tools/registry/machinery.ts#hire_contractor:806-1108` books against `bookContractor` (`src/farmbench/engine/contractor-capacity.ts#bookContractor:265-318`) and writes a `scheduled` payable at `:1067-1082`, settled by `src/farmbench/engine/finance/obligations-night.ts:47`. `lat.md/machinery-labor.md#Contractor capacity:43-47` frames contractor crew-days as capacity.

**Live-caller chain:** `dispatcher.ts:1308-1318` → `hire_contractor` → `bookContractor` → `state.scheduled` → `obligations-night.ts` (payable). No path reaches `capacityResourcesForState` or `PhaseCapacity`.

**`--seed 1` probe:** `probe-contractor` — `get_contractor_market` `OK`, `hire_contractor {service:'till', fieldId:'F-001', acres:5}` `OK`, cost 1,295, work orders 0→1, but `capacityBefore` and `capacityAfter` are both `{crew:1, machines:10, trucks:1}` and direct resources are unchanged.

**Impact:** Not a dead end — the booking posts real cost and field effect — but an agent reading `lat.md/machinery-labor.md#Contractor capacity` expects extra crew capacity and gets none. This is the same class as the prompt's "advisory-only record" concern, bounded to a separate pool.

**Fix:** Either add active contractor bookings as temporary crew slots in `capacityResourcesForState` for their booked week (and decrement after settlement), or state in `lat.md/machinery-labor.md#Contractor capacity` and in the `hire_contractor` description that contractors are a separate priced pool that never rebinds dispatcher slots.

---

## F6 — Low (adjacent, blocks year-long evidence): purchased arm bankrupts before day 365 and the scripted reference driver fails to run

**File/symbol:** `src/farmbench/runner/scripted.ts#runScriptedFarmYear` and `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` / crew wage settlement; documented at `lat.md/runner-scripts#Scripted farm driver:7-11` and `lat.md/validity-evidence#Baselines:7-11` (which already records that no fixed-seed year clears a profitability floor).

**Live-caller chain:** `src/farmbench/cli.ts#runCli` → `src/farmbench/cli/commands/run.ts#runRunCommand` → `runScriptedFarmYear`; persona year path: `invokeTool(session, 'advance_one_day')` → `endPhase` → `runTick` → finance/payroll night passes.

**`--seed 1` probe:** `probe-year` — baseline completed 365 days / 1460 ticks (hash `5be0f980…`, cash 9,245,640); purchased arm (one used machine + two hires) stopped at `day 129: BANKRUPT`, tick 516, cash −2,260,070, so no 365-day contrast exists and neither arm created work orders (`completedOrders: 0`). CLI: `bun run farmbench run --seed 1 --driver scripted_farm_year` → exit 1, `Canonical JSON does not allow values of type undefined`.

**Impact:** Capacity growth is live and observable in short windows (stages 5/7), but the persona cannot complete the same 365-day season after buying crew, and the published scripted driver cannot provide year-long dispatch evidence in this tree. Profitability is outside this lens, but evidence availability is not.

**Fix:** Diagnose the undefined canonicalized field in the scripted driver and regenerate the reference artifact; publish a bounded-horizon capacity reference (opening/mid/end slots, active/queued, completed orders) so the purchased arm need not survive a full year; separately revisit payroll-vs-income calibration before claiming a profitable crew-expanded year.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `capacityResourcesForState` returns `trucks: base.trucks`; buying a second truck leaves the slot at 1 and haul dispatch unchanged |
| F2 | Medium | One hire keeps `schedulableCrew` at 1 and `crewSlots:2` disagrees with `schedulableCrew:1`; activation queues while dispatch would allow two |
| F3 | Medium | Tick `phaseCapacity` uses the frozen session base and its resource fields are unused; only `runScheduler` recomputes live |
| F4 | Low | `DEFAULT_CAPACITY_RESOURCES.crew = 2` is overwritten by `1 + employed`; explicit crew bases are discarded |
| F5 | Low | Contractor hire settles cash/work but never feeds dispatch capacity |
| F6 | Low | Purchased arm bankrupts at day 129 and the seed-1 scripted driver exits 1, blocking 365-day contrast evidence |

**Closed / not a defect:** the blanket "capacity frozen at session start" suspicion. `buy_machine` rebinds machine slots 10→11 in the same and a fresh session; `hire_worker` rebinds crew 1→2/3; the baseline year's serviceable-machine slot falls 10→9. The freeze applies only to trucks (F1), the crew reserve accounting (F2), and the tick's unused `phaseCapacity` fields (F3).
