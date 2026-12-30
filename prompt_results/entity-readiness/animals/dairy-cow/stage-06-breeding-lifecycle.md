# Stage 6 — Breeding and lifecycle timing: right, too early, too late

## Scope

Gestation 283 days, lactation 305 days, dry period 60 days; dry-off due at day
245 via `dairyDryOffDue`, rebreeding after a wait; Wood curve peaks 85–100
lb/day around days 50–60 and supports RHA 24,500–26,500 lb; 40→680 kg over 730
days at FCR 6.5; 2,190-day lifespan.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Gestation window | `livestock-breeding.ts#BREEDING_WINDOWS.cow` = 450 d min age, 2.5 min condition, 283 d gestation; `herdBreedingSpecies('dairy_cow') → 'cow'` | source-verified |
| Rebreeding wait | `dairy-operations.ts#REBREEDING_WAIT_DAYS.cow = 60`; `rebreedingStatus` projects interval 60+283 = 343 d and `overdueDays` | source-verified |
| Dry-off | `calibrated-livestock.ts#dairyDryOffDue` (≥245) and `dairy-operations.ts#shouldDryOff` (305−60 = 245) agree; `productUnitsPerHead` returns 0 when due | source-verified |
| Auto dry-off | `advanceHerdForTick` sets `newlyDry` and emits `DRY_OFF`; `advanceHerdGestation` pins an open dry cow to `DAIRY_DRY_OFF_LACTATION_DAY` (245) | source-verified |
| Manual dry-off | `registry-livestock-husbandry.ts#dryOffLivestock` accepts only 200–244 DIM (`dryOffEconomics.eligible` ≥200, `shouldDryOff` reject) and stamps `lactationDay: 305`; returns feed/milk trade-off | source-verified |
| Calving | `advanceHerdGestation` Night: daysBred advances to 283 → `lactating`, head + litter (1), `lactationDay: 0`; loss roll via `gestationLossProbability` (incl. `thiConceptionPenalty`, condition/health/disease) | source-verified |
| Breeding tool | `manage_livestock action=breed` validates `breedingReady` window, uses `rebreedingStatus`, banks catalog sire EPDs, schedules `BREED-…` parturition, dystocia advisory | source-verified |
| Wood curve | `calibrated-livestock.ts#woodLactationYieldLbPerDay` (`b=0.2`, `c=0.0035`), peak day `b/c = 57.14`, peak band 85–100 lb/day | source-verified |
| 305 / RHA | `CALIBRATED_DAIRY`: lactation 305, RHA band 24,500–26,500 lb; source-derived 305-day sum at midpoint peak 92.5 = 23,453 lb (F-08) | source-verified |
| Growth curve | `SPECIES_GROWTH_CURVES.dairy_cow`: birth 40, wean 180, market 600, mature 680 kg, daysToMarket 730, FCR 6.5, lifespan 2,190, replacement 0.3 | source-verified |
| Cull lifespan | `cullClassForHerd` agedOut at `lifespanDays` (2,190) | source-verified |

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed / schema | pass — `manage_livestock breed/dry_off/parturition`, `get_livestock_guide` cycle | source-verified |
| Reachable | pass — a purchased lactating or bred cow can be bred, dried off and calved | source-verified |
| Executed | wired — `advanceHerdGestation` Night + tick lactation clock | source-verified |
| Effective | pass — calving resets lactation/SCC, gestation loss and heat conception penalty apply | source-verified |
| Observable / recoverable | pass — calvingDue, breeding status, dry-off alert, guide cycle | source-verified |
| Settled / durable | pass — breeding/daysBred persisted; dry-off persisted | source-verified |
| Repeatable / economical | not probed | — |

## Findings

- **F-08 (Medium):** the Wood curve at the calibrated peak midpoint produces
  ~23,453 lb over 305 days, below the advertised 24,500–26,500 lb RHA band.
- **F-10 (Low):** manual dry-off stamps `lactationDay: 305`, the Night path
  leaves it at 245 — two dry-state conventions.
- **F-12 (Low):** `BREEDING_WINDOWS` is keyed `cow`, not `dairy_cow`.
- Note: a second lactation depends on rebreeding then calving (283 d) — a 365-day
  year cannot contain a full second 305-day cycle started from a fresh purchase
  without an opening bred cow; this is arithmetic, not a runtime probe.

**Stage outcome:** source-verified as implemented; Wood/RHA gap open.
