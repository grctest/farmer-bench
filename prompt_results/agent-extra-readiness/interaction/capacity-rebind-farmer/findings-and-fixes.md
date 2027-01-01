# Findings and fixes

All findings are ranked by impact on an AI agent's ability to learn from capacity signals and rebind dispatch slots. Each cites either a live caller chain (file + symbol) or a fixed-seed `--seed 1` probe result.

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | High | `get_observation` counts yard-only construct machines as field machine slots; `get_action_capacity` and dispatch do not | `probe-01` (10 vs 11); `observe-views.ts:7920`; `observe.ts:328` |
| F-02 | High | Documented `capacityTruthView` / `governingConstraint` has no live tool or UI caller | `probe-04` keys; `rg` in `src/`; `capacity.ts:814,981,1052` |
| F-03 | High | A hired hand is reported as `schedulableCrew` before it is qualified; machine work needs specialty + equipment_training + PPE | `probe-02` `hireOnly` (`REGULATORY_BLOCK`); `probe-01` `crew: 2` |
| F-04 | High | First freezing Night lays up all idle machines, silently zeroing purchased capacity for the year | `probe-03` (day-2 `machines: 0`); `machinery-system.ts:2603`; `machinery.ts:1595` |
| F-05 | Medium | `start_work_order` creates `proposed` orders that no phase tick dispatches and returns no enabling tool | `probe-04` (`proposed` before/after tick); `scheduler/index.ts` dispatches `active`/`queued` only |
| F-06 | Medium | `capacityResourcesForState.machines` counts implements/headers as machine slots; not a power-unit ceiling | `probe-01` (subsoiler adds a slot); `capacity.ts:320,404` |
| F-07 | Low | `activate_work_order` schema rejects snake-case `attachment_id`, which the handler accepts | `probe-04`; `input-schema-fallbacks.json` (`activate_work_order`); `registry-work-order-activation.ts:1366` |
| F-08 | Low (doc) | `DEFAULT_CAPACITY_RESOURCES` described as a "floor"; code treats it as a fallback only | `probe-01` base override; `capacity.ts:350,396,404,409`; `lat.md/scheduler.md:49` |
| F-09 | Medium (evidence) | Committed seed-1 365-day artifact never buys capacity and ends at -23,045,970¢ with 0 harvested lots | `docs/reference/scripted-year-baseline.json`; `rg` over `src/farmbench/runner/` |

## F-01 — Observation capacity omits the equipment catalog

**Where:** `src/farmbench/engine/observe-views.ts:7920` (`buildObservationTail`) calls `capacityResourcesForState(state)`; `src/farmbench/tools/registry/observe.ts:328` (`get_observation`) passes no `catalog` into `buildObservation`.

**Observed:** after `buy_machine {equipmentId:'skid_loader_bucket', used:true}` the same state reads `get_action_capacity.machines = 10` and `get_observation.capacity.machineSlots = 11` (`probe-01-capacity-orientation.seed1.out`).

**Fix:** in `buildObservationTail`, call `capacityResourcesForState(state, undefined, options.catalog?.equipment)`; in `get_observation`, pass `catalog: context?.catalog` to `buildObservation`. For consistency also pass `catalog?.equipment` in `registry-work-order-activation.ts:168`, `registry-work-order-zones.ts:279`, `registry-work-orders.ts:2910`, `engine/herd-work.ts:223`.

## F-02 — Governing-constraint readout is dead

**Where:** `src/farmbench/engine/scheduler/capacity.ts#capacityTruthView` (1052) is called only by `capacityWithChoreReserve` (814) for `choreReserveHours`; `governingConstraintForWorkOrder` (981) is called only by `capacityTruthView`. `rg` finds no tool, observation, UI (`src/_astro`, `src/_elysia`), or API-barrel consumer.

**Observed:** `probe-04` shows `get_action_capacity` keys are only the counters and queues; no `governingConstraint` or `bindingConstraint`. An agent cannot tell that seed-1 dispatch is crew-bound (crew 1 vs machines 10).

**Fix:** compute a binding-constraint summary in `get_action_capacity` from `availableSlotsFor` and resource counts (e.g. `bindingConstraint: 'crew' | 'machine' | 'implement' | null` plus `limitingValue`). Optionally add a `capacityTruthView` slice to `get_observation`. If the UI truly reads the label, add that caller; otherwise remove the claim from `lat.md/scheduler.md:55`.

## F-03 — Hired crew is counted before it is qualified

**Where:** `src/farmbench/engine/scheduler/capacity.ts:399` (`bindableCrew` uses `workerAvailable` only) and `763` (`crewSlotsAfterReserves` returns raw headcount); activation gates in `src/farmbench/tools/registry-work-order-activation.ts` (specialty at line 501, `equipmentOperationSafetyGate` at line 519, PPE at line 576).

**Observed:** `probe-01` after `hire_worker` reports `crew: 2`, `schedulableCrew: 2`, `bindableCrew: 2`; `probe-02` shows binding that new hand to a till order returns `REGULATORY_BLOCK { required: 'equipment_training' }`, then still `REGULATORY_BLOCK` after adding the specialty, and only succeeds after the cert exam + PPE. The expanded branch needs 9 prep tool calls.

**Fix:** add an operation-aware crew count to `get_action_capacity` (e.g. `qualifiedCrewByOperation` built from `operatorQualifiedForOperation` and `operatorQualifiedForOperation`'s specialty/cert checks) and list missing gates with `enablingTool` in the hire response. Do not name the raw count `schedulableCrew` without noting the qualification gates.

## F-04 — Winter lay-up zeroes idle capacity

**Where:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (2603) auto-lays up every idle machine when `isFreezingSeason` (`machinery.ts:1595`, `day <= 45 || day >= 330`); `machineLaidUpForYear` (`machinery.ts:778`) then excludes it from `capacityResourcesForState` and activation returns `MACHINE_LAID_UP`.

**Observed:** `probe-03` shows `machines: 11` in evening then `machines: 0, schedulableMachines: 0` on the next morning after the day-1 Night pass. Recovery needs `end_day` (to exit reflection) then `unlay_machine` per machine — confirmed manually with seed 1.

**Fix:** add `laidUpMachines` and `daysUntilFreeze` to `get_action_capacity`/`get_observation`, and consider exempting machines acquired within the last few days from automatic lay-up in `applyMachineLayUp` (or emit a critical notice before the Night pass so the agent can keep the unit bound).

## F-05 — `start_work_order` makes inert proposals

**Where:** `src/farmbench/tools/registry/scheduler.ts:347` (`start_work_order`) calls `createOperationWorkOrder(..., undefined)` with no `requireRunnable`/binding; `createWorkOrder` initialises `status: 'proposed'` (`engine/scheduler/work-orders.ts:669`). `runScheduler` only processes `active` / `queued`.

**Observed:** `probe-04`: `start_work_order` → `status: 'proposed'` with no `enablingTool`; after one `end_phase` the order is still `proposed`.

**Fix:** either bind/queue via `bindRunnableCropWorkOrder` as the crop tools do, or return `enablingTool: 'activate_work_order'` and a status message on the proposal. The doc line `lat.md/scheduler.md:102` should not imply every work-order-creating path binds or queues.

## F-06 — Machine slots count implements, not power units

**Where:** `src/farmbench/engine/scheduler/capacity.ts:320` (`isYardOnlyMachine` excludes only single-capability `construct` rows) and `capacity.ts:404` (machines = serviceable fleet minus grounded).

**Observed:** on seed 1 the 10-row fleet includes 2 tractors, 1 combine, 3 headers, a planter, a sprayer, a chisel plow and a cultivator; buying a `subsoiler` raises `machines` 10 → 11 (`probe-01`).

**Fix:** publish a separate `powerUnitSlots` (catalog `power_hp > 0` or `mount !== 'tractor'`) and use it for `availableSlotsFor`/`schedulableMachines`, or rename the current count to `equipmentSlots`.

## F-07 — Snake-case `attachment_id` rejected by `activate_work_order`

**Where:** `src/farmbench/tools/input-schema-fallbacks.json` `tools.activate_work_order` lists `attachmentId` but not `attachment_id`; the handler reads both (`registry-work-order-activation.ts:1366`).

**Observed:** `probe-04`: `activate_work_order {..., attachment_id: 'chisel_plow_12ft'}` → `VALIDATION_ERROR` ("must NOT have additional properties"). Camel-case `attachmentId` works.

**Fix:** add `attachment_id`/`header_id` aliases to the `activate_work_order` schema fallback (and regenerate any schema artifacts), or normalise argument names in the dispatcher.

## F-08 — `DEFAULT_CAPACITY_RESOURCES` doc says "floor"

**Where:** `lat.md/scheduler.md:49`; code at `capacity.ts:350-425`.

**Observed:** `probe-01` session base `{crew:9, machines:9, trucks:9}` yields `{crew:1, machines:10, trucks:1}`; a no-worker state yields crew 1 and a no-truck state yields trucks 0, both below the constant.

**Fix:** reword to "fallback only; never a floor or phantom slot" and consider renaming the exported constant to `FALLBACK_CAPACITY_RESOURCES` with a deprecated alias.

## F-09 — No year-scale capacity-purchase evidence; reference year is loss-making

**Where:** `docs/reference/scripted-year-baseline.json` attempt seed 1: `terminalNavCents: 12064668`, `profitCents: -23045970`, `harvestedCropLots: 0`; `src/farmbench/runner/scripted.ts#runScriptedFarmYears` and `lifecycle-drivers.ts` have no `buy_machine`/`hire_worker`/`get_action_capacity` calls.

**Fix:** add a deterministic capacity-expansion scenario to the reference suite (or at least a short reduced-horizon reference) that buys a used implement/tractor and hires+qualifies a hand, and records the dispatch/progress delta and settlement. Until then, the year-scale claim "buying machines or hiring crew raises throughput over a 365-day season" is unverified.

## Non-findings (verified working)

- `capacityResourcesForState` and `phaseCapacity` are live, per-tick, state-derived (`source-verified`; `probe-01`, `probe-03`).
- A full hire+qualification+purchase expansion does rebind dispatch in the same seed-1 window (`probe-02`: 1 → 2 dispatched, both ~72% progressed).
- `DEFAULT_CAPACITY_RESOURCES` is never frozen into a session's counts (`probe-01` base-override).
- Purchase settlement is real (cash/ledger), and the used market delivers immediately (`probe-01`).

## Implementation status (2026-12-31)

All nine audit findings are implemented and verified. Existing probe evidence under `probes/*.seed1.out` is retained as the original audit evidence; the post-fix verification uses the new regression test and the commands recorded in [verification.md](verification.md).

| Finding | Severity | Status | Files / symbols changed | Verification evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`buildObservationTail` passes `options.catalog?.equipment`), `src/farmbench/engine/observe.ts` (`get_observation` passes `catalog` into `buildObservation`), `src/farmbench/tools/registry-work-order-activation.ts`, `registry-work-order-zones.ts`, `registry-work-orders.ts` (catalog threaded into `capacityResourcesForState`) | `tests/unit/agent-extra-capacity-rebind-farmer.test.ts` — observation `machineSlots` equals action `machines` after a yard-only purchase; re-run of `probe-01` shows 11 vs 11 |
| F-02 | High | Implemented and verified | `src/farmbench/engine/scheduler/capacity.ts` (`bindingConstraintForCapacity` exported), `src/farmbench/tools/registry/scheduler.ts` (`get_action_capacity` publishes `bindingConstraint` and per-order `governingConstraints` using `capacityTruthView` / `governingConstraintForWorkOrder`), `src/farmbench/engine/observe-views.ts` (capacity slice publishes `bindingConstraint`) | Regression test asserts `bindingConstraint.kind === 'crew'` on the seed-1 baseline; `probe-04` now reports the `bindingConstraint` key |
| F-03 | High | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` (`qualifiedCrewByOperation` in `get_action_capacity`), `src/farmbench/tools/registry/labor.ts` (`hire_worker` returns `operationReadiness` with `missingGates`, `enablingTool`, and explanatory note) | Regression test asserts `hire_worker` names the missing gates before binding and that `qualifiedCrewByOperation.till` stays 1 after a bare hire |
| F-04 | High | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` (`layUpWindow: {freezing, daysUntilFreeze, freezeWindowStartDay, laidUpMachines}`), `src/farmbench/engine/observe.ts` and `observe-views.ts` (`laidUpMachines` in capacity slice); `machineLayUpWindowForState` is the single window source | Regression test asserts the lay-up window fields are published on day 1 with zero laid-up machines and a future freeze-window start |
| F-05 | Medium | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` (`start_work_order` wraps the result with `withActivationView(..., 'activate_work_order')`) | Regression test asserts a proposed order returns `enablingTool: 'activate_work_order'` and `workOrderStatus: 'proposed'` |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/scheduler/capacity.ts` (`powerUnitSlots` derived from `isPowerUnitMachine`), `src/farmbench/tools/registry/scheduler.ts`, `src/farmbench/engine/observe.ts`, `observe-views.ts` publish `powerUnitSlots`; `machines` semantics documented in `lat.md/scheduler.md` | Regression test asserts `powerUnitSlots <= machines`; probe-01 still shows the implement-not-power-unit distinction |
| F-07 | Low | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.json` / `input-schema-fallbacks.ts` (`TOOL_ARG_ALIASES` auto-aliases `attachment_id` -> `attachmentId`) | Regression test activates with `attachment_id` and gets `OK`; `probe-04` also reports `OK` |
| F-08 | Low (doc) | Implemented and verified | `lat.md/scheduler.md` lines 49 and 102 reworded to describe `DEFAULT_CAPACITY_RESOURCES` as a fallback only, and to document `bindingConstraint` / `qualifiedCrewByOperation` / `layUpWindow` | `lat check` reports no new errors from the edited scheduler sections (repo-wide pre-existing lat errors are unrelated) |
| F-09 | Medium (evidence) | Implemented and verified | `tests/unit/agent-extra-capacity-rebind-farmer.test.ts` adds a deterministic reduced-horizon capacity-expansion test: baseline 1 progressed order vs expanded (hire + specialty + cert + PPE + spend limit + tractor + implement) 2 progressed orders, with opening-cash settlement check | `bun test tests/unit/agent-extra-capacity-rebind-farmer.test.ts` — 5 pass, 0 fail |

Intentional behavior changes:

- `get_action_capacity` and the observation capacity slice gained additive readouts (`bindingConstraint`, `qualifiedCrewByOperation`, `dispatchSlots`, `powerUnitSlots`, `layUpWindow`, `governingConstraints`); existing counters are unchanged.
- `hire_worker` gained an additive `operationReadiness` block; no existing fields changed.
- `start_work_order` now returns `enablingTool: 'activate_work_order'` on proposed orders through `withActivationView`; the proposal still remains `proposed` until `activate_work_order`.
- `activate_work_order` accepts snake-case `attachment_id` through the existing alias generator.

Committed golden/reference artifacts were not regenerated in this pass (per task instructions). The year-scale 365-day reference artifact is unchanged; the reduced-horizon regression test provides the new deterministic capacity-expansion evidence.
