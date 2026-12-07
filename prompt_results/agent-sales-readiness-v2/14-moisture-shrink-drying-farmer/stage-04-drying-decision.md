# Stage 4 - Drying decision

Call `estimateDrying` and `grainGradeAfterDrying`; do they change the lot's
state, grade and eventual price?

## Trace

- `estimateDrying` (`src/farmbench/engine/drying.ts:144`) returns shrink bushels,
  cost, hours and fuel. It is reachable from `manage_storage`
  (`tools/registry/storage.ts:1683`) and used inside `dryGrainLot`
  (`drying.ts:472`).
- `dryGrainLot` (`drying.ts:450`) applies the estimate: reduces quantity,
  sets `moisturePct` to target, re-prices value at the same unit price, regrades
  via `grainGradeAfterDrying` (`:491`) and records `dryingFeePaidCents`.
- `grainGradeAfterDrying` (`crop-quality.ts:2756`) maps `high moisture` to
  `US No. 1/2/3`. It returns any other grade unchanged (`:2761`).
- The `manage_storage` handler re-applies the regrade after rounding
  (`storage.ts:960-966`), charges the drying cost to cash
  (`storage.ts:1012-1043`), and can stamp `heat_damaged` (`:968-981`).
- The regraded lot is later priced by `settledLotPriceCents` because it reads
  `lot.grade` (`market-sale-paths.ts:562`).

Note: the prompt cites `drying.ts#grainGradeAfterDrying`; it actually lives in
`crop-quality.ts:2756` and is imported by `drying.ts:11` (F14-4).

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Tool | `manage_storage` `dry_batch` | storage.ts:1598, 1847 | source-verified |
| Estimate | `estimateDrying` | drying.ts:144; storage.ts:1683 | source-verified |
| Regrade | `grainGradeAfterDrying` | crop-quality.ts:2756; drying.ts:491; storage.ts:960 | source-verified |
| Cost posted | storage debit / cash credit | storage.ts:1012-1043 | source-verified |
| Downside | `heat_damaged` | storage.ts:968-981 | source-verified |

## Assessment

Reachable and effective for wet grain. Only `high moisture` is repaired.
Runtime "not re-probed".
