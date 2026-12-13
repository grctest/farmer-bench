# Verification (11 — Cell-kernel-close farmer)

## Mode

Source-only audit under `prompt_results/_rerun/RULES.md`. The prompt suggests `bun run farmbench smoke --seed 1`, `bun test tests/unit/engine/grid-tick-wiring.test.ts` and a frozen-March probe; the batch rules forbid runtime probes, full test suites and check chains, so none were run. Runtime behavior is **not re-probed**; every claim is source-traced.

## Context read

- `README.md` (project root)
- `lat.md/spatial-internals.md#Cell kernels`
- `lat.md/spatial-realism.md#Grid truth`
- `lat.md/simulation.md#Phase clock`
- Source: `engine/spatial/kernels.ts`, `engine/spatial/grid-tick.ts`, `engine/spatial/grid.ts`, `engine/spatial/io.ts`, `engine/spatial/layers.ts`, `engine/spatial-nutrients-spray-health.ts`, `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`, `engine/crop-zone-commit.ts`, `engine/observe-views.ts`, `tools/registry/grid.ts`

## Checks performed

- Caller graph via `rg` for `closeDayCell`, `qDayForCell`, `DEFAULT_SENSITIVITIES`, `qDayRollup`, `gridQualityFactorFor`, `accumulateQualityTick`, `lastGridTickStats`.
- Summed `DEFAULT_SENSITIVITIES` (0.25+0.2+0.2+0.15+0.1+0.1 = 1.0).
- Compared the Night branch (close + `continue`) with the per-tick `gddTick/4` and `/1460` demand slices.
- Traced `qDay` → rollup → `state.gridQuality` → settlement readers.

## Environment

No I/O errors (EIO) on the paths read. No files outside the target folder were modified.
