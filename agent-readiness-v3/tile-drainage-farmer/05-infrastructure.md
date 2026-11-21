# Stage 5 — Infrastructure

**Question:** are ditches, culverts, lanes, and entrances live with inspection dues, failure-blocked
field work, and charged repairs?

## Intended behavior (lat.md)

Ditches, culverts, lanes and entrances have a bounded inventory with condition, due days, seeded
inspection failures and repair costs; `infrastructureBlocksField` blocks field work on failed
assets, `advanceInfrastructureNight` rolls night failures from the run seed, and
`assertInfrastructureState` validates the inventory
[[lat.md/land-water.md#Drainage]]. The inventory now also covers fences, gates, barns, silos,
bins, wells, pumps, and generators [[lat.md/land-water.md#Farm utilities]]. One-off chores include
ditch/noxious-weed mowing and lane/culvert checks via `assign_task`
[[lat.md/machinery-labor.md#Labor]].

## What works now

- All four tools are registered and reachable
  (`src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`):
  `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`,
  `get_infrastructure_status`. Seed-1 probe registered a `ditch` (`conditionPct:60`,
  `repairCostCents:50000`, `dueDay:90`) and a `culvert` (`conditionPct:50`, `dueDay:120`); both
  appeared in `get_infrastructure_status` with the expected fields.
- `INFRASTRUCTURE_ASSET_KINDS` includes all twelve kinds
  (`src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`, lines 18–31);
  `InfrastructureAssetState` carries condition, due day, repair cost, inspection dates, and
  failure dates (`#InfrastructureAssetState`, lines 37–49).
- Inspect rolls a real seeded failure: `inspectInfrastructureAsset` (`#152`) returns
  `INSPECTION_DEFECT` when failed, `OK` otherwise. Probe at day 1 with condition 60 returned
  `failed:false` and stamped `lastInspectedDay:1`.
- Night failure is live on owner-only farms: `advanceInfrastructureNight`
  (`#advanceInfrastructureNight`, lines 417–497) is called unconditionally from
  `src/farmbench/engine/automation.ts#runNightAutomations` (line 66), which the scheduler calls
  every night (`src/farmbench/engine/scheduler/index.ts`, line 982) — no `state.labour` gate.
  Probe: a `conditionPct:5` ditch failed at day 92 (due day 90) with `INFRASTRUCTURE_FAILED`
  notices and condition degraded to `0`.
- Failure-blocked field work is wired: `infrastructureBlocksField`
  (`#infrastructureBlocksField`, lines 304–313) is consulted in the scheduler at lines 386, 525,
  829, 871; `failedInfrastructureKinds` (`#291`) gates tool paths in
  `src/farmbench/tools/registry/field-work.ts` (lines 209, 1049); `failedStorageSpoilageFactor`
  (`#283`) is applied in `src/farmbench/engine/market-system.ts` (line 219).
- Repair settles cash: `repairInfrastructureAsset` (`#213`) restores condition to 100, clears
  `failed`, and posts a balanced `Infrastructure repair <id>` posting; the tool refuses when cash
  is short (`infrastructure.ts`, lines 120–126).
- `assertInfrastructureState` (`#316`) runs from the invariant hub
  (`src/farmbench/engine/state/invariants.ts`, line 144), so corrupt inventories fail fast.

## What is broken / missing now

- **No inspection-due alert in the observation view (D-03).** `buildObservation` and
  `get_field_status` carry no infrastructure due-day or failed-asset summary. The agent must call
  `get_infrastructure_status` explicitly; `INFRASTRUCTURE_INSPECTION_DUE` notices are the only
  push signal, and there is no `enablingTool` naming `inspect_infrastructure_asset` / 
  `repair_infrastructure_asset` in the observation.
- **Registering an asset is free.** `addInfrastructureAsset` (`#110`) stores `repairCostCents`
  but posts no capital entry; the drainer can create ditches/culverts with no upfront cost, which
  weakens the tradeoff versus paying repair later.
- Tool-layer blocking is partial: the generic `infrastructureBlocksField` gate lives in the
  scheduler, not at every crop-work tool's invoke boundary. A failed lane/entrance blocks work
  orders but an agent can still create certain proposed orders before the scheduler rejects them.

## Exact fixes

1. Add an `infrastructure` summary and a `drainage/infrastructure` alert list to
   `src/farmbench/engine/observe.ts#buildObservation`, with `enablingTool` set to
   `inspect_infrastructure_asset` (due) or `repair_infrastructure_asset` (failed), mirroring the
   `crewHint` / `pendingInputs` patterns.
2. In `src/farmbench/tools/registry/infrastructure.ts#register_infrastructure_asset`, post a
   priced `structures`/`cash` entry for asset installation (or document why registration is a
   free bookkeeping act and only repair is priced).
3. Reuse `infrastructureBlocksField` at the invoke boundary of the field-work tools that create
   crop orders, returning a domain code such as `INFRASTRUCTURE_BLOCKED` with the failing kinds.

See [D-03](findings-and-fixes.md).
