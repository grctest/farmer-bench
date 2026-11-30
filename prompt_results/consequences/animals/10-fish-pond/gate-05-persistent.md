# Gate 5 — Persistent

Pond condition, residue, past stocking year, water stamps, mortality debt and lot grade survive tick, phase and year boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_fish_pond_status` reports `daysGrowing` using calendar math but `growthDays` from persisted Night ticks; no public reset action exists. | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`; `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 637-667 |
| Registration/availability predicate | Carry-over harvest uses the same `harvest_fish_pond` tool and work-order gate; no separate carry-over tool. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Handler | `harvestFishPond` strips per-cycle fields but keeps the pond, `residueLb`, `installedYearIndex` and structure asset; the pond can be re-stocked under the season gate. | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` lines 878-912 |
| Engine mutation | Night return spreads `...pond`, so unlisted fields (`installedYearIndex`, `stockedYearIndex`, `stockedDay`, `residueLb`) survive every tick; no year-change branch clears them. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 551-561 |
| Scheduler/Night caller | `pondActionInSeason` permits carry-over harvest only when `stockedYearIndex < clock.yearIndex` and `clock.day < POND_SEASON_START_DAY (60)`; a fresh cycle outside `[60,330]` is refused. | `src/farmbench/engine/animal-enterprises.ts#pondActionInSeason`, `#stockFishPond` lines 715-721 |
| Persisted state | `growthDays`, `healthPct`, `survivalPct`, `ration`, `waterDeliveredLToday`, `waterShortagePct`, `lastCareYearIndex/Day`, `residueLb`; lot `grade` and `valueCents` on `productId:'fish'`. | `src/farmbench/engine/animal-enterprises.ts#FishPondState`, `#harvestFishPond` lines 864-873 |
| Observation/alert | `POND_SEASON` notice at day 60/330; cross-year notices carry `yearIndex`, so a day-365 pond warning is not silently re-dated. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 488-496; `src/farmbench/engine/observe.ts#NoticeObservation` |
| Recovery action | Paid care after rollover re-stamps `lastCareYearIndex`; past mortality debt and lost fingerlings are not restored. | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Buyer/disposal gate | A harvested grade-C lot stays grade C at sale; no rollover regrades inventory. `sellFish` consumes persisted `lot.grade`. | `src/farmbench/engine/animal-enterprises.ts#sellFish` lines 1038-1046 |
| Ledger/NAV settlement | Ledger is append-only across years; `computeNav` re-prices persisted lots and structures each snapshot, so damage is not erased by a rollover. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

At day 365/730 there is no silent reset of pond condition/resale basis, `installedYearIndex`, `stockedYearIndex`, growth days, residue, water stamps, mortality debt or lot grade. Care freshness is evaluated per year (`lastCareYearIndex === clock.yearIndex`), so a carry-over pond legitimately becomes "care due" after rollover without healing.

- **MISSING — a durable oxygen/disease legacy field to carry across years.**

Verdict: Fully functional
Evidence class: source-verified
