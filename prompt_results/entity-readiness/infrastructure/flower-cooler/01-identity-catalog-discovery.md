# Stage 1: Identity, catalog and discovery

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | one kind in `INFRASTRUCTURE_ASSET_KINDS`; one build tool branch; no shadow registration |
| Reachable | PASS | `build_structure` is `operations`, phase `M/A/E`, provider-visible, closed schema includes `flower_cooler` |
| Executed | PASS | handler routes to `buildFlowerCoolerStructure`; `addInfrastructureAsset` validates the kind |
| Effective | PASS | distinct `bunch` capacity unit and id (`flower_cooler` structure / `flower_cooler_asset` asset) |
| Observable and recoverable | PASS | `get_infrastructure_status` and `get_storage_status` are phase `*`/`M/A/E` |
| Settled and durable | PASS | invariant hub validates asset kind uniqueness and structure references |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run; duplicate build is refused at source |

## Trace

- **Kind:** `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` (line ~162–176) includes `'flower_cooler'` as a bounded literal; `#addInfrastructureAsset` (line ~730) rejects any kind outside that list, duplicate ids, and over-capacity inventories.
- **Id space:** `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure` creates structure id `flower_cooler` and asset id `flower_cooler_asset` (spec `#FLOWER_COOLER_BUILD_SPEC` at line ~370); grain bins use `grain_bin_hopper`/`grain_bin` with `capacityUnit: 'bu'` (`#buildGrainBinStructure`), silos are a separate asset kind; root-cellar/produce storage uses `handling_class: 'produce'`. The cooler is not confused with them.
- **Bunch capacity:** `src/farmbench/engine/state/storage-state.ts#StructureState` carries `bunchCapacity`, `holdingTempC`, `holdingRhPct` (lines ~34–36); build sets `capacity: 2_400`, `capacityUnit: FLOWER_SALE_UNIT` (`bunch`), `bunchCapacity: 2_400` — not cwt or bu.
- **Template:** `src/farmbench/engine/scenario.ts#flowerCoolerStructureTemplate` publishes the same shape but has **no live caller** (FC3-TEMPLATE-DEAD); current build duplicates the literal instead of using the template.
- **Registration and availability:** `src/farmbench/tools/registry/structures.ts#structuresToolEntries` registers `build_structure` at order 46.7 with a closed `inputSchema` whose `structureKind` enum includes `flower_cooler`; `src/farmbench/tools/registry.ts#availableToolsForState` admits it in `M/A/E` with no enterprise prerequisite. `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` exposes `get_infrastructure_status` (phase `*`) and `repair_infrastructure_asset`; `src/farmbench/tools/registry/storage.ts#storageToolEntries` exposes `manage_storage`/`get_storage_status`.
- **Discovery:** `src/farmbench/tools/registry.ts#TOOL_BY_NAME` throws on duplicate names at load; `providerVisibleTools` filters placeholders; no shadow/placeholder registration exists for the cooler build path.
- **Invariant:** `src/farmbench/engine/state/invariants.ts#assertInfrastructureState` (called by the hub at line ~233) validates kind membership and unique ids.

## Entity-specific checks

- `flower_cooler` present in the tracked kind list: **yes** (source-verified).
- Distinct id space from grain bins, silos, root cellars: **yes** (source-verified).
- Bunch-denominated `StructureState`: **yes** (source-verified).
- Template has a live caller: **no** (FC3-TEMPLATE-DEAD, Low).

## Findings

- FC3-TEMPLATE-DEAD (Low). See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
