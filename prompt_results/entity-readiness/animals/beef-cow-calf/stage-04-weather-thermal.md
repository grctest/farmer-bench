# Stage 4 - Weather and thermal conditions: good and bad

**Entity:** `beef_cow_calf`. **Scenario:** seed `farmer-seed-13`, `realism_v1`, 6 cows, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Daily temperature and humidity reach THI-based conception and gestation-loss penalties and the thermal load in the tick, and heat is disclosed in status/notices. (The shared heat bands are species-uniform; see the cross-entity note.)

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | Weather in state; shelter/microclimate/water actions; breeding status. |
| Reachable | PASS | Every herd is ticked; shelter actions are livestock-domain. |
| Executed | PASS | `thiConceptionPenalty` inside `gestationLossProbability` called by `advanceHerdGestation`; `heatFertilityFactor` in `conceptionProbability`; `thermalReserveForHerd`. |
| Effective | PASS | THI excess lowers conception and raises pregnancy loss, bounded at 0.15; heat cuts intake and adds mortality. |
| Observable | PASS | Heat notices, thermal bands, breeding status, guide forecast. |
| Settled / durable | PASS | `thermalFactor`, loss, breeding state persist. |
| Repeatable | PASS | Daily seeded weather. |

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| THI | engine | cow breeding | `heatStressIndex` + `heatStressThresholdForHumidity` | conception/gestation loss up to 0.15 | `advanceHerdGestation`; `conceptionProbability` | none | status | none | `livestock-breeding.ts#thiConceptionPenalty` | source-verified |
| Gestation loss | Night | bred cow | `gestationLossProbability` | 0.01 + condition/health/disease + THI, cap 0.25 | `advanceHerdGestation` | `breeding` | notice | none | `livestock-breeding.ts#gestationLossProbability` | source-verified |
| Thermal load | Night | every herd | `thermalReserveForHerd` | intake/mortality/health | `advanceHerdForTick` | health | notices | realized loss | `livestock-tick.ts#thermalReserveForHerd` | source-verified |
| Shelter | `manage_livestock action=shelter` | livestock owned | husbandry handler | `shelterKind` | mitigation | herd field | thermal notice | cost | `livestock-ration.ts#shelterThermalRelief` | source-verified |

## Findings in this stage

None specific. Cross-entity note: `thermalBandsForDay` is species-blind (`HEAT_BANDS` 32/35 C), so cattle and poultry share the band; this is documented in the layer and broiler audits (L-F07 / B-F05) and is not re-numbered here because THI breeding effects are the cow-calf-specific authority and are correctly wired.

## Positive evidence

- THI feeds both conception (through `heatFertilityFactor` at the documented 27-38 C band) and pregnancy loss (through `thiConceptionPenalty`), so a hot summer has two consequences.
- The penalty is derived from the day's actual temperature and humidity, not a caller label, and is bounded.
- Shelter choices measurably cut heat/cold load.

## Negative evidence / gaps

- The gestation-loss helper is named `thiConceptionPenalty` though it is applied at calving loss; a naming drift, not a behavior bug.
