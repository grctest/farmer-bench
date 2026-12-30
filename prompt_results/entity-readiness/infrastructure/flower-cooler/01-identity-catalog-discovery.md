# 01 — Identity, catalog and discovery

**Verdict:** Fully functional (source-verified).

## Evidence matrix

| Gate | Detail | Symbol / file | Class |
|---|---|---|---|
| Asset kind | `flower_cooler` is the 13th entry of `INFRASTRUCTURE_ASSET_KINDS`; `addInfrastructureAsset` rejects unknown kinds, duplicate ids and the asset cap | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` (line 182), `#addInfrastructureAsset` (line 882) | source-verified |
| Distinct id space | structure id `flower_cooler`, linked asset id `flower_cooler_asset`; `buildFlowerCoolerStructure` throws on a duplicate structure **or** asset id | `#buildFlowerCoolerStructure` (line 727), `#flowerCoolerStructureTemplate` (line 683) | source-verified |
| Shape | `StructureState` carries `bunchCapacity`, `holdingTempC`, `holdingRhPct`, `coldStore`, `infrastructureAssetId` (module augmentation) — no cwt/bu fields | `src/farmbench/engine/state/storage-state.ts#StructureState`; `infrastructure-assets.ts:89-100` | source-verified |
| Registration | `build_structure` schema enum includes `flower_cooler`; required `structureKind`; `additionalProperties: false` | `src/farmbench/tools/registry/structures.ts#structuresToolEntries` (order 46.7) | source-verified |
| Availability | domain `operations`, phase `M/A/E`, `placeholder` unset → `isAgentAdmitted` true; no `prerequisite` / `available` predicate | `src/farmbench/tools/registry.ts#isAgentAdmitted`, `#availableToolsForState` | source-verified |
| Hold discovery | `manage_storage` action list contains `hold_flowers`; description names it | `src/farmbench/tools/registry/storage.ts#MANAGE_STORAGE_ACTIONS` (line 2289) | source-verified |
| Inspection/repair | `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `dispose_infrastructure_asset`, `repair_structure`, `sell_structure` all registered and provider-visible | `src/farmbench/tools/registry/infrastructure.ts`, `machinery-repair.ts`, `structures.ts` | source-verified |
| Observation | `Observation.flowerCooler` projected from `flowerCoolerStructures`; alert `flower_cooler:<id>:COOLING_REQUIRED` | `src/farmbench/engine/observe.ts` (line 5554), `observe-alerts.ts#flowerCoolerAlerts` (line 3011) | source-verified |

## Trace

- **Exposed:** one registry entry per tool name (`TOOL_BY_NAME` throws on duplicates); no shadow/placeholder registration; `flower_cooler` is provider-visible through `build_structure`'s closed enum.
- **Reachable:** a correct agent can discover the cooler from the `build_structure` enum, `get_storage_status` (`flowerLots`, `flowerEnablingTools`) and the `flower_cooler` observation slice.
- **Executed:** the three build/inspect/hold handlers route to real engine writers (`buildFlowerCoolerStructure`, `inspectInfrastructureAsset`, `holdFlowers`), not to copies.
- **Effective:** the unit-kind is what makes `flowerCoolerStructures` (which keys off `capacityUnit === 'bunch'` + `bunchCapacity > 0`) find it, and what `failedStorageSpoilageFactor`/`flowerCoolingGate` key off.
- **Observable:** `flowerCooler` slice and the `flower_cooler` alert exist; a full cooler raises `flower_capacity:<id>:COOLER_FULL`.
- **Durable:** the asset passes `assertInfrastructureState` (id, kind, dueDay 1..365, repair cost) and `assertStructures` (bunchCapacity ≥ 0, setpoint ranges).
- **Repeatable:** id is unique so a rebuild is refused (see 12 / 02).

## Gaps

- Only one cooler can exist because `build_structure` hard-codes the id (FC-M3).
- `observation.flowerCooler[].failed` reads structure condition only (FC-L2).
