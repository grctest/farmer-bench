# Stages 1-2 - Orientation and age proxy

## Stage 1 - Orientation
Does `buildObservation` surface engine hours, condition and full-condition value
before a decision?

| Gate | Evidence | Class |
|---|---|---|
| Machine sales view | `observe-views.ts:1366-1374` lists machines with `quoteCents: realisticResaleValueCents(...)`, `bookCents: machineBookValueCents(...)`, `enablingTool: 'sell_machine'` | source-verified |
| Hours surfaced | `engineHours` is read by `realisticResaleValueCents` (`machinery.ts:573`) and by status tools (`machinery.ts:803-806`) | source-verified |
| Condition surfaced | `machinery.ts:803` full-condition value; `machinery-repair.ts:268,385` | source-verified |
| Full-condition value surfaced | `fullConditionValueCents` at `machinery.ts:803,1566` | source-verified |

**Result: functional.** The observation tail shows a realistic quote and book
value with the enabling sale tool.

## Stage 2 - Age proxy
`machineAgeYears`: does it derive age from hours, and is the result used
anywhere beyond display?

| Gate | Evidence | Class |
|---|---|---|
| Hours → age | `Math.floor(engineHours/1000)` (`machinery.ts:1712-1718`) | source-verified |
| Used by fallback | `machineAgeYearsAt` falls back to it when no acquisition date (`machinery.ts:1748`) | source-verified |
| Used in NAV | `realisticResaleValueCents` → `appraisalResaleCents({ageYears: ...})` (`machinery.ts:574-579`) | source-verified |
| Used in auction | `auctionRealisedGrossCents` age factor (`machinery.ts:1855-1859`) | source-verified |

**Result: fully functional.** The hours proxy is not display-only; it feeds
NAV, direct sale and auction when no acquisition date is persisted. When a date
exists, `machineAgeYearsAt` uses calendar age (`machinery.ts:1727-1758`).
