# Stage 3 — Breeding windows

## Intended behavior

`lat.md/livestock-systems.md#Genetics and breeding` says `BREEDING_WINDOWS` and `advanceGestation` drive reproduction; `lat.md/livestock-systems.md#Nutrition and growth` covers neonatal care. The persona must time mating to breeding windows, advance gestation to calving, and choose natural service or assisted paths.

## What works now

- `BREEDING_WINDOWS` publishes `minAgeDays`, `minConditionScore`, `gestationDays` for cow (450 / 2.5 / 283), ewe, doe, sow (`src/farmbench/engine/livestock-breeding.ts:32-37`).
- `breed` is reachable via `manage_livestock action='breed'` with `method: 'natural' | 'ai'` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:206-534`). It validates species (`breedingSpeciesForHerd`), rebreeding wait, age/condition floors, posts AI fees from the ledger, rolls conception for AI on the `livestock` stream, and writes `breeding.status='bred'` with a `parturition` scheduled item. Probe: natural breed on a day-1 no-age dairy herd returned `OK` with `gestationDays:283` and `scheduledId: BREED-H-002-0-1`.
- **Gestation and calving are live** (post-v2 fix): `advanceGestation` (`livestock-breeding.ts:57-75`) is called by `advanceHerdGestation` (`:229-268`) from the Night tick (`src/farmbench/engine/livestock-tick.ts:338`). Engine probe: `daysBred=283` calves, adds litter to `head`, reopens breeding, and resets `daysSinceBirth`.
- The `parturition` item is now consumed by `parturitionLivestock` (`registry-livestock-husbandry.ts:1278-1372`), which gates on `daysBred >= gestationDays`, records a birth with movement, and passes a colostrum reserve (`:1343-1356`). It is visible as `calvingDue` in observation (`src/farmbench/engine/observe.ts:707-722`).
- `gestationDays` default is corrected to the species window (`registry-livestock-husbandry.ts:227-231`), closing the v2 "150-day default" defect.
- Natural service always settles; AI uses `conceptionProbability` (`:371-457`) with standard/premium/bargain semen and tank decay.

## What is broken / missing now

1. **Breedable replacements are unreachable within the horizon** (BG-01, BG-02 — Critical). Buying an adult (`adult:true`, `ageDays>=450`, or `daysBred`) makes the run crash on the next tick: `buyLivestock` computes `bornYearIndex = floor((clockOrdinal - ageDays)/365)` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:989-992`), which is negative on day 1 of year 0; `assertGeneticsRecord` rejects it through `isYear` (`src/farmbench/engine/state/invariants-advanced-systems.ts:882,1127-1129`). Probe: `buy_livestock {adult:true}` → `OK`, next `end_phase` → `TypeError: genetics record H-002-P0-1-1 is invalid`. Even `ageDays:50` crashes.
2. **No-age herds have only a day-1 mating window.** With no age argument, `daysSinceBirth` is undefined at purchase so `breed` assumes maturity (`registry-livestock-husbandry.ts:280`), but after the first Night it is set to 0 and increments once/day (`src/farmbench/engine/livestock-tick.ts:399-401`). The 60-day voluntary wait (`registry-livestock-husbandry.ts:253-273`) plus the 450-day cow floor mean the next eligible moment is day ~451. Probe on day 122: `BREEDING_NOT_READY { reason:'under-age for breeding', ageDays:121, minAgeDays:450 }`.
3. **Sync/ET species gap** (BG-11): `breedable()` in `src/farmbench/engine/advanced-reproduction.ts:98-103` covers `dairy_cow`, `beef_cow_calf`, `sheep`, `goat`/`doe` but not `feedlot`, while `herdBreedingSpecies` (`livestock-breeding.ts:270-286`) and `breedingSpeciesForHerd` include feedlot for `breed`. A feedlot herd can be bred but never synchronised or given an embryo.
4. **No observable window countdown.** Observation exposes `breeding`/`calvingDue` but not rebreeding eligibility or days until the age floor, so an agent cannot plan a mating window without probing `breed` and reading the rejection. (BG-10)
5. **Night calving and manual `parturition` overlap.** Both `advanceHerdGestation` and `parturitionLivestock` can close a gestation; whichever runs first reopens the herd, so the other reports `VALIDATION_ERROR`/`NOT_DUE`. Not a crash, but two due-date authorities remain (`herd.breeding.daysBred` vs `scheduled.parturition.dueDay`).

## Exact fixes

- Clamp a purchased animal's derived birth date to a valid calendar day instead of allowing negatives: in `buyLivestock` (`registry-livestock-sales.ts:989-992`) use `Math.max(0, ...)` for `bornYearIndex` and `Math.max(1, ...)` for `bornDay`, or omit the date fields for purchased mature stock and store only `ageDays` on the herd. Re-run `assertGeneticsRecord` on any new record before committing.
- Let purchases supply a valid adult born in a prior "virtual" year by storing `ageDays` on the herd and deriving `bornYearIndex/bornDay` only for catalog-bred animals; do not fabricate a negative year.
- Publish `breedableNow`, `daysUntilBreedable`, `rebreedingEligible`, and `calvingDueInDays` in the herd observation using `breedingReady` and `rebreedingStatus`, so the agent sees the window without a failed tool call.
- Add `feedlot -> 'cow'` to `advancedReproduction.breedable()` (`:98-103`).
- Make one due-date authority: have `parturitionLivestock` consume/delete the scheduled `parturition` item and have `advanceHerdGestation` skip herds whose item is already completed, or drop the manual action in favour of the Night calving path.

## Findings

BG-01, BG-02, BG-10, BG-11.
