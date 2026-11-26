# Stage 6 — Wear, service and breakdown

**Verdict: Partially functional.** Structures age on a monthly nightly decrement, weather damage reaches condition/resale, and failed infrastructure emits due/failed alerts. The failed-storage spoilage step is live but global (not bin-scoped), and the hopper bin is not linked to the `grain_bin` infrastructure asset, so a "failed bin at healthy rates" state is permitted.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `register_infrastructure_asset`, `inspect_infrastructure_asset`, `get_infrastructure_status`, `get_structure_status`, `repair_infrastructure_asset` (`tools/registry/infrastructure.ts:72-218`). |
| Reachable | Partial | Tools reachable, but no `grain_bin`/`silo` assets at opening (GB-09). |
| Executed | Pass | `advanceInfrastructureNight` rolls seeded failures at night close when `context.seed` is supplied. |
| Effective | Partial | Condition decays 0.5/30d; damage writes down condition/resale; `.25` spoilage step applies globally (GB-01). |
| Observable + recoverable | Pass | `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_FAILED`, `STRUCTURE_STORM_DAMAGE` notices with enabling tools. |
| Settled + durable | Pass | Resale/condition persisted; NAV write-down single-sourced (`engine/scoring.ts:268-281`). |
| Repeatable + economical | Partial | Failure/repair repeatable; no bin-specific failure economics. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Condition 70 at start; `grain_bin` due 160 / `silo` due 210 | source-verified | `engine/scenario.ts#STRUCTURES` :78-84; `engine/infrastructure-assets.ts#infrastructureDueDay` :119-122 | Definitions confirmed; assets not seeded at opening |
| Condition decays with use/weather | source-verified | `engine/finance/household-night.ts#structuresWearNight` :13-29 (`-0.5` every 30 days); `engine/infrastructure-assets.ts#applyStructureWeatherDamage` :343-429 | Confirmed |
| Missed/failed inspection flips structure to failed | source-verified | `engine/infrastructure-assets.ts#inspectInfrastructureAsset` :175-233; `#advanceInfrastructureNight` :641-679 | Confirmed for registered assets and only when a seed is threaded |
| `.25` per failed bin/silo spoilage step | source-verified | `engine/infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP` :303, `#failedStorageSpoilageFactor` :306-311; `engine/market-system.ts:306-308` | Confirmed but global |
| Failed bin raises spoilage on every lot inside it | source-verified | `market-system.ts:293-372` (factor applied to all stored lots) | **Not scoped** (GB-01) |
| Due days observable alerts | source-verified | `engine/infrastructure-assets.ts:707-723`; `tools/registry/infrastructure.ts:204-218` | Confirmed once assets exist |
| Failed bin cannot keep storing at healthy rates | source-verified | `tools/registry/storage.ts#store_grain` :1053-1324; `engine/state/invariants.ts#assertStorageAssignments` :371-440 | **Not enforced** (GB-01) |

## Full trace

- **Public tool/action + exact schema.** `register_infrastructure_asset` (`kind`, `assetId`, `conditionPct`, `dueDay`, `repairCostCents`, `fieldId`); `inspect_infrastructure_asset` (`assetId`; requires run seed in context); `get_infrastructure_status` (phase `*`); `get_structure_status` (phase `*`); `repair_infrastructure_asset` (`assetId`). Schemas from `tools/input-schema-fallbacks.json`.
- **Registration/availability predicate.** `TOOL_REGISTRY` (`tools/registry.ts:380`); `infrastructureToolEntries` spread once at `:160`; `availableToolsForState` (`:498`); phase `M/A/E` for mutations, `*` for reads.
- **Handler.** `tools/registry/infrastructure.ts:82-114` (register), `:126-155` (inspect), `:166-201` (repair), `:212-217` (read), `:228-247` (structure status).
- **Engine mutation.** `addInfrastructureAsset` (`engine/infrastructure-assets.ts:133-172`); `inspectInfrastructureAsset` (`:175-233`, seeded `uniform` draw vs `risk`); `repairInfrastructureAsset` (`:236-286`, condition→100 and ledger post); `applyStructureWeatherDamage` (`:343-429`, condition/resale write-down + `stormDamagePct`); `structuresWearNight` (`engine/finance/household-night.ts:13-29`).
- **Scheduler/Night caller.** `advanceInfrastructureNight` is called by `runNightAutomations` (`engine/automation.ts:318-329`), which the scheduler calls only at `completedClock.phase === 'night'` (`engine/scheduler/index.ts:1329-1336`). `applyFloodAssetExposure`/`applyStructureWeatherDamage` are invoked from `engine/events.ts:610`, `:631`.
- **Persisted state + invariants.** `extendedSystems.infrastructure.assets` (`infrastructure-assets.ts:74-80`); `StructureState.condition`, `stormDamagePct`, `fullResaleValueCents` (`storage-state.ts:9-24`, `storage-logistics.ts:21-27`). `assertInfrastructureState` (`infrastructure-assets.ts:540-638`) validates IDs, kinds, due days, repair costs, inspection/failure stamps; called from `engine/state/invariants.ts:146`.
- **Observation/alert.** `INFRASTRUCTURE_INSPECTION_DUE`/`INFRASTRUCTURE_FAILED` (`infrastructure-assets.ts:707-723`), `STRUCTURE_STORM_DAMAGE` (`:411-424`), `FLOOD_ASSET_DAMAGE` (`:520-533`); `get_structure_status` reports `stormDamagePct`, `floodProtected`, `cause`, `enablingTool: 'repair_structure'`.
- **Ledger/NAV settlement.** `repairInfrastructureAsset` posts `repairs`/`cash` (`:254-273`); NAV structure basis/write-down (`engine/scoring.ts:259-281`); failed storage does not post its own cash entry — it changes Night shrink value (`market-system.ts:351-354`), which posts `storage`/`inventory`.

## Findings

- **GB-01 (High)** — failed-asset spoilage factor is global; no per-bin scope and no link between `grain_bin_hopper` and `grain_bin` infrastructure kind.
- **GB-09 (Medium)** — assets absent at opening; failure clock only runs when a seed is threaded.
- **GB-10 (Medium)** — repair does not clear the linked infrastructure failure (see stage 7).
