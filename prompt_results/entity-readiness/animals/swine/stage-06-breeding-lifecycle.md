# Stage 6 - Breeding and lifecycle timing: right, too early, too late

**Verdict: Partially functional.**

**Evidence basis:** source-verified. Runtime not re-probed (operator constraint).

**Persona record:** seed `farmbench-swine-audit-01`; ruleset `realism_v1`;
detail `individual`; opening `standard`; horizon 365 days.

## What the design intends

A sow is eligible at 240 days and BCS 2.5, gestates 114-115 days, litters 10
piglets, farrows every 160 days at a 0.4 replacement rate and lives 900 days.
Piglets are born at 1.5 kg, wean at 7 kg and reach 140 kg in 120 days. Breeding
too early must be refused or produce a smaller litter; breeding too late
forfeits the interval and the next litter. The catalog gestation and the
breeding window must be one authoritative number. Colostrum must affect
survival and the species growth curve must drive wean-to-market weight.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_livestock action=breed` (`method` natural/ai, `semenSku`, `heatDetection`, `sireId`, `technicianId`, `nitrogenTankLevelPct`, `transitionDays`...) | `registry-livestock.ts` action table | `breedLivestock` | sets `breeding {status:'bred', daysBred:0, species:'sow'}`; books AI fee | Night `advanceHerdGestation` | herd breeding seam | scheduled `parturition` row is forecast-only | AI fee 1,500/3,500/6,000 | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock` | source-verified |
| Exposed | `manage_livestock action=parturition` assist, `pregnancy_check`, `colostrum` | same | respective handlers | birth stamps, colostrum | Night | herd colostrum | fed/missed | vet fee | `registry-livestock-husbandry.ts` | source-verified |
| Reachable | age floor 240 days and condition floor 2.5 from `BREEDING_WINDOWS.sow` | `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS` | `breedingReady` | none | none | none | `BREEDING_NOT_READY` with reason | none | same | source-verified |
| Reachable | 160-day farrowing interval from persisted `lastFarrowingYearIndex/Day` | `breedLivestock` -> `REPRODUCTION_CURVES.sow.targetCalvingIntervalDays` | same | none | none | herd stamps | `REBREEDING_TOO_SOON` with daysSinceFarrowing | none | `src/farmbench/engine/livestock-breeding.ts#REPRODUCTION_CURVES` | source-verified |
| Reachable | already-bred herd refused; feedlot refused with `FEEDLOT_NOT_BREEDABLE` | `breedLivestock` | same | none | none | none | coded rejection | none | same | source-verified |
| Executed | natural service always rolls the seeded conception authority; AI rolls with semen/heat/tank/weather; failure keeps the herd open and spends the fee | `conceptionProbability` | `breedLivestock` | breeding seam only on success | none | none | `CONCEPTION_FAILED` with probability and weather | fee spent | `src/farmbench/engine/livestock-ration.ts#conceptionProbability` | source-verified |
| Executed | Night gestation: `advanceHerdGestation` increments `daysBred`, calves at 114, adds the 10-head litter, reopens the dam, stamps farrowing for swine | `livestock-breeding.ts#advanceHerdGestation` | Night tick | head + litter, breeding open, `lastFarrowing*`, litter accumulator | `advanceHerdForTick` | herd state; head can exceed the 100-head buy cap by births | calving movement | newborn book value not added | same | source-verified |
| Effective | gestation-loss chance: 0.01 base + 0.06 thin/overconditioned + 0.04 low health + 0.05 disease + THI penalty, cap 0.25 | `gestationLossProbability`, `thiConceptionPenalty` | Night | open dam, no newborn on loss | Night | none | none | none | same | source-verified |
| Effective | the 10-piglet litter is per herd, not per sow; `sowHead` is not read | `advanceHerdGestation` | Night | head + 10 | Night | `sowHead` unused | none | none | same | source-verified |
| Effective | 114 days is consistent: catalog `cycle`, `BREEDING_WINDOWS.sow`, `REPRODUCTION_CURVES.sow` | three files | readers | none | none | none | guide | none | same | source-verified |
| Effective | colostrum window 2 days feeds neonatal mortality; a birth stamp ahead of the clock keeps the window closed | `src/farmbench/engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS`, `colostrumStatus` | Night | colostrum reserve and cover | Night | herd colostrum | status | none | same | source-verified |
| Effective | growth curve 1.5 -> 7 kg wean -> 140 kg market in 120 days, 900-day lifespan, 0.4 replacement | `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` | weight readers | none | none | none | species stage report | none | same | source-verified |
| Effective | wean gate enforces 21 days and 0.35 x 7 kg = 2.45 kg against the herd average, not per-head piglet weight | `weanEligibility` | wean/process handlers | weanedHead tag, piglet lot | none | `weanedHead` bounded by head | gate reasons | piglet 5,000c/head | `src/farmbench/engine/livestock-growth.ts#weanEligibility` | source-verified |
| Observable | sow cull class from persisted age/replacement: `aged_sow` past 900 days or open past the 96-day floor | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` | cull quote | none | none | none | reason string | cull price 0.4 weight | same | source-verified |
| Settled | births add head and a birth movement, but no book value; value is created only at wean/processing | `advanceHerdForTick` birth block | Night | head, movement | Night | herd value unchanged | calving recorded | none | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | source-verified |

## Trace

1. A bought swine herd carries `daysSinceBirth` 180 and no breeding state.
2. After 60 days (age 240) the agent calls `breed`. `breedingReady` checks open,
   age >= 240 and condition >= 2.5. Natural service rolls
   `conceptionProbability` with heat `none` (0.6 x 0.68 = 0.408 baseline); AI
   can pay 1,500-6,000 cents for a higher roll.
3. On success the herd is `bred`, and a forecast-only parturition row is
   scheduled (never settled into a birth).
4. Each Night `advanceHerdGestation` advances `daysBred`; at 114 it rolls
   gestation loss, then adds the 10-head litter, reopens the dam and stamps
   `lastFarrowing`.
5. Re-breeding before 160 days since farrowing is refused
   `REBREEDING_TOO_SOON`.
6. At 21 days the agent may `wean` and `process_livestock product=piglet`;
   the gate reads age 180+ and average weight 140, so it passes, and the
   piglet lot is minted at 5,000 cents/head.
7. Culling uses `cullClassForHerd`, which returns `aged_sow` for a herd past
   900 days or an open sow past `160 x (1 - 0.4) = 96` days.

## Findings

- **SW-02** (Medium): litter size is per herd, not per sow; `sowHead` and the
  nursery/sow role are never consumed.
- **SW-06** (High): the 7 kg wean and 140 kg market checks read the herd
  average, so the growth track is not exercised per head.
- **SW-03** is closed: the sow window is 114 days and matches the catalog.

## Stage verdict rationale

The sow age/condition gate, seeded conception, 114-day gestation, gestation
loss, 160-day interval, farrowing stamps, colostrum window, 900-day cull and
0.4 replacement are all live and source-verified. The sow-count and per-head
weight semantics are not, so the lifecycle works only at herd granularity.
Partial.
