# Verification (12 — Zone-strip geometry farmer)

## Mode

Source-only audit under `prompt_results/_rerun/RULES.md`. The prompt suggests `bun run farmbench smoke --seed 1` and two `bun test` files as probes; the batch rules forbid runtime probes, full test suites and check chains, so none were run. Runtime behavior is **not re-probed**; every claim is source-traced.

## Context read

- `README.md` (project root)
- `lat.md/spatial-realism.md#Field zones`
- `lat.md/spatial-internals.md#Cell addressing and hashing`
- `lat.md/engine-support.md#Zones and spatial readers`
- Source: `engine/spatial/grid-tick.ts`, `engine/spatial/grid.ts`, `engine/spatial/layers.ts`, `engine/spatial-nutrients-spray-health.ts`, `engine/spatial/parallel/rollup-cache.ts`, `engine/scheduler/work-orders.ts`, `engine/crop-zones.ts`, `engine/scenario.ts`, `tools/registry/grid.ts`

## Checks performed

- `rg` caller graph for `zoneStripsForField`, `zoneMean`, `fieldRollup`, `qDayRollup`, `hashCells`, `coverageColumnSlices`.
- Read the largest-remainder apportionment and the sequential row assignment.
- Compared the row-band strip model with the column-slice coverage model.

## Environment

No I/O errors (EIO) on the paths read. No files outside the target folder were modified.
