# Gate 5 - Persistent

Pond condition, residue, past stocking year, water stamps, mortality debt and lot
grade must survive documented boundaries.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Night pass; `harvest_fish_pond`; `sell_fish` |
| Registration/availability predicate | Pond exists |
| Handler | `advanceAquacultureNight`, `harvestFishPond` |
| Engine mutation | `installedYearIndex/Day` immutable; `conditionPct` persists; `residueLb` stamped at harvest; lot `grade` frozen at harvest |
| Scheduler/Night caller | `createAquacultureSystem` |
| Persisted state | `FishPondState` fields, structure condition, lot grade/value |
| Observation/alert | Status readout and pond notices |
| Recovery action | Repair condition; no action for residue |
| Buyer/disposal gate | Harvested lot keeps its grade (`fishLotConsumptionBlock`) |
| Ledger/NAV settlement | Structure write-down persists in NAV |
| Exact source symbol | `animal-enterprises.ts#harvestFishPond` (:1386-1444) |
| Evidence class | source-verified |

## Assessment

**Partial.** Pond install stamps, condition, residue and lot grade persist across years, and a carry-over pond may finish early next season. But harvest does **not** clear `stockedYearIndex`/`stockedDay`, so `pondActionInSeason` treats a freshly restocked pond before the season as an earlier-year carry-over (F6). `conditionPct` is a mirror of the structure and is persisted but never read by production (FISH-N1).
