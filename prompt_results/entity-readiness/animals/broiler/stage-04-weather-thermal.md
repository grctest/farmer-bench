# Stage 4 - Weather and thermal conditions: good and bad

**Entity:** `broiler`. **Scenario:** seed `farmer-seed-12`, `realism_v1`, 300 chicks, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** Heat reaches intake, yield and mortality and is disclosed, but the thermal band authority is species-blind, so broiler heat sensitivity is not higher than cattle's (B-F05).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `shelter`, `microclimate`, `manage_water`, ventilation via airflow hours. |
| Reachable | PASS | Livestock-domain actions; water system for watering. |
| Executed | PASS | `thermalBandsForDay` -> `thermalReserveForHerd` -> `effectiveYieldMultiplier` / mortality in the tick. |
| Effective | PASS | >=32 C cuts intake; >=35 C adds mortality; humidity compounds; shelter/barn relief applied.
| Observable | PASS | Thermal notices, `HERD_ATTRITION`, herd status, `poultryFlockObservation`.
| Settled / durable | PASS | `thermalFactor` and realized loss persist.
| Repeatable | PASS | Daily seeded weather.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Bands | engine | every herd | `thermalBandsForDay` | health/mortality at 32/35 C, cold at -15/-20 C | `advanceHerdForTick` | health | notices | none | `livestock-ration.ts#thermalBandsForDay` | source-verified |
| Heat factor | engine | every herd | `heatFactorForHerd` | intake loss, density/water/airflow levers, shelter relief | same | `thermalFactor` | readout | realized loss | `livestock-ration.ts#heatFactorForHerd` | source-verified |
| Cold/wind | engine | every herd | `coldStressIndex` | wind-chill penalty cut by shelter | same | health | notice | none | `livestock-ration.ts` / `livestock-tick.ts#thermalReserveForHerd` | source-verified |
| Brooder | `microclimate` | livestock owned | husbandry handler | brooder temperature state | brooder assessment | species detail | alerts | cost | `species-husbandry.ts` brooder constants | source-verified |

## Findings in this stage

- **B-F05 (Medium)** - `thermalBandsForDay` takes no species; a broiler and a beef cow at the same temperature receive the same band and intake loss. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#b-f05).

## Positive evidence

- Heat is consequential: it reduces intake and yield and adds mortality, and the loss is realized on the ledger/notice path (`HERD_ATTRITION`).
- `buildObservation` publishes thermal/herd state early enough for the agent to shade, ventilate or water.
- Density in `heatFactorForHerd` uses the housing cap, so an overcrowded pen suffers more heat load.

## Negative evidence / gaps

- No species-specific heat sensitivity (B-F05); the broiler's feathering and poor heat tolerance are not encoded beyond the generic bands.
- Cold is the same band for all species; a cold brooder is handled by the brooder assessment rather than the thermal bands.
