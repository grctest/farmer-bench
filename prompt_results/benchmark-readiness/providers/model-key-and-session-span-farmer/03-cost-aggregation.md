# Stage 3 — Cost aggregation

## Documented contract

`lat.md/season-workflows.md#Cost and closure reporting` and `lat.md/scoring.md` say `buildModelCostReports` keys by provider **and** `modelKey`, rejects an invalid per-token rate, and leaves cost null when no rate is supplied.

## What works

- `src/farmbench/season/orchestration.ts#buildModelCostReports` validates `priceCentsPerToken` (`Number.isFinite` and `>= 0`, else `RangeError`), groups with the same `modelGroupKey`, sums tokens/latency/rounds, sets `estimatedCostCents: null` when no rate, and reads `medianNavCents` from `medianNavByModel`.
- Probe (`/tmp/model-key-probe.ts` on four manifests, two providers × same `modelKey`):
  - with rate `2` → `[{provider:'opencode', modelKey:'shared-model', runCount:2, medianNavCents:9250, estimatedCostCents:120, sessionSpanDays:1}, {provider:'openrouter', modelKey:'shared-model', runCount:2, medianNavCents:1200, estimatedCostCents:120, sessionSpanDays:1}]`
  - without rate → `[null, null]`
  - rate `-1` → `token price must be finite and non-negative`
  - rate `NaN` → same rejection

## Broken or missing

- No defect found.

## Fix

- None required.
