# Findings and fixes — overhead reserve capacity

**Verdict: READY-WITH-GAPS.** The reserve and slot caps are live and bound real work, but the
agent-facing capacity result is a gross-capacity report, not a free-slot report. Every finding
below cites current file/symbol evidence and a live-caller chain; no fixed-seed dispatcher probe
was run (operator instruction), so no finding relies on executed runtime behavior.

Severity counts: **1 Medium (F1), 4 Low (F2–F5).**

---

## F1 [Medium] `get_action_capacity` omits bound operators, bound trucks and the dispatch-slot truth

**Where:** `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` →
`get_action_capacity` invoke (`:194-336`). It publishes `schedulableCrew: crewAfterReserve.slots`
(`:297`) and `trucks: resources.trucks` (`:291`) without netting bindings, and `crewHours`
(`:272-276`) subtracts only milking hours, not the overhead reserve. `boundMachines` /
`schedulableMachines` (`:226-238, 293-296`) are the only netted fields.

**Live caller chain:** `TOOL_REGISTRY` ← `schedulerToolEntries` →
`availableToolsForState` (phase `*`) → `runner/dispatcher.ts#invokeTool` → `toolContext`
(`:1537-1554`) → `tool.invoke` (`:1556`) → this handler. The engine truths it fails to project:
- `slots` comes from `capacity.ts#crewSlotsAfterReserves:751-759` (`crewHours > 0 ? effectiveCrew : 0`),
  which never calls `work-orders.ts#boundOperatorIds:1818-1822` (live in
  `registry-work-order-activation.ts:1036-1045`) and never filters exhausted/unqualified operators
  (dispatch does: `scheduler/index.ts:849-903, 938-962`).
- `trucks` comes from `capacity.ts#capacityResourcesForState:398`; the binding cap is
  `scheduler/index.ts#boundTruckSlots:508` used at `:799, 1259` and checked at `:833-836`.
- `capacity.ts#capacityTruthView:1039-1083` already computes `dispatchSlots` via
  `availableSlotsFor` (`:1057-1062`), but its only live caller is `capacityWithChoreReserve:801`,
  which reads only `.choreReserveHours`; no tool result includes `dispatchSlots` or
  `governingConstraint`.

**Observed effect (static):** an agent planning from the report can believe N crew slots and one
truck are free while all are bound; the next tick queues its order with `phase_capacity` and a
`CAPACITY_SHORTFALL` notice (`scheduler/index.ts:824-836, 1378-1401`). This is exactly the
prompt's suspected seam, corrected in scope: reserve-adjusted hours *are* reported, net free
slots are not.

**Fix (exact):**
1. In `registry/scheduler.ts`, import `boundOperatorIds` from `engine/scheduler/work-orders.ts`
   and `boundTruckSlots` from `engine/scheduler/index.ts`.
2. After `:238`, build `holdingOrders = state.workOrders.filter(o => isResourceHoldingStatus(o.status))`
   (import `isResourceHoldingStatus` from `work-orders.ts`), then compute
   `boundOperators = new Set(boundOperatorIds(holdingOrders)).size`,
   `freeOperatorSlots = Math.max(0, crewAfterReserve.slots - boundOperators)`,
   `boundTrucks = boundTruckSlots(holdingOrders, state)`,
   `freeTruckSlots = Math.max(0, resources.trucks - boundTrucks)`.
3. Publish `dispatchSlots = availableSlotsFor(resources, boundMachines.size, boundOperators,
   crewAfterReserve.slots)` (import `availableSlotsFor` from `engine/scheduler/capacity.ts`), and
   replace `schedulableCrew` with the filtered count or document it as gross.
4. Make `crewHours` reserve-adjusted (use `crewAfterReserve.crewHours`) or rename it
   `nominalCrewHours`; add typed fields to `docs/reference/tools/scheduler.json#get_action_capacity`
   output schema.
5. Add a committed parity assertion (in a later authorized run) comparing `freeOperatorSlots` /
   `freeTruckSlots` / `dispatchSlots` with the number of orders the activation gate can bind on
   the same state.

**Evidence:** source-verified (handler, tool registry, dispatcher, scheduler loop, capacity module).

---

## F2 [Low] `schedulableCrewSlots` is a dead helper that enforces no machine/truck cap

**Where:** `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots:766-779`. It maps
`(effectiveCrew, reserveHoursPerDay)` to `effectiveCrew` or `max(1, effectiveCrew - 1)`; it takes
no resources, machines, trucks or bindings.

**Live caller chain:** none in `src/farmbench/engine` or `src/farmbench/tools`. It is only
re-exported by `public/engine.ts:806`, `public/engine-operations.ts:142` and listed in
`api-manifest.json:960`. The live slot formulas are `crewSlotsAfterReserves:751-759` plus
`availableSlotsFor:652-662` (dispatch callers `scheduler/index.ts:1266-1271, 1346-1351`) and the
truck gate (`scheduler/index.ts:1257-1262`). Yet `lat.md/scheduler.md#Capacity:47` presents it as
a live conversion helper and `lat.md/tests/unit-engine.md:4367` asserts dispatch respects it.

**Observed effect (static):** a published symbol with no caller; an external caller using it would
get a number that ignores fleet and truck state and disagrees with dispatch.

**Fix:** delete `schedulableCrewSlots`, or rename to `crewSlotsAfterOverheadReserve` with a
deprecation comment pointing to `availableSlotsFor` + `boundTruckSlots`; update
`lat.md/scheduler.md#Capacity` and the `lat.md/tests/unit-engine.md` description. Wire
`capacityTruthView.dispatchSlots` into `get_action_capacity` (F1) so one truth is public.

**Evidence:** source-verified (definition plus `src/` caller grep).

---

## F3 [Low] `DEFAULT_CAPACITY_RESOURCES` is a phantom machine floor, not a neutral baseline

**Where:** `capacity.ts#DEFAULT_CAPACITY_RESOURCES:81-85` (`crew 2, machines 1, trucks 1`) and
`capacityResourcesForState:389-398`. Crew is always `1 + employed`, trucks are always
`serviceableTrucks`; `base.machines` is kept only when `state.machinery.machines.length === 0`
(`:392-394`), so an empty fleet reports one machine.

**Live caller chain:** `createSession` defaults `capacityResources` to the constant
(`runner/dispatcher.ts:409-411`) → dispatcher `toolContext.capacityResources` derives from it
(`dispatcher.ts:1537-1542`) → `get_action_capacity` uses it as `base`
(`registry/scheduler.ts:201-205`); `createSchedulerSystem` passes the same session value to
`capacityResourcesForState` (`scheduler/index.ts:2292-2296`). Pure-derivation callers with no
base: `herd-work.ts:212-215`, `observe-views.ts:2115, 5325`.

**Observed effect (static):** with every machine sold, `get_action_capacity` and dispatch see
`machines: 1, schedulableMachines: 1` although no unit can bind (activation finds no
`capableMachineIds`), and the catalog-blind observation block can disagree with the catalog-aware
tool. This contradicts `lat.md/scheduler.md#Capacity:49,174` ("never a phantom slot").

**Fix:** in `capacityResourcesForState`, return `machines: 0` for an empty fleet; require a zero
baseline from state-owning callers and reserve `DEFAULT_CAPACITY_RESOURCES` for no-state callers;
update `herd-work.ts:212` and `observe-views.ts:2115,5325`; document merge precedence in the
function comment; assert `machines: 0, schedulableMachines: 0` in `get_action_capacity`.

**Evidence:** source-verified; no runtime probe.

---

## F4 [Low] `capacityTruthView.dispatchSlots` counts non-unique bound IDs

**Where:** `capacity.ts#capacityTruthView:1057-1062` uses
`boundMachineIds(state.workOrders).length` and `boundOperatorIds(state.workOrders).length`;
`governingConstraintForWorkOrder:976-986` does the same. `work-orders.ts#boundMachineIds:1798-1802`
and `#boundOperatorIds:1818-1822` return one array entry per holding order with no de-duplication.
Dispatch and the tool do deduplicate: `scheduler/index.ts:793-794, 1264-1265` wrap them in `Set`,
and `registry/scheduler.ts:226-238` builds a `Set`.

**Live caller chain:** `capacityTruthView` → only `capacityWithChoreReserve:801` (reads
`choreReserveHours`, not `dispatchSlots`); `governingConstraintForWorkOrder` → only
`capacityTruthView:1067-1081` when an `orderReadout` is passed, and no live tool passes one. So
the defect is latent until F1 wires `dispatchSlots` into the tool, but it would then understate
free slots whenever duplicate machine/operator ids are present (e.g. imported or legacy binding
stamps).

**Fix:** in `capacity.ts`, use `new Set(boundMachineIds(state.workOrders)).size` and
`new Set(boundOperatorIds(state.workOrders)).size` in both `capacityTruthView` and
`governingConstraintForWorkOrder`; add `boundMachineIdSet` / `boundOperatorIdSet` helpers in
`work-orders.ts` and reuse them from dispatch, the tool and the truth view so all three share one
counting authority.

**Evidence:** source-verified; no runtime probe.

---

## F5 [Low] The per-phase/peak reserve parameter is never exercised

**Where:** `capacity.ts#overheadReserveHoursForState:514-545` takes `phase = 'field'`; its only
callers pass `state` alone (`capacity.ts:804, 831`; via `resolveOverheadReserveHours` at
`scheduler/index.ts:708`, `registry/scheduler.ts:214`, `herd-work.ts:227`; `registry/scheduler.ts:285`).
`upkeep.ts#overheadReserveHours:83-102` applies `PEAK_PHASE_MULTIPLIER = 1.5` only when
`PEAK_UPKEEP_PHASES` (`:65-69` = `planting`/`harvest`/`calving`, i.e. seasons) includes the value,
which `'field'` and clock phases (`M`/`A`/`E`/`N`) never do. `lat.md/machinery-labor.md#Inputs and
upkeep:69` documents the 1.5× seasonal peak as live.

**Live caller chain:** as in stage 3; the resolver is live on tool, activation and herd paths, but
the phase argument never varies.

**Observed effect (static):** the reserve is positive and prorated per phase (so it binds), but
the documented seasonal tightening never applies; the reserve is weakest in the exact windows the
docs say it peaks.

**Fix:** derive the season from `state.clock.day` (`core/calendar.ts#seasonForRunDay`) inside
`resolveOverheadReserveHours` and pass it to `overheadReserveHoursForState` as `phase`, keeping the
daily floor and chore/duty/automation adjustments unchanged; or remove the parameter and correct
`lat.md/machinery-labor.md#Inputs and upkeep`.

**Evidence:** source-verified by caller grep; no runtime probe.

---

## Additional caveats (observed, not severity-ranked)

- `registry-work-order-activation.ts:1053-1060` returns overload as `code: 'OK'` with
  `queuedReason: 'phase_capacity'`; an agent checking only the success code thinks work started.
  Prefer a distinct `QUEUED` code with an estimated dispatch phase.
- Activation re-derives capacity without the catalog (`:155-158`) while dispatch and the tool pass
  `context.catalog.equipment` (`scheduler/index.ts:2292-2296`, `registry/scheduler.ts:201-205`),
  and activation has no truck-fleet cap — see stage 5.
- Slots are all-or-nothing on positive hours (`capacity.ts:758`), and the reported crew count
  includes operators dispatch rejects for fatigue/qualification (stage 4); both are folded into
  F1 rather than counted separately.

## Resolved since prior audit

The prior report in this folder (historical lead, dated 2026-12-16) is compared against the
current checkout:

- **Not resolved:** prior F1 (un-netted operator/truck slots), F2 (`schedulableCrewSlots` dead),
  F3 (phase parameter unused), F4 (queue returns `OK`) and F5 (defaults merge) are all still
  present in the current source with only line-number drift.
- **Changed, not fixed:** the current `capacityTruthView` exposes `dispatchSlots` and
  `governingConstraint` (`capacity.ts:1039-1083`) where the prior report saw only raw slots, but
  neither is wired to a live tool and `dispatchSlots` now carries the F4 defect. The capacity tool
  already published `overheadReserveHours` / `availableCrewHours` at the prior audit, so the
  original prompt premise ("no reserve reported") was already stale then.
- **No newly resolved finding:** nothing in the current checkout closes a prior gap; re-running
  was to verify fixes, and none are present.

## Verified working (source-verified)

- The reserve is state-derived (workers, fleet, livestock, duties, chores, automation) and
  deducted per phase in the tool, activation gate, scheduler pass and herd path
  (`capacity.ts:514-545, 584-640`; `registry/scheduler.ts:214-225`;
  `registry-work-order-activation.ts:1007-1016`; `scheduler/index.ts:708-716`; `herd-work.ts:225-228`).
- Machine/operator exclusivity and the single-truck double-booking refusal are live
  (`registry-work-order-activation.ts:1017-1045`; `machine-capability.ts:130-150`;
  `capacity.ts:268-296`).
- Dispatch really bounds progress by reserve-adjusted hours, machine slots and truck slots, and
  queues rather than over-binding (`scheduler/index.ts:782-841, 1193, 1257-1262, 1378-1401`).
- Chore reservation is on by default in new runs and is an explicit opt-out
  (`run-config.ts:265`; `capacity.ts:813-832`).

## Evidence and probe note

No tests, no dispatcher/script probe and no live model API were used. "Runtime behavior was not
re-probed" applies to the whole report; every finding is a file/symbol pair with a live-caller
chain as required by the prompt.
