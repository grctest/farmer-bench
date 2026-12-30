# Stage 4 — Growth window (120-day Night growth)

**Header:** seed not executed (intended `--seed 1`); ruleset `realism_v1`; opening scenario default `buildStartingState`; horizon 365 days / 1,460 ticks. **No runtime probe.**

## Canonical caller (not just a registry entry)

- `systems.ts#createStandardSystems` **always** pushes `createAquacultureSystem()` (after livestock/apiary, before machinery); `standardSystemNames` includes `'aquaculture'`; `CANONICAL_SYSTEM_ORDER` lists it.
- `tick.ts#runTick` asserts the system set matches `standardSystemNames` exactly (`assertSameSystemSet`), validates canonical order, advances the clock and passes `completedClock` (the clock *before* the advance) to every system; on the night→morning tick `completedClock.phase === 'night'`.
- `createSession` builds the standard system set with `catalogSystemOptions(catalog, 'realism_v1', …)`, so every live session advances ponds exactly once per Night.
- `advanceAquacultureNight` (L899) returns the state untouched if the phase is not `night`, no pond exists, or no pond is stocked.

## The read-only tool

`advance_aquaculture_night` (order 152.7, `livestock`, phase `*`, `readOnly: true`) is a **preview only**: it calls `fishPondStatus` and returns `growthDays`, `projectedGrowthDays` (`min(120, growthDays+1)`), `daysRemaining`, `harvestReady`. It never mutates state and cannot double-advance a live session.

## End-to-end trace (evidence matrix)

| Step | Source symbol | Behaviour / persisted result | Evidence |
|---|---|---|---|
| Tick registration | `systems.ts#createAquacultureSystem`, `#standardSystemNames` | always present; named `aquaculture` | source-verified |
| Tick ordering | `tick.ts#runTick` | clock advanced; system called with pre-advance `completedClock` (night on the night tick); invariants after each tick | source-verified |
| Session wiring | `runner/dispatcher.ts#createSession` | `createStandardSystems` + `expectedSystems` for every session | source-verified |
| Night gate | `animal-enterprises.ts#advanceAquacultureNight` (L899) | early return unless `clock.phase === 'night'` and at least one stocked pond | source-verified |
| Care window | `advanceAquacultureNight` | `caredRecently` = last care year matches and `day − lastCareDay ≤ 3` → health `+3` else `−2` | source-verified |
| Water supply | `pondWaterSupplyL` (L543), `pondDroughtSeverity` (L529) | no water system → unmetered catchment `demand × (1 − drought × 0.75)`; wells/rights → shared daily litres; `shortage` reduces health/growth via `resourceStress` | source-verified |
| Ration | `advanceAquacultureNight` | `plan` growth delta 1, `under` 0.5, `over` 1.25 (with extra health/mortality stress); `over` deducts 3 health | source-verified |
| Growth | `advanceAquacultureNight` | `growthDays = min(120, growthDays + delta)` only when `healthPct ≥ 50`; stamps `maturedYearIndex/Day` once it reaches 120 | source-verified |
| Mortality | `advanceAquacultureNight` | `mortality = 0.005 × (1 + stress)`; `survivalPct` floors at 40; `survivingCount = round(fingerlings × survivalPct / previousSurvival)`; integer deaths removed from `fingerlings`; each death posts `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH = 5c` (`losses` debit / `cash` credit) once for the night | source-verified |
| Oxygen | `pondOxygenPct` (L595), `advanceAquacultureNight` | heat + dry + density depress oxygen; aeration earlier that day keeps the lifted value; `POND_OXYGEN_ALERT` at < 60 | source-verified |
| Disease | `pondDiseasePressure` (L617), `advanceAquacultureNight` | per-pond illness + 5 points per other stocked pond above the 50% alert; treatment earlier that day keeps the cut value; `POND_DISEASE_ALERT` at ≥ 50 | source-verified |
| Structure wear | `advanceAquacultureNight` | every stocked Night wears the matching `structures[]` entry by `clamp(2 + healthWear + shortageWear, 0, 10)` condition points through `applyStructureConditionWrite`; `pond.conditionPct` mirrors it | source-verified |
| Notices | `advanceAquacultureNight` | `POND_SEASON` (day 60 / 330), `POND_WATER_SHORTAGE`, `POND_OXYGEN_ALERT`, `POND_DISEASE_ALERT`, `POND_MORTALITY` (incl. mass-mortality ≥ 50% share), `POND_HARVEST_READY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE` | source-verified |
| Notice → tool | `observe-alerts.ts` (L5648–5690) | `POND_*` map to `manage_fish_pond` / `harvest_fish_pond` / `get_lifecycle_duties`; observation keeps pond notices ahead of generic actionable ones | source-verified |
| State / invariants | `ExtendedSystemsState` augmentation (animal-enterprises.ts L319); `invariants-extra.ts#assertExpansionState` | optional seam; bounds on survival/health/growthDays; unique ids; cap 20 | source-verified |
| NAV | `scoring.ts#environmentalQualityBreakdown`, `#collectRawSums` | structure NAV = full basis + condition write-down (net = condition-scaled resale); mortality disposal reduces cash; no booking of "growth value" until harvest | source-verified |

## Season and year-boundary arithmetic (source-derived)

- `POND_SEASON_START_DAY = 60`, `POND_SEASON_END_DAY = 330` (`lifecycle-chains.ts` `AQUACULTURE_SEASON_CHAIN`, cross-year window).
- `pondActionInSeason` allows stocking/harvest in [60, 330], and allows a pond stocked in an earlier year to finish/be harvested before day 60.
- `fishPondStatus.daysGrowing` / `daysPastMaturity` compute `(yearIndex diff × 365) + day diff`, so maturity timestamps survive a year boundary.
- Growth is 1 per night (plan ration), so stocking on day 60 yields maturity on day 180 and a second cycle can mature on day 300 — inside both the season window and the 365-day horizon.
- Note: the pond does not need any agent action to keep growing except care/health; without care health drifts but stays above the 50% growth floor.

## Gate verdicts

- **Exposed / Reachable / Executed:** yes.
- **Effective:** yes — growth, survival, health, oxygen, disease, water and structure condition are all state-derived and consumed by the harvest and scoring paths.
- **Observable / recoverable:** yes — status tool + observation + mapped notices.
- **Settled / durable:** yes — optional seam persists per tick and is covered by `assertExpansionState`.
- **Economical:** no — see stage 7 (structure wear writes down the pond capital within the grow-out).
