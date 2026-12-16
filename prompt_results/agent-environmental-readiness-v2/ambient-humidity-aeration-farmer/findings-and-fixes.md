# Findings and fixes — ambient-humidity aeration

Verdict **READY-WITH-GAPS**: weather-derived aeration is live and priced, but heat damage is unreachable and rewetting is free.

## F1 [Medium] Heat-damage dockage is unreachable

- **Where:** `src/farmbench/engine/drying.ts#effectiveDryingAirTempC` reads `state.dryer.airTemperatureC`; no writer exists (only readers at `automation-effects.ts:834`, `drying.ts:1920`).
- **Why:** the fallback is exactly `MAX_DRYING_AIR_TEMP_C`, where `heatDamageShare` is zero; the dry-bean 35 C ceiling can never bind.
- **Fix:** add `manage_storage action=set_drying_temp` writing a validated setpoint, and default to the crop ceiling.
- **Evidence:** source-verified (no writer) + committed-artifact (prompt note).

## F2 [Medium] `aerateGrainLot` trusts caller air at the engine boundary

- **Where:** `src/farmbench/engine/drying.ts#aerateGrainLot` accepts `airTemperatureC`/`relativeHumidityPct`/`fanCostCentsPerHour`/`exchangeRatePerHour`.
- **Why:** the tool derives air from weather and clamps the exchange rate, but any direct engine caller (or future tool) can pass favourable air and a cheap fan. The prompt's caveat is confirmed.
- **Fix:** resolve air and fan cost from state inside the engine helper, or require a provenance token from `storageWeather`.
- **Evidence:** source-verified.

## F3 [Medium] Aeration can rewet grain for free

- **Where:** `aerateGrainLot` quantity branch (only shrinks when moisture falls).
- **Why:** raising moisture leaves quantity/value unchanged, so the bin gains water mass without a ledger or shrink, and spoilage risk rises.
- **Fix:** adjust quantity symmetrically on rewet, or refuse when `moisturePct > lot.moisturePct`.
- **Evidence:** source-verified.

## F4 [Medium] One linear EMC formula for every crop

- **Where:** `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct`.
- **Fix:** use the catalog grain-handling equilibrium bands per crop.
- **Evidence:** source-verified.

## F5 [Medium] No paired aeration lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add `grain_aerated`/`grain_not_aerated` with a damp opening lot and a NAV metric, then regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## Verified working

- **source-verified** `relativeHumidityForDay` derives RH from seeded daily weather.
- **source-verified** the aeration tool derives air from weather and echoes caller overrides as ignored.
- **source-verified** EMC and the exponential moisture approach are bounded and engine-rate-capped.
- **source-verified** fan cost and dryer fuel post balanced ledger entries, and lot moisture copies move together.
