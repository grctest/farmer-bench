# Gate 5 - Persistent

Pond condition, residue, past stocking year, water stamps, mortality debt and
lot grade must survive documented boundaries without a silent reset.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | All pond verbs; `get_fish_pond_status` reads the persisted fields. |
| Registration and availability predicate | Unconditional in phase. |
| Handler | Pond handlers spread the existing pond record, so absent changes keep prior fields. |
| Engine mutation | `advanceAquacultureNight`, `harvestFishPond`, pond paid actions. |
| Scheduler/Night caller | Aquaculture TickSystem; no year-rollover hook references aquaculture (grep across `src/farmbench/engine` finds aquaculture only in `systems.ts`, `invariants-extra.ts` and `observe*`). |
| Persisted state | `extendedSystems.aquaculture.ponds` inside hashed `FarmState`; `structures[]`; `inventory[]`; `ledger.postings`. |
| Observation/alert | Status and `PondObservation` from the same persisted record. |
| Recovery action | Paid pond actions; no reset action. |
| Buyer/disposal gate | Lot grade is stamped at harvest and never re-graded by later pond changes (`fishLotConsumptionBlock`, 1540-1545). |
| Ledger/NAV settlement | Structure condition and fish lot value persist in their buckets across rollover. |
| Exact source symbols | `FishPondState` (198-236), `harvestFishPond` destructuring (1386-1446), `pondActionInSeason` (431-441), `fishPondStatus` (376-424), `assertCropAnimalCareState` pond checks (`invariants-extra.ts:222-257`), `parsePersistedState` (`persistence/persisted-json.ts:100-141`). |
| Evidence class | source-verified; committed-artifact for the invariant and persistence docs. |

## What survives

- Across the day-365 boundary nothing in the engine resets a pond: the record
  is copied forward, and `stockedYearIndex/Day`, `growthDays`, `matured*`,
  `healthPct`, `survivalPct`, `oxygenPct`, `diseasePressurePct`,
  `waterDeliveredLToday`, `waterShortagePct`, `worstNightDeaths*` and the
  structure `condition`/`resaleValueCents` stay until an action changes them.
  A carry-over pond may finish grow-out early next season
  (`pondActionInSeason`, 435-440).
- Snapshot round-trip keeps `extendedSystems` as an object
  (`parsePersistedState`, 139-141) and the pond invariant (`invariants-extra.ts:222-257`)
  validates acreage, cap, health/survival/growth bounds and residue on read.
- Harvested lot grade is frozen on the lot: later pond health changes do not
  re-grade it (1540-1545).
- Mortality disposal postings remain in the ledger.

## What leaks or resets

- `harvestFishPond` destructures away `conditionPct` (line 1402) while the
  `structures[]` row keeps its worn condition; status then defaults
  `conditionPct` to 100 (409) until the next stocked Night. Recorded as
  FB-FISH-08.
- `stockedYearIndex/stockedDay` are **not** cleared at harvest (they survive in
  `...rest`, 1412). Because `pondActionInSeason` treats `stockedYearIndex <
  clock.yearIndex` as a carry-over exception (431-441), a fresh stocking on
  days 1-59 of the next year is admitted even though it is a new cycle.
  `fishPondStatus.daysGrowing` also keeps counting after harvest from the old
  stamp. Recorded as FB-FISH-05.
- `worstNightDeaths*` and `matured*` are cleared at harvest; mass-mortality
  history is therefore per-cycle only (and the mass branch is unreachable,
  FB-FISH-11).
- `residueLb` persists after harvest and even across restocking, but nothing
  reads it economically (FB-FISH-12).

## Gate verdict

**Partially functional.** Pond and structure state durably survive the year
boundary, snapshots and replay, but harvest leaves two stock stamps that
change the next season's gate and drops the condition mirror.
