# Stage 2 - Housing and siting: best and worst

**Entity:** `broiler`. **Scenario:** seed `farmer-seed-12`, `realism_v1`, 300 chicks, brooder pen, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** The 2,500 housing cap is enforced, brooder temperature and litter are consumed state, stale bedding costs health, and predation risk is a live Night draw. No range egg premium is advertised for broilers.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `buy_livestock housing/housingId`; `manage_livestock action=microclimate {brooderTempC, creepZoneWarmed, predatorProofed, airflowHours}`; `perform_species_chore check_brooder/manage_litter`. |
| Reachable | PASS | Housing headroom checked at purchase and placement; chores available after `register_species_detail`. |
| Executed | PASS | `advanceSpeciesChoresNight` decays litter and charges brooder deviations; `predationRisk` runs at Night. |
| Effective | PASS | Brooder outside 24-35 C costs health; litter below 40% docks health; stale bedding (care > 7 d) costs 0.25 health/day plus a 0.25 poultry extra. |
| Observable | PASS | `speciesChoreAlerts`, `herdDetailView` (bedding, capacity), `predationRiskView`. |
| Settled / durable | PASS | Litter condition, brooder check, bedding care stamps persist. |
| Repeatable | PASS | Chores once per phase; litter decays each night. |

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Cap | `buy_livestock`, `place_chicks` | before mutation | `checkHousingCapacity` | reject `HOUSING_CAP_EXCEEDED` / `HOUSING_FULL` | n/a | unchanged | capacity data | none | `housing.ts#checkHousingCapacity`; `livestock-constants.ts#HERD_HOUSING_CAPS` | source-verified |
| Microclimate | `manage_livestock action=microclimate` | livestock owned | husbandry microclimate handler | persists brooder/creep/predator/airflow | `advanceSpeciesChoresNight` assesses brooder | `speciesDetail`, herd fields | alerts | action cost | `species-husbandry.ts` brooder constants | source-verified |
| Litter | `perform_species_chore manage_litter` | registered poultry | `performSpeciesChore` | litter up, bedding care stamp | litter -2/night, health below 40% | species detail, care ledger | alert | 1,400c | `species-husbandry.ts#SPECIES_CHORES` | source-verified |
| Predation | `manage_predation` | predation domain | `predationRisk` | Night kill draw | `livestock-tick.ts` | predation events/controls | risk band | control cost | `predation.ts#predationRisk` | source-verified |
| Welfare | Night | every herd | `herdWelfare` | space/health/bedding scores | `advanceHerdForTick` | condition/health | band | premium at sale | `livestock-welfare.ts#herdWelfare` | source-verified |

## Findings in this stage

None.

## Positive evidence

- Brooders earn no range premium: `eggHousingPremiumMultiplier` returns 1 for non-layer species, so a housing that advertised one would be drift - none was found.
- Overcrowding is charged twice (overcrowding issue + lower welfare premium) through the same cap constant.
- A cold brooder is a real health cost, not cosmetic: the Night assessment reads the recorded brooder temperature.

## Negative evidence / gaps

- Brooder temperature is a recorded observation, not an independently simulated climate; the agent must set it through `microclimate`, and an unset brooder keeps the default rather than failing closed.
