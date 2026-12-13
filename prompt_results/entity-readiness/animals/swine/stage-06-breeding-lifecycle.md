# Stage 6 - Breeding and lifecycle timing (right, too early, too late)

**Status: Partially functional (source-verified).** The sow window (240 d, BCS 2.5), 114-day gestation, 10-piglet litter, 160-day farrowing interval, 0.4 replacement and 900-day lifespan are live. As with sheep, a sow's next breed is gated by the herd's post-farrowing age clock, and the litter is added to one aggregate herd.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Sow eligible at 240 d / BCS 2.5 | `breed` | `livestock-breeding.ts#BREEDING_WINDOWS.sow={240,2.5,114}`, `#breedingReady`; `breedLivestock` -> `BREEDING_NOT_READY` | `breeding` | rejection reason | none | source-verified |
| 114-day gestation (catalog agrees) | breed/Night | `BREEDING_WINDOWS.sow.gestationDays=114`; `advanceGestation`; `advanceHerdGestation`; `animals.json` cycle `114 d gestation` | `daysBred` | forecast due row | head += litter | source-verified |
| 10-piglet litter | Night | `livestock-growth.ts#REPRODUCTION_CURVES.sow.litterSize=10`; `litterAccumulator` | `litterAccumulator` | head increase | newborns | source-verified |
| 160-day farrowing interval | `breed` | `breedLivestock` swine `lastFarrowing*` check via `REPRODUCTION_CURVES.sow.targetCalvingIntervalDays=160` -> `REBREEDING_TOO_SOON` | `lastFarrowingYearIndex/Day` | rejection | none | source-verified |
| Too early refused | `breed` | `breedingReady` age/condition; `rebreedingStatus` (`REBREEDING_WAIT_DAYS.sow=5`) | `daysSinceBirth` | rejection | none | source-verified |
| 0.4 replacement / 900-day lifespan | cull | `SPECIES_GROWTH_CURVES.swine.replacementRate=0.4`, `lifespanDays=900`; `cullClassForHerd` swine `openFloor = 160*(1-0.4)=96` | herd | cull class | cull price | source-verified |
| Growth 1.5 -> 7 -> 140 kg, 120 d, FCR 3 | reads | `SPECIES_GROWTH_CURVES.swine`; `#weightAtAgeKg` | `avgWeightKg`, `daysSinceBirth` | `get_herd_status` | sale value | source-verified |
| Colostrum affects piglet survival | `give_colostrum` | `COLOSTRUM_WINDOW_DAYS=2`; `colostrumMortalityInputs` in `herdSufficiency` | `herd.colostrum` | alert | 2 % newborn mortality | source-verified |
| Live reproduction authority | Night | `livestock-breeding.ts#advanceHerdGestation`; `advanced-reproduction.ts#advanceReproductionNight`; `livestock-growth.ts#advanceReproduction` is advisory (no live caller) | breeding | n/a | head | source-verified |

## Trace

`breed` normalises to `sow`, checks the 5-day voluntary wait and the 160-day
farrowing interval, then the 240-day/BCS window, then conception. At Night the
gestation advances; at 114 days the litter (10) is added, `daysSinceBirth` resets,
`lastFarrowing*` is stamped, and the sow is open. The next breed is then blocked by
the 240-day age floor (the herd clock restarted) long before the 160-day interval
matters.

## Findings

- **SW-M6 (Medium):** a mature sow cannot re-breed at the 160-day interval. As in
  the sheep stage 6 (SHP-07), `breedLivestock` reads age from `daysSinceBirth`,
  which `advanceHerdGestation` resets at farrowing, so the 240-day window dominates
  the 5-day wait and 160-day target. Fix: keep a mature/parity age separate from the
  newborn clock. Positive: a sow 165 days post-farrowing breeds. Negative: a
  never-bred gilt under 240 days is refused.
- **SW-L1 (Low):** `advanceReproduction` (advisory) gates maturity at
  `ageDays >= gestationDays` (114) instead of the 240-day window - same drift as
  SHP-14. Fix: read `BREEDING_WINDOWS`.
