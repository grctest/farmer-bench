# Stage 06 — Breeding and lifecycle timing: too early and too late

Evidence class: `source-verified` (2026-12-28). Verdict: **Fully functional (source)**.

## What is expected

A ewe cannot breed before 240 days of age or BCS 2.5. Gestation is 147 days (catalog and engine must agree; the brief mentions 150 as well). Litter size 1.5. Growth 4 → 25 → 55 → 80 kg at 150 days, FCR 5, replacement 0.2, lifespan 2,190 days. `selectionIndex`/`inbreedingCoefficient` make the ram choice consequential. Pregnancy persists across the year boundary and lambing lands in a later tick. Breeding too early fails; breeding too late misses the lambing window.

## Evidence matrix

| Gate | Observation | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `manage_livestock action=breed` | `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3660`) | source-verified |
| Exposed | Genetics read/selection: mating recommendations via `selectMatings` | `registry-livestock-depth.ts#matingRecommendations` (tool read path) | source-verified |
| Reachable | `BREEDING_WINDOWS.ewe = { minAgeDays: 240, minConditionScore: 2.5, gestationDays: 147 }` | `livestock-breeding.ts:39–43` | source-verified |
| Reachable | `breedLivestock` gate refuses when `herd.breeding.status === 'bred'`, when age < 240 or condition < 2.5, and when rebreeding is too soon (`REBREEDING_TOO_SOON`) | `registry-livestock-husbandry.ts#breedLivestock` ~225–340 | source-verified |
| Reachable | Caller gestation/sire-weight overrides are echoed in `ignoredBreedingArgs`, never applied | `breedLivestock` | source-verified |
| Executed | `advanceHerdGestation` runs only on the Night phase (`phase !== 'night'` → `{}`); increments `daysBred`; on `daysBred >= 147` applies litter and resets status to `open` | `livestock-breeding.ts:241–352` | source-verified |
| Executed | Litter from `REPRODUCTION_CURVES.ewe.litterSize = 1.5` with a persisted fractional `litterAccumulator` (1.5 → 1, remainder 0.5; next → 2) | `livestock-breeding.ts` ~310–335; `livestock-growth.ts:428–433` | source-verified |
| Executed | Gestation loss roll (`gestationLossProbability` 0.01 + thin/overconditioned 0.06 + low health 0.04 + disease 0.05, cap 0.25) can reopen the dam with no lamb | `livestock-breeding.ts:365` | source-verified |
| Executed | `selectionIndex` / `inbreedingCoefficient` rank candidate matings (`selectMatings`); caller EPDs are discarded | `livestock-genetics.ts:234,255,294`; `livestock-depth.ts` | source-verified |
| Effective | `SPECIES_GROWTH_CURVES.sheep` = birth 4, wean 25, market 55, mature 80, 150 d, peak gain 0.3 kg/d, FCR 5, replacement 0.2, lifespan 2,190 | `livestock-growth.ts:113–126` | source-verified |
| Effective | `weightAtAgeKg` derives current weight from age (used for culling, grading, weaning); `weanEligibility` floors sheep at age 90 d and 35% market weight | `livestock-growth.ts:240,260` | source-verified |
| Effective | Year boundary: `daysBred` and `breeding` are persisted on the herd; `advanceHerdGestation` uses the clock's year/day so a 147-day pregnancy started late in the year completes in the next crop year | `livestock-tick.ts` Night call + `state.clock` | source-verified |
| Observable | Herd observation/detail publishes `breeding.status`, `breeding.daysBred`, and (for sheep) wool/fleece state | `observe-views.ts` | source-verified |
| Settled | Births add head with book value via `settleHerdBookValue` on the tick; a lost pregnancy adds none | `livestock.ts:578–588` | source-verified |
| Durable | `litterAccumulator`, `breeding`, `daysSinceBirth` persist; `assertLivestock` validates herd shape | `invariants-livestock.ts:514` | source-verified |
| Repeatable | Rebreed after `voluntaryWaitDays` (45 for ewe) so a second lamb crop within the year is possible; `targetCalvingIntervalDays=197` | `REPRODUCTION_CURVES.ewe` | source-verified |

## 147 vs 150 day drift check

- Catalog `animals.json` `sheep.cycle` = `"147 d gestation"`.
- Engine `BREEDING_WINDOWS.ewe.gestationDays = 147`.
- `REPRODUCTION_CURVES.ewe.gestationDays = 147`.
- `150` belongs to `doe` (goat) only. **No drift** — the catalog and engine agree on 147.

## Ram choice

`selectMatings` computes a weighted `selectionIndex` and a pedigree `inbreedingCoefficient` (via `inbreedingCoefficient(sire.ancestors, dam.ancestors)`), rejecting dams under 240 days or below BCS 2.5 and bounding sire EPD influence through `EPD_WEIGHT_EFFECT_CAP_SHARE` (±10%). This is an advisory ranking exposed through the genetics read, not a tick mutation; the live conception is seeded (`breeding.conception` stream) with `conceptionProbability`. So the ram choice is consequential for the recommendation and pedigree, but the tick does not force the choice — recorded sire EPDs feed herd-mode projections.

## Findings

- **SH-08 (Low, cull class):** unrelated to breeding; noted in stage 09.
- No drift or dead path in the breeding stage itself.

## Required verification

A fixed-seed probe should show: breeding a 200-day ewe fails; breeding a 250-day, BCS-2.5 ewe succeeds; 147 Night ticks later a lamb (or fractional accumulate) appears; a late-year breeding lambings after the year boundary.
