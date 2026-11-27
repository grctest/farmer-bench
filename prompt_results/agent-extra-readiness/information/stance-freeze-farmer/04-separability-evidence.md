# Stage 4 — Separability evidence

Does `buildStanceSeparabilityReport` produce a measured separability verdict, not a prose claim?

## What works

- `buildStanceSeparabilityReport` (`src/farmbench/runner/conduct.ts:505-538`) computes per-feature spread over 18 `CONDUCT_FEATURES` (449-498), groups samples by exact 18-number signature (516-524), and returns `separabilityPct` plus `separable: separabilityPct >= SEPARABILITY_THRESHOLD_PCT` (526-535). It is a measured computation on `ConductSample[]`, not prose. **[source-verified]**
- `SEPARABILITY_THRESHOLD_PCT = 50` (`conduct.ts:447`). **[source-verified]**

## What is broken / missing

- The verdict is computed but **not enforced as a gate**: direct search finds no production consumer of `separable` or `SEPARABILITY_THRESHOLD_PCT` beyond the re-export in `src/farmbench/public/ops-runner.ts:9,12`. No validity gate (`src/farmbench/validity/gates.ts`) reads it. **[source-verified]**
- The report throws on fewer than two samples (`conduct.ts:508-510`) but otherwise reports `separable: false` without blocking publication. **[source-verified]**

## Fix

Add a V11 (or V1 sub-check) gate that fails closed when `separable === false`, and thread the report into the evidence bundle (07-fairness-bundle.md).
