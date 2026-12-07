# Gate 5 - Persistent

Mite load, taint, grade, winter survival, high-water ids, contract history and buyer standing must
survive documented boundaries.

| Trace item | Evidence |
|---|---|
| Durable fields | `miteLevel`, `honeyGrade`, `storedGrade`, `smokeTaintPct`, `storageDays`, `buyerStanding`, `springSurvivors`, `winterLossAppliedYearIndex`, `queenStatus` on `ApiaryState` (bees.ts:256-315). |
| Id durability | `allocateColonyId` reads live ids AND `apiaryColonyHighWater` so a lost high-numbered colony's id is never reused (apiary-gates.ts:42-59); `disposeColony`/`sellHiveColony` keep the mark (bees.ts:1892-1895, 1947-1950). |
| Taint / storage | storage conditions roll by weather day; taint persists less mitigation (bees-winter-storage.ts:90-142). |
| Year boundary | Winter deficit is assessed at day 365 and nectar-season start (bees-winter-storage.ts:56-70); `winterLossAppliedYearIndex` is a one-charge-per-year marker (bees.ts:281-282). |

## Verdict: Fully functional
Persisted fields and the high-water id mark carry across ticks and years; a lost colony id is never
reused and taint/mite/grade are stored, not recomputed from caller labels.
