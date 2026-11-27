# Step 1 — Collect violations

Run the architecture gates and record every offending edge.

## Runtime-probed gate outputs

```
$ bun run arch               EXIT=0   Architecture boundaries passed (307 engine file(s)).
$ bun run cycles             EXIT=1   import cycle (71 modules):
$ bun run orphans            EXIT=0   Orphan-module check passed (491 layer files).
$ bun run unused-exports     (not re-run here; it precedes cycles in `check`)
$ bun run floating-promises  EXIT=0   No floating promises found
$ bun run check              EXIT=1   fails at file-size before reaching cycles
```

The 71-module SCC reported by `bun run cycles` (exact list in `/tmp/opencode/ev-cycles.txt`) spans `src/farmbench/engine/**` plus `src/farmbench/engine/finance/transfers-night.ts`, `src/farmbench/engine/spatial/grid-tick.ts`, `src/farmbench/engine/spatial/kernels.ts` and `src/farmbench/engine/state/invariants{,-extra,-livestock}.ts`. Representative members: `agronomy.ts`, `crop-nutrients.ts`, `crop-operations.ts`, `forage.ts`, `crop-quality.ts`, `weather.ts`, `tick.ts`, `systems`-adjacent helpers, `machinery.ts`, `markets.ts`, `finance-system`-adjacent helpers, `yield.ts`.

## Runtime-probed `check` failure (precedes the cycle)

```
src/farmbench/engine/observe-alerts.ts grew to 2375 lines; baseline is 2374
src/farmbench/engine/observe-views.ts grew to 3467 lines; baseline is 3466
error: script "file-size" exited with code 1
```

`git diff` on those two source files is empty, so the baselines at `scripts/file-size-baseline.json:301-302` are stale against committed code. Two concurrent-agent `prompt_results/...` artifacts also exceed the 1500-line cap.

## Source-verified gate scope

`scripts/check-architecture.ts:19-33` defines `LAYER_ORDER` of nine layers and `LAYER_RANKS`; `:50-89` (`ENGINE_FORBIDDEN_SEGMENTS`, `forbiddenSegmentsFor`) enforces only the engine hop, while the table-derived upward rule for other layers is computed but not applied (`:84-89`). `lat.md/architecture.md:7,15` and `lat.md/testing.md:45` document this partial enforcement accurately; `lat.md/design-decisions.md:75-81` does not account for the cycle.

## Proposed changes

F1–F3 in [findings-and-fixes.md](findings-and-fixes.md).
