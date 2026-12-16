# Stage 5 - Pollination overlap

## What works (source-verified)

- `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor` is the shared pollination path: it sanitises non-finite weather inputs, derives forage weather with `forageWeatherFactor` and crop benefit with `pollinationFactor`, and both the flowering-stage tick and harvest completion call it, so a placed hive yields identical service at either gate.
- `effectiveHives` and `requiredHivesPerAcre` bound the service, and pollination contracts reserve colonies (`requireStandPlan`, `activePollinationContractColonyIds`).

## Gaps for an agent

- **`pollinationForWeather` (agronomy) is a dead helper**: no production caller (grep-verified) - the live path is `canonicalPollinationFactor`. It is still published as an authority, which can mislead an agent reading the docs (Medium - the prompt's caveat).
- Contract efficacy is not reported per colony-day, so the agent cannot see which day's weather cost the contract (Low).

## Fix

Delete `pollinationForageWeather` or make it delegate to `canonicalPollinationFactor`, and stop referencing it as the authority.

## Verdict

**Functional** on the live path.
