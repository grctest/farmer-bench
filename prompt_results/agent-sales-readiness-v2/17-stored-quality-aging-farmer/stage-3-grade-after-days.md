# Stage 3 — Grade after days

Question: is the `grainGradeAfterStorageDays` regrade written onto the sellable lot?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Ladder | `crop-quality.ts#grainGradeAfterStorageDays` (line 2782) | US No.1→2 at 60d, →3 at 120d, →sample at 240d; storage-sensitive lots age ×1.5 (line 2791). | source-verified |
| Caller A | `crop-quality.ts:1487-1504` | Malting/feed lots: grade regraded, only `storageLossPct` updated (no quantity/value change). | source-verified |
| Caller B | `crop-quality.ts:1513-1517` | General path: grade regraded and lot quantity/value shrunk (1574-1588). | source-verified |
| Caller C | `market-system.ts:232-243` | Ages bushel lots without a storability record; writes `grade` and `lastMarketGradeAgeOrdinal`. | source-verified |
| Caller D | `market-system.ts:599-620` | Market shrink pass also calls `grainGradeAfterAging` (a related regrade) and writes the grade back. | source-verified |
| Persistence | Lot object returned into `state.inventory` | Regrade is persisted on the lot, not a notice. | source-verified |

## Trace

The regrade is written onto the lot itself, and the ladder is state-derived (elapsed days ×
storage-sensitive flag), not a caller label. Two separate Night systems can regrade grain, and
the malting/feed branch in `advanceStoredCropQuality` deliberately skips the quantity/value shrink
because bushel shrink is charged by the market Night pass. That branch still records the loss
share and the grade.

## Verdict: Functional

No dead-end here: `grainGradeAfterStorageDays` has four live consumers. The inconsistency is
economic, not structural (see F17-4).
