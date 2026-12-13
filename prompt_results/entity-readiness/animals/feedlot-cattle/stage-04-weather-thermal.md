# Stage 4 - Weather and thermal conditions: good and bad

**Entity:** `feedlot`. **Scenario:** seed `farmer-seed-14`, `realism_v1`, 20 head, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Daily temperature/humidity reach heat intake, thermal mortality and pen condition, seasonality is seeded state, and the agent has shelter/airflow/water levers. (The shared heat bands are species-uniform; see the cross-entity note.)

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | Weather in state; `shelter`, `microclimate`, `manage_water`, pen remediation. |
| Reachable | PASS | Livestock-domain actions. |
| Executed | PASS | `thermalReserveForHerd` -> `heatFactorForHerd` -> gain/yield/mortality; `penConditionGainFactor` reads tMinC. |
| Effective | PASS | >=32 C intake loss, >=35 C mortality, cold/frozen pen gain 0.75, shelter relief. |
| Observable | PASS | Thermal notices, band readout, guide forecast. |
| Settled / durable | PASS | `thermalFactor`, realized loss persist. |
| Repeatable | PASS | Daily weather. |

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Bands | engine | every herd | `thermalBandsForDay` | heat/cold health and mortality | `advanceHerdForTick` | health | notices | none | `livestock-ration.ts#thermalBandsForDay` | source-verified |
| Heat | engine | every herd | `heatFactorForHerd` | intake loss, density/water/airflow, shelter | same | `thermalFactor` | readout | realized loss | `livestock-ration.ts#heatFactorForHerd` | source-verified |
| Pen | Night | feedlot | `penConditionGainFactor` | 0.75-1 gain from bedding/tMinC | same | bedding condition | band | realized loss | `livestock-husbandry.ts#penConditionGainFactor` | source-verified |
| Shelter | `shelter` | livestock owned | handler | `shelterKind` | mitigation | herd | notice | cost | `livestock-ration.ts#shelterThermalRelief` | source-verified |

## Findings in this stage

None specific. Cross-entity note: `thermalBandsForDay` ignores species, so cattle and poultry share the 32/35 C bands; this is documented in the layer and broiler audits (L-F07 / B-F05) and is not re-numbered because the feedlot-specific cold/mud authority is present and correctly wired.

## Positive evidence

- Heat suppresses gain and raises mortality, and the loss is realized (`HERD_ATTRITION`), not cosmetic.
- Cold/wet pens are priced through `penConditionBand` (frozen at sub-zero with wet bedding), and a paid remediation exists.
- Density in the heat factor uses the housing cap, so an overcrowded pen suffers more heat load.

## Negative evidence / gaps

- Heat bands are species-uniform (shared cross-entity gap).
- THI is not published in the pre-purchase guide (FF-F06).
