# Stage 6 - Breeding and lifecycle timing (too early, too late)

**Status: Partially functional (source-verified).** The ewe window (240 days, BCS
2.5), 147-day gestation, 1.5-litter accumulator and year-crossing pregnancy are
live. Inbreeding is advisory only, and a mature ewe's re-breed is blocked by the
240-day age gate after each lambing.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Breed gate age 240 d / BCS 2.5 | `manage_livestock action:breed` | `livestock-breeding.ts#BREEDING_WINDOWS.ewe` (`240/2.5/147`), `#breedingReady`; `registry-livestock-husbandry.ts#breedLivestock` -> `BREEDING_NOT_READY` | `herd.breeding` | rejection reason (under-age / condition) | none | source-verified |
| 147-day gestation | breed + Night | `BREEDING_WINDOWS.ewe.gestationDays=147`; `#advanceGestation`; `#advanceHerdGestation` on Night | `breeding.daysBred` | due date row (`forecastOnly: true`) | head += litter at term | source-verified |
| 1.5 litter converges | Night | `livestock-growth.ts#REPRODUCTION_CURVES.ewe.litterSize=1.5`; fractional `litterAccumulator` in `advanceHerdGestation` | `herd.litterAccumulator` | head increase | newborns | source-verified |
| Pregnancy crosses the year boundary | Night | `advanceHerdGestation` (daysBred on herd, no year reset); `clock.ts` year roll | `breeding.daysBred` | due year index on scheduled item | birth in a later tick | source-verified |
| Too-early re-breed refused | breed | `dairy-operations.ts#rebreedingStatus` (`REBREEDING_WAIT_DAYS.ewe`) -> `REBREEDING_TOO_SOON` | `daysSinceBirth` | rejection | none | source-verified |
| Sire genetics affect birth weight | breed | `sireGrowthEpdKg` + `epdAdjustedBirthWeightKg` + `dystociaRisk`; catalog sire banked via `appendGeneticsRecord` | `breedingInputs.sireBirthWeightKg`, genetics ledger | breed result dystocia note | calving risk | source-verified |
| Selection index / inbreeding make the ram choice consequential | `get_genetics_status` only | `livestock-genetics.ts#selectionIndex`, `#inbreedingCoefficient`, `#selectMatings` called from `registry-livestock-depth.ts#matingRecommendations` | genetics ledger | recommendations | none (advisory) | source-verified |
| Growth curve 4/25/55/80 kg, 150 d, FCR 5, replacement 0.2, lifespan 2,190 | reads | `livestock-growth.ts#SPECIES_GROWTH_CURVES.sheep`; `#weightAtAgeKg` | `avgWeightKg`, `daysSinceBirth` | `get_herd_status` | sale weight/value | source-verified |

## Trace

`breed` normalises the species to `ewe`, checks the rebreeding wait, then the
240-day/BCS-2.5 window, then settles natural or AI conception. On success it sets
`breeding.status='bred'` and a forecast-only parturition row. At Night,
`advanceHerdGestation` increments `daysBred`; at 147 the dam reopens, head grows by
the 1.5-litter accumulator, and `daysSinceBirth` resets to 0. The year index never
resets `daysBred`, so a late-season breeding lambs in the next year.

## Findings

- **SHP-07 (Medium):** a mature ewe cannot re-breed at the published 40-day
  voluntary wait (`REBREEDING_WAIT_DAYS.ewe`). `breedLivestock` gates on `daysSinceBirth` for age, and
  `advanceHerdGestation` resets `daysSinceBirth` to 0 at every birth. The 240-day
  ewe floor then overrides the 40-day `REBREEDING_WAIT_DAYS.ewe`, so the earliest
  second breeding is 240 days post-lambing and a second 147-day gestation cannot
  complete inside one 365-day year. Fix: keep a separate mature-age field (or
  apply the age floor only when `breeding` history is absent) so a proven ewe is
  gated by the rebreeding wait and body condition, not the newborn clock.
  Positive: a ewe that lambed 45 days ago at BCS 3 can be bred. Negative: a
  nulliparous ewe younger than 240 days is still refused.
- **SHP-12 (Medium):** the inbreeding ceiling is not enforced on the live breed
  path. `DEFAULT_MAX_INBREEDING_PCT` (6.25) and `inbreedingCoefficient` run only
  in the advisory `get_genetics_status` matings; `breedLivestock` accepts a sire
  that shares ancestors. Fix: in `breedLivestock`, when `sireId` resolves to a
  banked sire, compute `pedigreeInbreedingPct` for the dam/sire pair and refuse
  above the ceiling (or require an explicit override echoed in `ignoredArgs`).
  Positive: a half-sib sire is refused with the coefficient in the data. Negative:
  an unrelated catalog sire breeds normally.
- **SHP-13 (Low):** no seasonal lambing window. Breeding is accepted in every
  month, so "breeding too late misses the lambing window" has no engine penalty
  beyond the rebreeding clock and annual shear. Fix (if intended): add a ewe
  breeding season to `BREEDING_WINDOWS` and refuse out-of-season service with an
  enabling path. Positive: a January breed under an autumn-only season is
  refused. Negative: an in-season breed is unchanged.
- **SHP-15 (Low):** two ewe voluntary-wait values disagree:
  `dairy-operations.ts#REBREEDING_WAIT_DAYS.ewe` is `40` (live gate) while
  `livestock-growth.ts#REPRODUCTION_CURVES.ewe.voluntaryWaitDays` is `45`.
  Fix: make one authoritative (or import one from the other). Positive: the
  rebreed rejection reports the same number the plan does. Negative: no state change.
- **SHP-14 (Low):** the advisory `livestock-growth.ts#advanceReproduction` uses
  `ageDays >= curve.gestationDays` (147) as its maturity gate, disagreeing with
  the 240-day live window. It is advisory, but a planner reading it can be told a
  150-day ewe is mature. Fix: read `BREEDING_WINDOWS` for the age floor.
