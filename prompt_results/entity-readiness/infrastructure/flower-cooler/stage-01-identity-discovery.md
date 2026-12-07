# Stage 1 - Identity, catalog and discovery

**Verdict: Fully functional** (with a Low schema-advertising finding, F-C8).

The prompt's premise ("no `flower_cooler` asset kind exists") is **stale**: the kind
exists today. It is distinct from grain bins/root cellars because the cooler is
recognised by `capacityUnit === FLOWER_SALE_UNIT ('bunch')` plus a positive
`bunchCapacity`, never by bushel/cwt units.

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Asset kind registered | `INFRASTRUCTURE_ASSET_KINDS` includes `'flower_cooler'` - `src/farmbench/engine/infrastructure-assets.ts:161-175` (source-verified) |
| Build spec / named constant | `FLOWER_COOLER_BUILD_SPEC` (capacity 2,400 bunches, cost 400,000c, 24 owner hours, 3.5 C / 92.5% RH) - `infrastructure-assets.ts:346-356` (source-verified) |
| Structure state bunch fields | `bunchCapacity`, `holdingTempC`, `holdingRhPct`, `infrastructureAssetId` - `src/farmbench/engine/state/storage-state.ts:33-36` (source-verified) |
| Distinct discovery predicate | `flowerCoolerStructures` filters `capacityUnit === FLOWER_SALE_UNIT && bunchCapacity > 0` - `infrastructure-assets.ts:364-373` (source-verified) |
| Build tool exposed | `build_structure` `structureKind` enum includes `flower_cooler` - `src/farmbench/tools/registry/structures.ts:313-326` (source-verified) |
| Opening scenario | No cooler in `STRUCTURES`; a template exists - `src/farmbench/engine/scenario.ts:119-186` (source-verified) |

## Trace

- **Public tool/schema:** `build_structure` with `structureKind: 'flower_cooler'`
  (`structures.ts:307-326`).
- **Registration/availability:** one registry entry (`structuresToolEntries`,
  order 46.7) in the `operations` domain, phase `M/A/E`.
- **Handler:** `structures.ts:330-377`.
- **Engine mutation:** `buildFlowerCoolerStructure` (`infrastructure-assets.ts:556-620`).
- **Persisted state:** one `StructureState` (`id: 'flower_cooler'`) and one
  `InfrastructureAssetState` (`id: 'flower_cooler_asset'`).
- **Observation:** `flowerCoolerAlerts` (`observe-alerts.ts:2284-2323`).
- **Gap:** `hold_flowers` is dispatched inside `manage_storage`, but that tool entry
  declares **no `inputSchema`** and its description never mentions flowers
  (`storage.ts:1810-1863`). See F-C8.
