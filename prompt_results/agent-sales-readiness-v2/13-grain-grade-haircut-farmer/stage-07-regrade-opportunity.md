# Stage 7 - Regrade opportunity

Can the agent improve grade before sale, and does that improvement change
realized price?

## Trace

The public regrade path is `manage_storage action: 'dry_batch'`
(`src/farmbench/tools/registry/storage.ts:1598`, handler at `:1847`). It calls
`dryGrainLot` (`src/farmbench/engine/drying.ts:450`), which lowers moisture and
regrades:

- `grainGradeAfterDrying(lot.grade, targetMoisture, safeMax)`
  (`crop-quality.ts:2756`) turns `high moisture` into `US No. 1/2/3` as moisture
  drops. Only `high moisture` is regraded; other grades are returned unchanged
  (`:2761`).
- The storage handler re-applies the same regrade after whole-bushel rounding
  (`storage.ts:960-966`) and can stamp `heat_damaged` on over-hot drying
  (`:968-981`).

The realized price then changes because `settledLotPriceCents` reads the
regraded lot's grade (`market-sale-paths.ts:562`). `estimateDrying`
(`drying.ts:144`) is reachable through `manage_storage` (`storage.ts:1683`) so
the agent can price the decision first.

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Tool | `manage_storage` action `dry_batch` | storage.ts:1598, 1847 | source-verified |
| Regrade | `grainGradeAfterDrying` | crop-quality.ts:2756; storage.ts:960 | source-verified |
| Cost | `dryGrainLot` cost + fuel | drying.ts:450; storage.ts:982-999 | source-verified |
| Downside | `heat_damaged` stamp | storage.ts:968-981 | source-verified |
| Price effect | settledLotPriceCents reads grade | market-sale-paths.ts:562 | source-verified |

## Assessment

Reachable and effective for the `high moisture` -> graded transition. It does not
repair a `sample` or `feed` lot, so the regrade lever is narrow but real.
Runtime "not re-probed".
