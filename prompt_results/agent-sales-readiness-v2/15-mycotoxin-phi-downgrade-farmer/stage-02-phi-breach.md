# Stage 2 - PHI breach

Trace `phiViolated`; does harvesting inside the interval actually flag the lot
and block or penalize its sale?

## Trace

At harvest completion (`src/farmbench/engine/crop-completion-harvest.ts:642-666`):

- It scans completed `spray` work orders on the same field
  (`:647-656`), reads the product's label (`:657`), and computes
  `daysSince = harvestOrdinal - appliedOrdinal` (`:659-661`).
- If `0 <= daysSince < label.phiDays`, `phiViolated = true` (`:662-664`).
- The lot grade is forced to `sample` (`:1337`).
- `phiViolated: true` is recorded on `harvestReport` (`:1386`) and read back by
  `readGrainLotQuality` (`harvest.ts:1010`) and observation
  (`observe-views.ts:847`).

Penalty: `sample` grade -> 15% off the quote at settlement
(`grade-discounts.ts:21`, `market-sale-paths.ts:562`). There is **no** hard block,
no persisted violation record, and no residue test on the grain (residue-tested
products are livestock/finished goods, `food-safety.ts:47-51`). The flag exists
only inside `harvestReport`; settlement reads the grade, not the flag.

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Detection | spray history + label PHI | crop-completion-harvest.ts:642-666 | source-verified |
| Grade effect | forced `sample` | crop-completion-harvest.ts:1337 | source-verified |
| Persisted | `harvestReport.phiViolated` | crop-completion-harvest.ts:1386 | source-verified |
| Read-back | `readGrainLotQuality` | harvest.ts:1010 | source-verified |
| Cash penalty | sample 15% haircut | grade-discounts.ts:21; market-sale-paths.ts:562 | source-verified |
| Block/violation record | none | - | source-verified |

## Assessment

It penalizes but does not block, and it persists no violation beyond the grade
(F15-1). A zoned harvest does not even set the flag (F15-2).
