# Verification

## Environment and method

- Workspace: `/workspace/farmer-bench` only.
- Mode: unattended, source-only audit. No app run, dispatcher probe, model
  provider, test suite or `lat check` chain (per `_rerun/RULES.md`).
- Evidence class: source-verified by reading the cited files; runtime "not
  re-probed".
- Mount health: no EIO errors on this prompt's paths.

## Sources read

- Design docs: all non-test `lat.md/*.md` plus `README.md`; most relevant here:
  [[lat.md/tool-plumbing.md]], [[lat.md/spatial-internals.md]],
  [[lat.md/tool-catalog.md]], [[lat.md/scoring.md]] (the prompt's
  `lat.md/v6-remediation.md` does not exist in this checkout),
  [[lat.md/error-model.md]].
- Source: `src/farmbench/tools/registry/grid.ts`,
  `src/farmbench/tools/registry/observability.ts`,
  `src/farmbench/tools/registry/observe.ts`,
  `src/farmbench/engine/spatial/grid-tick.ts`,
  `src/farmbench/engine/spatial/kernels.ts`,
  `src/farmbench/engine/spatial/reserved-kernels.ts`,
  `src/farmbench/engine/spatial/layers.ts`,
  `src/farmbench/engine/scheduler/zone-commit.ts`,
  `src/farmbench/engine/enabling-tool-integrity.ts`,
  `src/farmbench/validity/authority-map.ts`,
  `src/farmbench/tools/registry.ts`,
  `src/farmbench/runner/dispatcher.ts`.

## What was verified

- `get_grid_status` is read-only and no summary field is consumed by a
  settlement handler.
- Zone commits and harvest prices read persisted field/`gridQuality` state.
- `sprayDepositCell` is called in the live grid tick but the deposit layer is
  never seeded, so no tissue damage is produced; the doc and authority-map line
  are stale.
- Unknown tool names resolve to `UNKNOWN_TOOL` after installation; the action
  suffix and pre-install empty reference are unchecked.

## What was not verified

- No run was executed, so no observed state change, rejection code or score
  effect is claimed from runtime; the stage documents derive them from source.
- The zero-deposit fixed point was reasoned from the grep of writers, not
  measured in a live tick.

## Prior run

The older contents of this target were replaced by this fresh audit. No prior
claim was carried over without re-checking it against current source.
