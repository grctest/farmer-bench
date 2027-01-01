# Stage 2 — Median aggregation

## Documented contract

`lat.md/scoring.md#Season orchestration` says `medianNavByModel` keys on provider **and** `modelKey` while reading forced-liquidation NAV, so two providers serving the same model name cannot merge or mix bases.

## What works

- `src/farmbench/season/orchestration.ts#medianNavByModel` filters through `isRankable`, groups by `modelGroupKey` (`JSON.stringify([provider, modelKey])`), reads `manifest.score.terminalBases?.forced.total ?? manifest.score.terminal.total`, and returns `{value, runCount, smallSample}` via `medianTerminalNavCents` / `isSmallRankedSample`.
- `orchestrateSeason` exposes the aggregate as `medianNavCentsByModel: medianNavByModel(manifests)` (line 612).
- Probe (`/tmp/model-key-probe.ts`): two providers with the same `modelKey` and different NAVs produced separate medians in `buildModelCostReports` (`opencode` 9250 over 2 runs, `openrouter` 1200 over 2 runs), confirming they do not merge.
- The forced basis is used even when holding NAV differs (`terminalBases.forced.total` preferred).

## Broken or missing

- No defect found here.
- Note: `medianNavByModel` itself is not exported; only `medianNavCentsByModel` from `orchestrateSeason` and `buildModelCostReports` expose it. That is fine for callers, though it makes direct unit testing harder.

## Fix

- None required. Optional: export `medianNavByModel` for a focused unit test if needed.
