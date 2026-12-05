# Stage 6 - Failure drills

## Scope

`inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_bin_safety_status`
and irrigation/housing tools: failed wells/pumps block irrigation, failed barns
reduce usable housing, failed bins/silos increase Night shrink, and repairs restore
the exact blocked seam.

## Trace

- **Inspection/repair.** `inspect_infrastructure_asset`
  (`tools/registry/infrastructure.ts:202-241`) requires the run seed and rolls a
  condition/overdue-driven failure through `inspectInfrastructureAsset`;
  `repair_infrastructure_asset` (`:242-...`) repairs for the recorded cost.
- **Irrigation.** `assertIrrigationOrderGates`
  (`tools/registry/field-work-irrigation-gates.ts:32-66`) rejects an irrigation
  order when `failedInfrastructureKinds` includes `well` or `pump`, with
  `IRRIGATION_ASSET_FAILED` and `enablingTool: 'repair_infrastructure_asset'`.
- **Housing.** Pasture validation (`engine/housing.ts:449-479`) rejects any failed
  asset on the field with `PASTURE_ASSET_FAILED`.
- **Storage shrink.** `failedStorageSpoilageFactor`
  (`engine/infrastructure-assets.ts:1172-1200`) doubles spoilage for failed
  `grain_bin`/`silo`/`flower_cooler`; it is consumed by the storage tool
  (`tools/registry/storage.ts:1831`) and the Night market shrink
  (`engine/market-system.ts:519`), and `grainNightShrinkLoss`
  (`engine/drying.ts:388`) prices the loss.
- **Bin safety.** `get_bin_safety_status` (`infrastructure.ts:449`).

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `inspect_infrastructure_asset` | infrastructure entry, `M/A/E` | infrastructure handler | rolls failure/condition | none | infrastructure asset condition/failed | status tools | none | `src/farmbench/engine/infrastructure-assets.ts` | source-verified | Exposed pass; Executed pass |
| `repair_infrastructure_asset` | infrastructure entry, `M/A/E` | infrastructure handler | restores asset, posts repair cost | none | asset condition/failed | status tools | repair cost ledger | `src/farmbench/tools/registry/infrastructure.ts` (`:245`) | source-verified | Executed pass |
| irrigation gate | field-work order gate | `assertIrrigationOrderGates` | rejects order | none | reads failed assets | code + enabling tool | none | `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds` | source-verified | Effective pass |
| storage shrink | Night market/storage paths | `failedStorageSpoilageFactor`, `grainNightShrinkLoss` | reduces stored value | Night market system | structure/asset state, inventory | `get_bin_safety_status` | inventory write-down | `src/farmbench/engine/drying.ts#grainNightShrinkLoss` | source-verified | Effective pass |

## Gate assessment

- **Exposed/Reachable/Executed:** pass - inspect, repair and status tools are
  registered and the failure state is real.
- **Effective:** pass - failed wells/pumps block irrigation, failed pasture assets
  block grazing, and failed storage increases Night shrink. One drift: the housing
  rejection names `enablingTool: 'repair_infrastructure'` (`housing.ts:469`) while
  the registered tool is `repair_infrastructure_asset` (used everywhere else,
  including `observe-alerts.ts:3278`). See PA39-L3.
- **Observable and recoverable:** partial - the code is specific but the housing
  enabling-tool name does not resolve.
- **Settled and durable:** pass - repair cost is ledger-backed and the failure flag
  is state-owned.
