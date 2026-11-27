# Findings and fixes — per-phase overhead-reserve-bounded dispatch

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and stored under [probes/](probes/).

---

## F1 — Critical: tick auto-dispatch binds more operators than the reported `schedulableCrew`

**File/symbol:** `src/farmbench/engine/scheduler/index.ts#runScheduler:326-332` (`availableSlots = min(machines − boundMachines, crew − boundOperators)`) and `#availableSlotsFor:687-696`; `#resumeWeatherPausedOrders:757` uses `resources.crew − usedOperatorIds.size`. None of these call `schedulableCrewSlots`.

**Live-caller chain:** `engine/systems.ts#createStandardSystems:154-155` → `createSchedulerSystem` (`scheduler/index.ts:981-1275`) → `runScheduler` (`:1140-1146`) and `resumeWeatherPausedOrders` (`:286-291`); the reporting side is `tools/registry/scheduler.ts#get_action_capacity:224` → `capacity.ts#schedulableCrewSlots:213-226`, and the booking side is `tools/registry-work-order-activation.ts#activateOperationWorkOrder:700-714` → the same helper. So one helper has two live callers (tool + booking gate) and is missing from the third, dominant path (auto-dispatch).

**`--seed 1` probe:** `bun probes/probe-crew-slots.ts` — after `hire_worker ×2`: `crew: 3`, `reserve: 2.36`, `reportedSchedulableCrew: 2`, `availableCrewHours: 17.41`; auto-dispatch of 3 queued orders produced `activeOrdersOut: 3`, `boundOperators: [W-owner, W-1, W-2]`, `overBindsReportedSchedulableCrew: true`. `bun probes/probe-overload.ts` — 5 queued orders bind 3 operators while the tool still reports 2.

**Impact:** an agent that follows the prompt's strategy — read `get_action_capacity`, treat `schedulableCrew` as the binding limit, and over-order until it binds — is misled: the scheduler binds one more operator than reported. The observed result contradicts `lat.md/scheduler.md#Capacity` ("schedulable slots" converting resources into the slots that bind) and `lat.md/scheduler.md#Crew capacity caveat` ("`get_action_capacity` reports the same slots").

**Fix:** in `runScheduler`, compute `const effectiveCrew = schedulableCrewSlots(effectiveResources.crew, resolveOverheadReserveHours(state, resources))` once at `:264` (import both helpers in the existing `./capacity.ts` import block at `:54-60`), and use `effectiveCrew` in `availableSlots` (`:326-332`), `availableSlotsFor` (`:687-696`) and the resume capacity check (`:757`). Add a regression test that the tool's `schedulableCrew` equals the number of operators the seed-1 tick binds.

---

## F2 — High: the published per-phase reserve is not deducted on the default tick dispatch path

**File/symbol:** `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:1126-1139` — `const explicitReserve = options.resources.overheadReserveHours ?? 0;` and `dispatchHours = explicitReserve > 0 ? fieldHours − reservePhaseShareHours(explicitReserve, windowHours) : fieldHours`.

**Live-caller chain:** `runner/dispatcher.ts#createSession:360-388` passes its `capacityResources` into `engine/systems.ts#createStandardSystems:154-155` → `createSchedulerSystem({ resources: options.resources ?? DEFAULT_CAPACITY_RESOURCES })`. `createSession` defaults to `DEFAULT_CAPACITY_RESOURCES` (`dispatcher.ts:362`), which has no `overheadReserveHours` (`capacity.ts:40-44`), so `explicitReserve` is always `0` in normal play. The reserve producer `capacity.ts#overheadReserveHoursForState:139-162` reaches only `resolveOverheadReserveHours:240` → the tool (`registry/scheduler.ts:161`) and the booking gate (`registry-work-order-activation.ts:700`), never the tick system.

**`--seed 1` probe:** `bun probes/probe-reserve-binding.ts` on identical seed-1 state with one active till order: default resources progress the full `5.497h` and the order completes; explicitly passing the *published* reserve `1.36` shaves `0.34h` (`5.157h`, not complete); `24h` blocks dispatch to `0h`. `defaultIgnoresPublishedReserve: true`. `session.capacityResources` in the same output is `{crew:2, machines:1, trucks:1}` with no reserve field.

**Impact:** `lat.md/scheduler.md#Capacity`'s guarantee that the reserve is "held back from each phase" is false for settlement: work progresses at the full window rate. The reserve can change dispatch only if a caller manually injects the value the engine already computes.

**Fix:** at `scheduler/index.ts:1126-1139`, replace the explicit-override-only expression with `const reserve = resolveOverheadReserveHours(state, options.resources); const dispatchHours = Math.max(0, capacity.fieldHours - reservePhaseShareHours(reserve, capacity.windowHours));`, keeping a separate explicit override only as an intentional opt-out. Import `resolveOverheadReserveHours` at `:54-60`. Add a regression asserting the default seed-1 tick dispatches `fieldHours − phase share of overheadReserveHoursForState(state)`.

---

## F3 — High: `availableCrewHours` is published but bounds no dispatch decision

**File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#availableCrewHours:193-205`.

**Live-caller chain:** a `grep` over `src/` finds only its definition (`capacity.ts:193`), two barrel re-exports (`public/engine-operations.ts:134`, `public/engine.ts:311`), an API-manifest entry (`api-manifest.json:274`), and one read-only tool field (`tools/registry/scheduler.ts:214`). There is no caller in `engine/scheduler/index.ts`, `engine/systems.ts`, `runner/dispatcher.ts`, or any mutating tool handler. By contrast, the slot integer that *is* enforced is `schedulableCrewSlots` (F1).

**`--seed 1` probe:** `bun probes/probe-crew-slots.ts` reports `availableCrewHours: 17.41` while 3 operator slots bind; `bun probes/probe-orientation.ts` reports `crewHours 6 → availableCrewHours 5.66`. The number changes with the reserve but never changes an outcome.

**Impact:** `lat.md/scheduler.md#Capacity` presents `availableCrewHours` as a conversion into "schedulable slots," but it is a cosmetic metric — exactly the "metric that cannot change a decision is a finding" case in the audit prompt. An agent may plan against a hours budget the engine ignores.

**Fix:** either (a) make it the real per-phase budget by using `availableCrewHours(capacity, resolveOverheadReserveHours(state, options.resources))` as `dispatchHours` in `createSchedulerSystem` (merging with F2's fix), or (b) if the contract is slot-count only, mark it `readoutOnly` in the tool result and remove it from `lat.md/scheduler.md#Capacity` so agents do not treat it as binding. Add a test that changing the reserve changes a settlement outcome via this helper.

---

## F4 — Medium: the agent's observation hides the reserve, schedulable slots and truck cap

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:1866-1876`, whose `capacity` view is `{ active, queued, paused, machineSlots, crewSlots }`.

**Live-caller chain:** `buildObservation` is the per-round view built by `runner/dispatcher.ts`/provider loop (`lat.md/tools.md#Observations`); the only reserve-bearing surface is the separate tool `tools/registry/scheduler.ts#get_action_capacity:205-237`, reached via `TOOL_REGISTRY` (`tools/registry.ts:127,447`) and `invokeTool`.

**`--seed 1` probe:** `bun probes/probe-orientation.ts` serialized the observation: `observationHasReserveFields = { overheadReserveHours:false, availableCrewHours:false, schedulableCrew:false, truckSlots:false }`; `observationCapacity = { active:0, queued:0, paused:0, machineSlots:10, crewSlots:1 }`. The tool call itself succeeded (`toolReachable.get_action_capacity: true`).

**Impact:** an agent relying on its standard observation (as `lat.md/tools.md#Observations` encourages) cannot see the binding limit, so it must discover and spend a round on a second tool. This weakens the "before committing orders" orientation contract.

**Fix:** extend the `capacity` object built at `observe.ts:1868-1876` with `overheadReserveHours`, `availableCrewHours`, `schedulableCrew`, `truckSlots` and `boundTruckSlots`, computed from the same `capacityResourcesForState`/`resolveOverheadReserveHours` helpers, and add `enablingTool: 'get_action_capacity'` for a deeper read.

---

## F5 — Medium: truck-slot cap is never derived from the fleet

**File/symbol:** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:69-77`, line 73: `trucks: base.trucks` unconditionally (default `1` from `:40-44`).

**Live-caller chain:** `capacityResourcesForState` feeds `get_action_capacity` (`registry/scheduler.ts:156-159`), `activate_work_order` (`registry-work-order-activation.ts:80-83`), `runScheduler` (`scheduler/index.ts:264`), `createSession` (`dispatcher.ts:380`) and `buildObservation` (`observe.ts:1868`). The enforcement site `runScheduler:530-537` uses `effectiveResources.trucks ?? 1` via `boundTruckSlots` (`:232-242`). No caller can raise the value.

**`--seed 1` probe:** `bun probes/probe-overload.ts` — `machinesInFleet: 10`, `reportedTrucks: 1`, `resourcesTrucks: 1`, `trucksDerivedFromFleet: false`; 2 queued hauls → `haulActive: 1`, `haulQueued: 1`.

**Impact:** `lat.md/scheduler.md#Capacity` ("truck slots are bounded against the `trucks` fleet") is not implemented: buying or hiring haul capacity cannot raise the one truck slot, so the agent's over-ordering strategy cannot bind or utilize a realistic truck limit.

**Fix:** in `capacityResourcesForState` (`:62-77`), count serviceable haul-capable machines (mirroring the `serviceableMachines` filter) and return `trucks: Math.max(base.trucks, serviceableTrucks)`; add a test that adding a second haul-capable machine raises `get_action_capacity().trucks`.

---

## F6 — Low: the raw `crewHours` field and "floor" wording mislead about the reserve/crew baseline

**File/symbol:** `src/farmbench/tools/registry/scheduler.ts#get_action_capacity:211` publishes `crewHours: capacity.crewHours` (unreserved) beside `availableCrewHours` (`:214`); `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:71` sets `crew = 1 + employed`, which can be *below* the default `base.crew = 2`.

**Live-caller chain:** tool field ← `phaseCapacity` (`capacity.ts:92-129`) ← `get_action_capacity` (`registry/scheduler.ts:160-161`) ← `TOOL_REGISTRY`/`invokeTool`. Documented claim: `lat.md/scheduler.md#Crew capacity caveat` says `DEFAULT_CAPACITY_RESOURCES` "is the floor."

**`--seed 1` probe:** `bun probes/probe-orientation.ts` — `crewHours 6` vs `availableCrewHours 5.66`, `defaults.crew: 2` but reported `crew: 1` (`out-orientation.json`).

**Impact:** a text-only agent may anchor on `crewHours` and over-budget by the reserve share, and may believe the baseline crew of 2 is guaranteed when a solo farm actually reports 1.

**Fix:** rename the field to `rawCrewHours` (or add `crewHoursIncludesReserve: false`) in the tool result, and reword `lat.md/scheduler.md#Crew capacity caveat` to say live headcount replaces the default crew value while machines/trucks retain a floor.

---

## F7 — Low: no season-level evidence that the reserve ever bound work

**File/symbol:** `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:1126-1146` emits no reserve-specific effect/notice, and `src/farmbench/runner/scripted.ts#runScriptedFarmYear` result carries no reserve-vs-dispatched-hours aggregate. `grep` over `src/` found no scheduler `RESERVE_*` notice code (`RESERVE_ALERT` in `tools/registry/foundation.ts:297` is an unrelated market/auction code).

**Live-caller chain:** `createSchedulerSystem` → `runScheduler` → `applyEffects` (`scheduler/index.ts:679-681`) is where notices/effects are emitted; no reserve code is added there. `runScriptedFarmYear` is the public deterministic driver invoked by the seed-1 year probe.

**`--seed 1` probe:** `bun probes/probe-year.ts` — `outcome: completed`, `profitCents: 240167`, `ticks: 1460`, `finalHash b5ec822f…`, with opening reserve `1.36h/day` reported but no artifact field recording reserve-adjusted vs dispatched hours. (This audit makes no profitability claim; the result is settlement evidence only.)

**Impact:** a fixed-seed replay cannot answer "did the reserve constrain this season?" — the reported metric is not backed by observable settlement evidence, which is the lens's acceptance criterion.

**Fix:** emit a bounded `OVERHEAD_RESERVE_APPLIED` effect in `createSchedulerSystem` when the reserve shaves dispatch, and add a `reserveHoursTotal` / `dispatchedHoursTotal` aggregate to `runScriptedFarmYear`'s result; add a differential seed-1 test between default reserve and `overheadReserveHours: 0` asserting different settled progress.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Auto-dispatch binds 3 operators while `get_action_capacity` reports `schedulableCrew 2` |
| F2 | High | Default tick dispatch ignores `overheadReserveHoursForState`; full `fieldHours` progress |
| F3 | High | `availableCrewHours` has no engine caller; published metric bounds nothing |
| F4 | Medium | Observation exposes only `machineSlots`/`crewSlots`; no reserve/schedulable/truck fields |
| F5 | Medium | `trucks` always defaults to 1 regardless of the 10-machine fleet |
| F6 | Low | Raw `crewHours` unlabeled; "floor" wording false for crew |
| F7 | Low | No reserve-binding notice or season aggregate in settled evidence |
