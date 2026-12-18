# Stage 1 — Orientation: does the agent see capacity before ordering?

**Verdict: PARTIAL.** A dedicated, phase-`*` read tool exists and is reachable; the per-round
observation also carries a capacity block, but that block is gross/catalog-blind and can disagree
with dispatch.

## Works

- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` registers
  `get_action_capacity` at order 9, `phase: '*'` (`:194-200`). Its handler (`:200-335`) derives
  resources via `capacityResourcesForState(state, context?.capacityResources, context?.catalog?.equipment)`
  (`:201-205`), applies chore reserve (`:210-212`), computes `phaseCapacity` (`:213`), and publishes
  `windowHours`, `crewHours`, `availableCrewHours`, `crew`, `machines`, `trucks`, `boundMachines`,
  `schedulableMachines`, `schedulableCrew`, queue/active/paused counts and reserve/hour fields
  (`:265-334`). **Live caller chain:** `TOOL_REGISTRY` → `schedulerToolEntries` →
  `availableToolsForState` (phase `*` + state) → dispatcher `invokeToolCore` → handler.
- `src/farmbench/engine/observe.ts#buildObservation` emits `Observation.capacity`
  (`active/queued/paused/machineSlots/crewSlots`, `:2715-2722`, assembled `:4375`) so a text-only
  agent sees queue depth and nominal slots each round. `lat.md/tools.md#Observations` promises
  work orders and readiness views; those are present.
- Queued orders are advertised as recoverable: `observe-views.ts:4940` names `get_action_capacity`
  in the queued-order alert; `observe-alerts.ts`/`enabling-tool-integrity` normalize hints so an
  agent does not follow a phantom tool (`lat.md/tools.md#Tool contracts and perception`).

## Broken / missing for an AI agent

- **Observation capacity is not the dispatch capacity.** `observe-views.ts:5325` calls
  `capacityResourcesForState(state)` with **no equipment catalog** and publishes raw
  `capacityResources.machines`/`.crew` (`:5331-5332`), while `get_action_capacity` passes the
  catalog and subtracts bound machines/reserves. Yard-only `construct` implements are excluded
  only when a catalog is supplied (`capacity.ts#isYardOnlyMachine`, `:313-325`, used at `:374`),
  so `Observation.capacity.machineSlots` can overstate what dispatch will bind. This is the
  "gross slots" seam named in `lat.md/scheduler.md#Capacity`.
- **No free-slot arithmetic in the public view.** `capacityTruthView` computes `dispatchSlots`
  (`capacity.ts:1025-1031`, `:1057-1062`) but no tool or observation publishes it (see F3 in
  `findings-and-fixes.md`). The agent sees `schedulableMachines`/`schedulableCrew` but not the
  combined `min(machines-free, crew-free)` that dispatch actually uses
  (`capacity.ts#availableSlotsFor`, `:652-662`; `scheduler/index.ts:782-788`).
- `src/farmbench/runner/dispatcher.ts#createSession` calls `phaseCapacity(...capacityResourcesForState(...))`
  at `:427-430` and **discards** the result; it is a validation, not an agent-visible preview.
- **Tool surface check (`input-schema-fallbacks.*`):** `src/farmbench/tools/input-schema-fallbacks.json`
  (`tools` table) carries argument keys for `get_action_capacity` (read keys only), `plant_field`,
  `activate_work_order`, `start_work_order`, `cancel_work_order` and `order_input` (including
  `machineId`/`operatorId`, `seedLotId`/`seed_units`, `work_order_id`, `refugeAcres`), so a native
  tool-caller can express the enabling actions the observation names. `resume_work_order` is absent
  from the fallback table but has a hand-written schema in `registry/scheduler.ts:1312`, so it is
  still reachable. This is a **working** part of the surface; `lat.md/tool-domains.md#Schema fallbacks`
  and `lat.md/tool-catalog.md#Provider schema surface` describe the policy.

## Fix

Mirror `get_action_capacity`'s net numbers into `Observation.capacity`: pass the catalog to
`capacityResourcesForState` in `observe-views.ts:5325`, add `dispatchSlots` from
`capacityTruthView`/`availableSlotsFor`, and label `machineSlots`/`crewSlots` as gross totals so
an agent cannot mistake them for free slots.
