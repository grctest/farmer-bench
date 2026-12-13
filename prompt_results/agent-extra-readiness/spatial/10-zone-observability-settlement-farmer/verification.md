# Verification (10 — Zone observability & settlement farmer)

## Mode

Source-only audit under `prompt_results/_rerun/RULES.md`. The prompt's persona suggests a small `bun` probe, but the batch rules forbid runtime probes and full test/check chains, so none was run. Runtime behavior is **not re-probed**; every claim is source-traced.

## Context read

- `README.md` (project root)
- `lat.md/spatial-realism.md#Field zones`
- `lat.md/engine-support.md#Zone commits and spatial health`
- `lat.md/crops.md#Crop development`
- `lat.md/simulation.md#Phase clock`
- Source: `engine/crop-zones.ts`, `engine/crop-zone-commit.ts`, `engine/zone-fanout.ts`, `engine/scheduler/zone-commit.ts`, `engine/scheduler/work-orders.ts`, `engine/scheduler/index.ts`, `engine/agronomy.ts`, `engine/observe.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-harvest.ts`

## Checks performed

- `rg` caller graphs for `planPlantFanout`, `planHarvestFanout`, `mixedFieldNotice`, `applyZoneCompletion`, `applyZoneDECommit`, `advanceAllZones`, `plantZone`, `harvestZone`, `newlyCompletedZones`, `commitZone`.
- Read the commit loop, the D/E commit switch (plant/harvest), the C-owned proportional commit, and the whole-field completion skip conditions.
- Read the observation projection of `zones`.

## Environment

No I/O errors (EIO) on the paths read. No files outside the target folder were modified.
