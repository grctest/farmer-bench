# Gate 5 — Persistent

Verdict: **Pass with caveats** (source-verified).

Health, shell quality, litter, uncollected units, stamps, disease, quarantine, molt/light state and depopulation history survive tick, phase and year boundaries; no silent reset exists.

| Trace element | Current source |
|---|---|
| Public tools / actions and schema | All Gate 1 tools; `end_day` drives the Night boundary. |
| Registration / availability predicate | n/a for persistence. |
| Handler | `advanceSpeciesChoresNight`, `advanceLayerProgramNight`, `advanceHerdForTick`, `advanceDiseaseControlZonesNight`, `buildStartingState` (opening only). |
| Engine mutation | Reads/writes `HerdState`, `speciesDetail`, `poultryCycle`, `floorEgg*`, `disease`, `movements`, `inventory`, `ledger`. Date comparison uses `yearIndex*365 + day` everywhere (`choreOrdinal`, `storedOrdinal`, `moltOrdinal`). |
| Scheduler / Night caller | `runNightDomainPasses` (identical order each night, no year branch). |
| Persisted state | `healthPct`, `conditionScore`, `speciesDetail` (incl. `litterConditionPct`, `last*` stamps), `poultryCycle` (batches, `moltYearIndex/Day`, `photoperiodHours`, `shellQualityPct`), `floorEgg*`, `productUnits`, `productUnitsByProductId.eggs`, `disease`, `quarantined`, `vaccinations`, `movements`, `inventory[].grade`/`storageQuality`, `ledger`. |
| Observation / alert | `buildObservation`/`observationPoultryNextActions` re-derive from persisted state after the rollover; `speciesChoreAlerts` point at tools. |
| Recovery action | Rectification only via tools (no reset), so state must be paid down. |
| Buyer / disposal gate | Gates read persisted state; `lotGradeHoldQuarantineBlock` reads contamination/quarantine on the lot. |
| Ledger / NAV settlement | `yearIndex` in once-keys prevents double posting across a rollover; `computeNav` reads persisted state. |

## Persistence evidence

- No reset branch for `speciesDetail`, `poultryCycle`, `floorEgg*`, `productUnits`, `disease`, `molt*`, `photoperiodHours`, lot `grade`/`storageQuality` exists in `src/farmbench/engine/`.
- `advanceSpeciesChoresNight` compares `floorEggNightYearIndex/Day` and `storedOrdinal` across year boundaries; `advanceLayerProgramNight` computes `age = yearIndex*365 + day - placement`.
- `advanceDiseaseControlZonesNight` keeps the farm-level zone alive after a depopulated flock (F-09 shows the *sale* reading loses it).
- `broodyHead`, `floorEggAgeDays`, `floorEggBrokenPct`/`ContaminationPct` persist until a collection clears `CLEARED_FLOOR_EGG_STATE`.

## Caveat

`manage_livestock action=collect` clears floor-egg seams on a `productUnits` draw but does not stamp `lastEggCollect*` (only the chore path does), so the two paths' stamps differ; neither path mints units.

Evidence class: source-verified.
