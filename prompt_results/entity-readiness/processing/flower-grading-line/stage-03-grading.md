# Stage 3 - Grading into florist a/b/c/cull

Grades are derived from persisted flower quality, but the line assigns one grade to the whole output lot rather than sorting bunches into separate a/b/c/cull buckets.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Grade source | `flowerHarvestGrade` | `src/farmbench/engine/flower-quality.ts:75-78` | Pass |
| No caller override | `lot.grade ?? storageQuality...grade` | `src/farmbench/engine/postharvest.ts:583-585` | Pass |
| Ordering | `GRADE_DISCOUNTS` a0/b.08/c.22/cull.65 | `src/farmbench/engine/grade-discounts.ts:61-64` | Pass |
| Bucket sorting | none | `postharvest.ts:577-595` | Fail |

## Trace

- `flowerHarvestGrade` maps a stress score to `florist_a` (>=88), `florist_b` (>=72), `florist_c` (>=50) or `cull` (`flower-quality.ts:75-78`).
- `processHarvestLot` copies `lot.grade` or `storageQuality.flowerQuality.grade`, defaulting to `florist_c` (`postharvest.ts:583-585`).
- A single graded lot is minted with that one grade; there is no split into per-grade output lots (`postharvest.ts:577-609`).

## Findings

- **FG-B (High):** grading is a single label per lot, not a sort into `florist_a/b/c/cull` lots, so one mixed batch cannot yield the intended grade distribution.

## Verdict

Partially functional: grade is state-derived and ordered, but not sorted.
