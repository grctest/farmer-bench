# Stage 06 — Breeding and lifecycle timing (too early / too late)

**Verdict: Partially functional (source-verified).**

Incubation (21d), placement, rearing (126d), laying, photoperiod, forced molt
(45d) and market/spent time are all live. The `poultryCycle` seam is opt-in
(L-F2) and `daysToMolt` is semantically ambiguous (L-F4).

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler → mutation | Night/scheduler | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|
| Register lifecycle | `manage_poultry action=register` | requires layer/broiler herd | `registerPoultryCycle` seeds a `laying` batch backdated 126d (ageOffsetDays) | — | `herd.poultryCycle` | `poultry:next:register` enabling tool | — | `poultry.ts#registerPoultryCycle` | source-verified |
| Set eggs (21d) | `manage_poultry action=set_eggs` | `setIncubatorEggs` | `INCUBATION_DAYS = 21`; 120c per egg; 500 capacity × up to 12 batches; cash check | `advanceHatcheryNight` after 21d | `batch.phase: incubating` | `poultry:hatch` due alert; `expectedPlacementDays` | debit `livestock`, credit `cash` | `poultry.ts#setIncubatorEggs`, `#advanceHatcheryNight` | source-verified |
| Place chicks | `manage_poultry action=place` | `placeChicks` | `rearing` batch with hatched > 0 → `head += hatched`; cap + housing `HOUSING_FULL`; value capitalised | — | `batch.birdCount`, `herd.head` | `poultry:place` alert | capitalises egg cost into herd value | `poultry.ts#placeChicks` | source-verified |
| Rearing → laying | — | `advanceLayerProgramNight` | laying batch after `PULLET_REARING_DAYS = 126` | Night (labor-system.ts:569-570) | `batch.phase` | `poultryFlockObservation.daysToMolt` | — | `poultry.ts#advanceLayerProgramNight` | source-verified |
| Layer production factor | — | `layerProductionFactor` | `layerLayMultiplier` = light × shell × age; age ramp/taper; molt ×0.15 | tick (`herdSufficiency`) | `productUnits` | `eggLay.layMultiplier`, `eggsPerHenPerDay` | — | `poultry.ts#layerProductionFactor`, `#layerLayMultiplier` | source-verified |
| Light program | `manage_poultry action=light` | `setLayerLightProgram` | stamps 8-18h; stimulatory 14h | tick | `batch.photoperiodHours` | light alert; `photoperiodHours` | — | `poultry.ts#setLayerLightProgram` | source-verified |
| Forced molt | `manage_poultry action=molt` | `startForcedMolt` | 2,500c; 45-day recovery; production ×0.15; refuses while molting | `advanceLayerProgramNight` recovery | `moltDay`, `moltCount`, `shellQualityPct` | `poultry:molt` alert; `moltRecoveryRemaining` | debit `livestock`, credit `cash` | `poultry.ts#startForcedMolt` | source-verified |
| Growth curve | — | `SPECIES_GROWTH_CURVES.layer` | birth 0.04 → market 2.0 kg in 126d; mature 2.0; FCR 2.2; lifespan 540d | growth in tick via `weightAtAgeKg` | `avgWeightKg` | weight/age in observation | — | `livestock-growth.ts#SPECIES_GROWTH_CURVES`, `#weightAtAgeKg` | source-verified |
| Calibrated horizon | — | `SPECIES_LIFECYCLE_BASELINES.layer` | 540d productive horizon; mortality 0.0002; manure 0.025 | — | — | — | — | `calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` | source-verified |
| Advisory survivors | — | `survivorsAfterDays` | only called by `cohortSurvivorProjection` (re-exported) | — | — | — | — | `calibrated-livestock.ts#survivorsAfterDays` | source-verified |
| Spent threshold | stage 09 | `cullClassForHerd` | age ≥ 400d, condition ≤ 2, or health < 70 | read-only | `herd.daysSinceBirth` | cull quote/observation | sale price | `livestock-cohorts.ts#cullClassForHerd` | source-verified |

## Trace

1. `INCUBATION_DAYS = 21`, `PULLET_REARING_DAYS = 126`, `MOLT_RECOVERY_DAYS = 45`,
   `BROILER_GROWOUT_DAYS = 63`.
2. `setIncubatorEggs` validates cash, capacity and batch count, then
   `advanceHatcheryNight` (called from `runNightDomainPasses` in
   `labor-system.ts`) gates hatching on the 21-day ordinal.
3. `placeChicks` raises head only when a `rearing` batch has hatched and the
   housing cap allows it.
4. `advanceLayerProgramNight` promotes a 126-day-old rearing batch to `laying`
   and clears an expired molt after 45 days.
5. `layerProductionFactor` caps `layingHead` at persisted head and weights by
   `layerLayMultiplier` (light/shell/age) and the molt ×0.15 factor.
6. A purchased layer starts at `daysSinceBirth = 126` (from the 126-day growth
   curve) and is spent at 400 days, so 274 days of lay remain in a 365-day
   horizon — reachable. `registerPoultryCycle` backdates the seeded placement to
   keep the age curve aligned.

## Time-window arithmetic (source-derived)

- Incubation-to-lay: 21 + 126 = 147 days.
- Purchased pullet → spent hen: 400 − 126 = 274 days (reachable inside 365).
- Forced molt: recovers in 45 days; one molt plus recovery fits in a year.

## Gaps

- **L-F2 (Medium)**: the lifecycle is opt-in. Without
  `manage_poultry action=register`, the layer stays on the flat 0.85/head/day
  accrual and no photoperiod, age curve, molt or lifecycle observation state is
  active.
- **L-F4 (Medium)**: `poultryFlockObservation.daysToMolt` returns `0` for any
  laying batch (interpreted as "laying now") and the enabling action is always
  `manage_poultry action=molt`, which conflates "in lay" with "molt due".
- **L-F7 (Low)**: `survivorsAfterDays` is a re-export with no live caller;
  mortality is actually the live `dailyMortality` 0.0002 + extras.
