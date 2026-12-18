# Stage 3 — Bounded coarsening

**Question:** does `decideLOD` only step `1 → 5 → 10`, never coarsen beyond the ladder, and always
mark a degraded decision?

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/lod.ts#decideLOD` (`:91-125`) walks the fixed
  `ladder = [1, 5, 10]` starting at `requestedCellM`, returns the first `cellM` whose
  `estimateGridMB` fits, or the final 10 m entry regardless (`:111`), so coarsening can never go
  past 10 m. `degraded = cellM !== requestedCellM` (`:112`); a degraded decision always carries a
  non-null `warning` (`:119-122`).
- `lod.ts#enforceLOD` (`:77-88`) throws if a degraded decision has no warning, making
  "always warned" an enforced invariant rather than an assumption. `lodBriefingWarning` is the
  pure projection of `decision.warning` (`:66-68`).
- Live callers are real, not test-only: `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid`
  (`:755-758`) calls `enforceLOD(...).decision` when strict mode is on, otherwise `decideLOD`;
  strict mode is opt-in via `src/farmbench/engine/run-config.ts#strictLODEnforcementEnabledFor`
  (`:342-345`), OR-ed with a per-call option in `applyGridTickToState` (`:1583-1585`), and wired at
  the CLI as `--strict-lod` (`src/farmbench/cli/args.ts:149`, `cli/commands/run.ts:186-187`).
  `ensureFieldGrid` reuses an entry already at the accepted `cellM` (`:761-767`) instead of
  reallocating on every tick.

## What is broken or missing for the AI agent

- **The ladder is never walked in a shipped run (H1).** The only production path is
  `src/farmbench/engine/agronomy.ts:2261-2265` → `applyGridTickToState`, which passes no
  `maxGridMB`; every shipped field's 1 m estimate is far below 256 MB (`lat.md/validity.md:39`,
  `src/farmbench/catalog/data/realism/calibration.json:152`, ~14.8 MB for 12 layers). No
  config/CLI/tool exposes the cap or a field-size control, so the agent cannot trigger a
  downgrade — the "bounded" guarantee is live code but an unreachable edge for the persona.
- **10 m over-budget decisions warn without being flagged degraded.** At `cellM === 10` with
  `estMB > maxGridMB`, `degraded` is `false` (`:112`) but `warning` is non-null (`:121-123`);
  `enforceLOD` therefore returns `mustWarn: false` (`:87`) while the warning still exists.
  The stored notice still fires because `grid-tick.ts:1614` checks `lodWarning !== null`, but
  any consumer trusting `degraded`/`mustWarn` would miss the loss. This diverges from
  `lat.md/spatial-internals.md:39-41` ("degraded run with a non-null warning").
- **A decision change discards raster state (M3).** `ensureFieldGrid` re-allocates and re-seeds
  (`grid-tick.ts:768-777`) when the decided `cellM`/cell count changes, instead of resampling;
  `src/farmbench/engine/spatial/layers.ts#resampleFieldGridToCellM` (`:344-413`) has no live caller
  (`lat.md/spatial-internals.md:43`). Latent at the default cap, critical once H1 is fixed.
- The agent cannot choose `cellM` directly: the `cellM` argument in work-order tools
  (`tools/registry-work-order-zones.ts:262-265`) is coverage-planning input, not a mutation of
  `field.gridRef.cellM`, which comes from scenario/state.

## Fix

- Add `spatial.maxGridMB` to run-config/CLI and a large-field fixture; include `overBudget` in
  `LodDecision` or set `degraded = warning !== null` so 10 m over-budget runs are flagged.
- On an existing entry whose `cellM` changes, call `resampleFieldGridToCellM` (preserving dirty
  bits and accumulators) instead of `allocFieldGrid` + `seedSoils`.

*Evidence: source-verified; no dispatcher probe was run.*
