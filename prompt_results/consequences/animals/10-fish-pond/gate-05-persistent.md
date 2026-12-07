# Gate 5 - Persistent

Pond condition, residue, past stocking year, water stamps, mortality debt and lot grade must survive
documented boundaries.

| Trace item | Evidence |
|---|---|
| Durable pond fields | `installedYearIndex/Day`, `stockedYearIndex/Day`, `growthDays`, `residueLb`, `worstNightDeaths*`, `conditionPct` (animal-enterprises.ts:197-235). |
| Structure | `structures[]` condition persists and is priced into NAV (1007-1031). |
| Residue | Harvest sets `residueLb = surviving * POND_RESIDUE_LB_PER_FISH` and retains it (1453-1459); restock does not clear it (1271-1282). |
| Lot grade | Harvest stamps grade on the lot (1388-1399); a later pond change cannot alter it (comment 1550-1556). |
| Mortality debt | Disposal cost posted at Night (1034-1047); `worstNightDeaths` stamped (989-999). |
| Leak | Harvest clears cycle fields but **not** `stockedYearIndex/stockedDay` (1406-1452), which `pondActionInSeason` later reads as carry-over evidence (453-463). |

## Verdict: Mostly functional
Pond condition, residue, lot grade and mortality history persist. The leaked `stockedYearIndex/Day` is a persistence leak that also weakens the season gate (F6).
