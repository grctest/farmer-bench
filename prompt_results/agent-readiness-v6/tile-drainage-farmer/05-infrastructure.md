# Stage 5 — Infrastructure (ditches, culverts, lanes, entrances)

**Stage verdict:** Fully functional at the technical-support level. Registration, inspection, priced repair, seeded Night failure, field-work blocking, drainage derate persistence, notices with enabling tools and inventory invariants all have live callers. No new finding is raised in this stage; the only caveat is the accounting treatment already recorded as D-01 for tile (registration also debits `structures`, which is a capital acquisition and therefore appropriate for a new asset).

Seed `1` / standard / 365 days. **No runtime probe** — all claims **source-verified**.

## Public contract

| Tool | Registration | Handler | Engine authority |
| --- | --- | --- | --- |
| `register_infrastructure_asset` | `infrastructure.ts#infrastructureToolEntries` order 59.91, domain `operations`, action `register_infrastructure`, phase M/A/E; required alternatives `assetId`/`asset_id`, `kind` (`registry.ts:583`) | `infrastructure.ts:142–255`: kind validated against `INFRASTRUCTURE_ASSET_KINDS`, unknown field refused, cap `MAX_INFRASTRUCTURE_ASSETS`, cash gate, ledger `structures`/`cash`, `addInfrastructureAsset`, generator install special case, caller condition/due/cost echoed in `ignoredArgs` | `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset` (730), `#INFRASTRUCTURE_ASSET_KINDS` (162–176) |
| `inspect_infrastructure_asset` | order 59.92, action `inspect_infrastructure`, phase M/A/E; required `assetId`/`asset_id` (`registry.ts:584`) | `infrastructure.ts:267–295`: requires `context.seed`, calls `inspectInfrastructureAsset`, maps `failed` → `INSPECTION_DEFECT`, unknown id → `UNKNOWN_ID` | `infrastructure-assets.ts#inspectInfrastructureAsset` (909) |
| `repair_infrastructure_asset` | order 59.93, action `repair_infrastructure`, phase M/A/E; required `assetId`/`asset_id` (`registry.ts:585`) | `infrastructure.ts:307–413`: optional completed `construct` order path (`applyInfrastructureConstruction`), otherwise cash gate + `repairInfrastructureAsset`; refuses `NO_REPAIR_NEEDED` | `infrastructure-assets.ts#repairInfrastructureAsset` (1003), `#applyInfrastructureConstruction` |
| `get_infrastructure_status` | order 59.94, action `get_infrastructure`, phase `'*'` | `infrastructure.ts:424–462+`: rows with condition, due day, failure, repair cost, overdue, service factor, enabling tool, blocking code | `infrastructure-service.ts#infrastructureFieldGate` (302–327), `#infrastructureKindFactor` (177–186) |

## Trace by gate

- **Exposed / Reachable — Pass.** Four distinct registry entries; `kind` schema enum is `INFRASTRUCTURE_ASSET_KINDS` = `ditch, culvert, lane, field_entrance, fence, gate, barn, silo, grain_bin, well, pump, generator, flower_cooler` (`infrastructure-assets.ts:162–176`) — the four drainage/access kinds the persona maintains are present. Required alternatives in `registry.ts#REQUIRED_TOOL_ARGS` mean an empty call fails at validation with a named path.
- **Executed — Pass.** `register` posts cash and adds the asset only after kind/field/cap/cash gates; `inspect` requires the run seed and rolls a condition/overdue failure; `repair` restores condition to 100 and posts the recorded cost, with a no-double-charge construct-work-order branch. All mutations go through engine helpers that re-apply service derates (`applyInfrastructureServiceDerates` calls at `infrastructure-assets.ts:774, 956, 993, 1048, 1127, 1417, 1913, 2252, 2418, 3264, 3271`).
- **Effective — Pass.**
  - `infrastructureBlocksField` (`infrastructure-assets.ts:1247–1257`) blocks field work when a failed asset is of a `DRAINAGE_ASSET_KINDS` kind (`ditch, culvert, lane, field_entrance`, `infrastructure-service.ts:164–169`) and the asset is field-scoped or farm-wide. It is called by the scheduler at `scheduler/index.ts:972, 1250, 1812, 1890`.
  - `infrastructureFieldGate` (`infrastructure-service.ts:302–327`) returns a structured block with `failedAssetIds`, `failedKinds`, `scope`, `code: FIELD_BLOCKED_BY_<KIND>` and `enablingTool: repair_infrastructure_asset`; status rows surface it (`infrastructure.ts:453–462`).
  - Drainage derate: `INFRASTRUCTURE_SERVICE_DERATES` fixes failed-floor factors (`ditch 0.45, culvert 0.55, lane 0.75, field_entrance 0.8`), `drainageAssetServiceFactor` multiplies them (`infrastructure-service.ts:195–208`), and `applyInfrastructureServiceDerates` persists the result into each field's `drainage.assetServiceFactor` (`242–270`). `effectiveDrainageCoefficientMmPerDay` multiplies by that factor (`tile-drainage.ts:194–202`), so a failed ditch really reduces drainage, not just emits a notice.
- **Scheduler / Night — Pass.** `advanceInfrastructureNight` (`infrastructure-assets.ts:3167–3309`) rolls seeded failures on/after `dueDay` once per asset per year (seed on the `machinery` stream keyed by `infrastructure-night:<year>:<asset.id>`), emits unique `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` notices with kind-specific codes and enabling tools, stamps once-per-year notice markers, and applies service derates. It is called from `runNightAutomations` (`automation.ts:556`) inside `scheduler/index.ts#runScheduler` (`:2309`). A freshly registered 100%-condition asset has risk 0 at its first due day, so the inspection tool (not the Night roll) is the normal first-failure path — intact and seeded.
- **Settled / durable — Pass.** `assertInfrastructureState` (`infrastructure-assets.ts:3021`) is invoked from `state/invariants.ts:233`; it validates inventory bounds and ids. Registration/repair use balanced ledger postings and recompute cash from the ledger (`infrastructure.ts:196–219`).
- **Observable / recoverable — Pass.** `get_infrastructure_status` names `repair_infrastructure_asset` or `inspect_infrastructure_asset`; notices carry the same ids/kinds; `observe-views.ts#projectAssetWatch` maps paused orders and failed assets to the repair tool (`land-water.md` §Farm utilities, **committed-artifact**; `observe-views.ts:2489/2516–2518/2605`, **source-verified**).

## Evidence matrix

| Gate | Status | Source symbol(s) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | `infrastructure.ts#infrastructureToolEntries`, `registry.ts#REQUIRED_TOOL_ARGS:583–585` | source-verified |
| Reachable | Pass | `registry.ts#availableToolsForState`, tool `available` (none gated) | source-verified |
| Executed | Pass | `infrastructure.ts:142–413`, `infrastructure-assets.ts#addInfrastructureAsset/#inspectInfrastructureAsset/#repairInfrastructureAsset` | source-verified |
| Effective | Pass | `infrastructure-assets.ts#infrastructureBlocksField`, `infrastructure-service.ts#infrastructureFieldGate/#applyInfrastructureServiceDerates`, `scheduler/index.ts:972/1250/1812/1890` | source-verified |
| Scheduler/Night | Pass | `infrastructure-assets.ts#advanceInfrastructureNight:3167–3309`, `automation.ts:556`, `scheduler/index.ts:2309` | source-verified |
| Settled/durable | Pass | `state/invariants.ts:233`, `infrastructure.ts:196–219` | source-verified |
| Observable/recoverable | Pass | `infrastructure.ts:424–462`, `infrastructure-service.ts#infrastructureFieldGate`, `observe-views.ts#projectAssetWatch` | source-verified |
| Repeatable | Pass | once-per-year notice stamps, idempotent repair refusal | source-verified |

**Runtime behavior not re-probed.**
