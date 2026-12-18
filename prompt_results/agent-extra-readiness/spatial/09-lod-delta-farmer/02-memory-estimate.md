# Stage 2 — Memory estimate

**Question:** driving `estimateGridMB` past `DEFAULT_MAX_GRID_MB`, is the projection correct and
bounded?

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB` (`:44-50`) validates
  non-negative safe integers for `cells` and `layers` (throws `RangeError` otherwise) and returns
  `cells × layers × LAYER_BYTES / 1,048,576` with `LAYER_BYTES = 4` (`:37`), exactly the formula in
  `lat.md/spatial-internals.md#Level of detail` and `lat.md/design-decisions.md#Resource discipline`.
- `DEFAULT_MAX_GRID_MB = 256` (`lod.ts:40`) is the cap used by the allocation path
  (`src/farmbench/engine/spatial/grid-tick.ts:741`, `:1592`) and by the ladder walk
  (`lod.ts:96-98` validates the cap is positive and finite).
- The estimate uses exact allocation geometry when dimensions are supplied: `lod.ts#cellsAt`
  (`:52-57`) delegates to `gridGeometryFor`, and `ensureFieldGrid` passes `widthM`/`heightM`
  (`grid-tick.ts:745-754`), so the estimate cannot round differently from `allocFieldGrid`.
- Live caller chain: `lod.ts#estimateGridMB` ← `decideLOD` (`:110`, warning text `:120,122`) ←
  `lodEstimateParityNote` (`:153-154`) ← `src/farmbench/engine/spatial/layers.ts:404`; and
  `grid-tick.ts#gridMemoryMBForEstimate` (`:1936`) ← `tools/registry/grid.ts:110` (agent-visible
  `lod.estMB`). `decideLOD` is wired into scenario allocation, not just benches/tests
  (`grid-tick.ts:755-758`; see Stage 3).

## What is broken or missing for the AI agent

- **The cap is not agent-drivable (H1).** `maxGridMB` exists only as an optional argument to
  `ensureFieldGrid` (`:736`) and `applyGridTickToState` (`:1575`); the only production caller
  (`src/farmbench/engine/agronomy.ts:2261-2265`) passes only `world`. It is absent from
  `src/farmbench/engine/run-config.ts`, from the CLI (`src/farmbench/cli/args.ts:149` only wires
  `--strict-lod`, i.e. the enforcement boolean), and from any tool schema. The agent cannot
  "size a grid past `DEFAULT_MAX_GRID_MB`" through the public surface.
- **The estimate is a lower bound, not a strict cap (L4).** `GRID_ESTIMATE_LAYERS`
  (`grid-tick.ts:125-126`) is `LAYER_NAMES.length + QUALITY_CHANNELS.length + 3 + 2 = 18 + 6 + 3 + 2 = 29`,
  while actual grid storage (`layers.ts#gridMemoryBytes:419-430`, count at `:406`) uses 27 arrays;
  `lat.md/spatial-internals.md:41` documents 27 (18+6+3) and omits the two entry-local thermal
  arrays. Dirty-bit and rollup-cache overhead are not counted. At tight caps the decision can
  under-reserve; at the 256 MB default this is harmless, but the doc/code mismatch is real.

## Fix

- Expose `spatial.maxGridMB` through run-config and a CLI flag (and, if the persona needs it, a
  read-only tool that reports the active cap), plus a >571-acre scenario fixture so the estimate
  crosses 256 MB and the ladder is exercised (~2.31 M cells × 29 × 4 / 1,048,576 MB).
- Either include dirty bits/cache overhead in `GRID_ESTIMATE_LAYERS` or document it explicitly as
  a lower bound and reconcile `spatial-internals.md:41` with the `:125-126` code.

*Evidence: source-verified; no dispatcher probe was run.*
