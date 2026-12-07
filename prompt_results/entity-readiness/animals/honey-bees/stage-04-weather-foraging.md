# Stage 4 - Weather and foraging conditions

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Weather factor | `forageWeatherFactor` consumed by the daily apiary update | source-verified |
| Bloom | `apiaryBloomActive` + near-bloom 1.15 | source-verified |
| Persistence | nectar intake changes stored feed and `deriveWinterRisk`, so weather persists into yield and survival | source-verified |
| Observation | apiary briefings and forecasts through `manage_apiary_upkeep`/observation | source-verified |

## Findings

None new.
