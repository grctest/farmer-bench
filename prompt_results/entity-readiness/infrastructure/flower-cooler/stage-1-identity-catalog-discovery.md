# Stage 1 — Identity, catalog and discovery

**Stage verdict:** Partial (engine-ready, unreachable)
**Findings:** F-C1
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Kind + spec | `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS / #FLOWER_COOLER_BUILD_SPEC` | source-verified |
| Due day/cost | `infrastructure-service.ts 27-28, 65-66, 84` | source-verified |
| Bunch capacity field | `state/storage-state.ts#bunchCapacity / scenario.ts#flowerCoolerStructureTemplate` | source-verified |
| No tool caller | `tools/registry/structures.ts 305-323 (enum excludes cooler)` | source-verified |

## Complete trace

- **Exposed:** kind, spec, build function and gates exist in engine; no build tool
- **Reachable:** template explicitly does not change the opening farm
- **Executed:** `buildFlowerCoolerStructure` has no caller
- **Effective:** no live cooler can be created through tools
- **Observable:** holding tools know the cooler shape but none exists
- **Settled:** construction posting exists in the unreachable builder
- **Repeatable:** n/a

## Fix / next step

Add `flower_cooler` to `build_structure` (`tools/registry/structures.ts`) and call `buildFlowerCoolerStructure`; the prompt’s "no kind exists" premise is stale.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — F-C1 no build tool reaches buildFlowerCoolerStructure**. Current authority/authorities: `INFRASTRUCTURE_ASSET_KINDS.flower_cooler`, `FLOWER_COOLER_CAPITAL_CENTS`, `buildFlowerCoolerStructure (no tool caller)`. No dispatcher probe, live provider, `bun test` or full suite was run.
