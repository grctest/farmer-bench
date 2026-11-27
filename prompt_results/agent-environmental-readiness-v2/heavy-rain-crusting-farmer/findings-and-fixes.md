# Findings and fixes — heavy-rain crusting farmer

## Severity-ranked findings

### H-1 (High) — Population replant trigger is unreachable from a single capped crust event
**Evidence:** `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction` caps at `maximumLossPct: 35` (`:352-389`); `#REPLANT_TRIGGERS` requires corn <18,000 of 32,000 (`thresholdPlantsPerAcre`, `:396-407`) and soybean <65,000 of 135,000; `src/farmbench/engine/crop-zones.ts#cropWeatherStress` applies loss once (`stand?.crustLossPct === undefined` guard, `:1286-1289`) and computes `emergedPlants` at `:1298-1301`, then `replantTriggered` at `:1306-1315`.
**Why it blocks:** 32,000 × 0.65 = 20,800 > 18,000 and 135,000 × 0.65 = 87,750 > 65,000, so a full-rate planting can never produce `replantRecommended: true` from crusting alone. The agent's population-based decision stage is a dead end even though the helper is live.
**Fix:** In `crop-zones.ts#cropWeatherStress`, make crust loss cumulative until emergence completes (or lower `REPLANT_TRIGGERS` thresholds to ~<21k corn / <88k soybean), and keep `replantTriggered` as the single source of truth for both telemetry and `get_replant_advice`.

### H-2 (High) — Enabling tool name in the advisory is wrong
**Evidence:** `src/farmbench/tools/registry/observability.ts#getReplantAdvice` returns `enablingTool: 'plant'` (`:1317`); the registered tool is `plant_field` (`src/farmbench/tools/registry/field-work.ts:91`). Generated schema key `replant` exists (`src/farmbench/tools/input-schema-fallbacks.json`, entry `plant_field`).
**Why it blocks:** An agent that follows the published enabling tool calls a nonexistent name and stalls at the replant decision.
**Fix:** Change the literal to `plant_field` in `observability.ts:1317`; add a registry assertion that every `enablingTool` string resolves to a registered tool name.

### M-1 (Medium-High) — Crust accumulator is synthetic and diverges from the observed 48 h rain
**Evidence:** `crop-zones.ts:1279-1282` builds `crustRain48hMm = stand.crustRain48hMm * 0.875 + weather.precipMm / 4`; the live tick does record a true `rainMmLast24h/48h` on the field (`src/farmbench/engine/agronomy.ts:817`, `weather.ts#nextFieldRainAccumulator` :103-121); `get_replant_advice` reads `field.rainMmLast48h ?? stand.crustRain48hMm` (`observability.ts:1288-1292`).
**Why it blocks:** The agent reads one rain number and the engine crusts from another; a >25 mm "48 h" event is not necessarily a real 48 h sum, so the trigger cannot be planned from observation.
**Fix:** Have `cropWeatherStress` consume `field.rainMmLast48h` directly and remove the divergent `stand.crustRain48hMm` accumulator (keep it only as a documented legacy alias).

### M-2 (Medium) — Calibrated soil-temperature gate is zone-only; whole-field planting uses the legacy warn-only gate
**Evidence:** `src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate` (`:334-346`) is called only in `src/farmbench/engine/crop-zones.ts:325`; whole-field work orders use `timingSlopeForCrop(...).minSoilTempC` and a `cold_seedbed` warning (`src/farmbench/tools/registry-work-order-planting.ts:743-752`).
**Why it blocks:** The calibrated Plan-29 gate does not govern the standard 365-day planting path the agent actually uses.
**Fix:** Call `calibratedPlantingCropForCrop` / `calibratedPlantingSoilTempGate` in `createPlantingWorkOrder` and surface the calibrated window in the order result.

### M-3 (Medium) — No crust/replant counterfactual or profitable fixed seed for the lens
**Evidence:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES` (`:6-12`) omits crusting; `docs/reference/scripted-year-baseline.json:16-21` shows seed 1 unprofitable (`-470673` cents); the scripted driver makes no crust decision.
**Why it blocks:** No committed fixed-seed year proves the crust edge changes profit; the example seed cannot reward the strategy.
**Fix:** Add a `crust_replant` lens with paired careful/control opening state and publish NAV deltas on a profitable seed (2 or 3).

### L-1 (Low) — Dead legacy helper `crustingStandFactor`
**Evidence:** `src/farmbench/engine/timing-curves.ts:193-205` has no production callers (only the replacement `crustingEmergenceLossFraction` is live at `crop-zones.ts:1288`).
**Why it blocks:** Duplicate curves invite future agents to wire the wrong one.
**Fix:** Delete it, or make it a thin alias of `crustingEmergenceLossFraction` with the same units.

### L-2 (Low) — Whole-field population is not an explicit yield input at harvest
**Evidence:** `agronomy.ts:1000-1003` applies crust via `physicalQuality`; `yield.ts#populationFactor` exists but is not written from `stand.emergedPlantsPerAcre` by the crust path.
**Why it blocks:** A thin stand's final population is not independently reconciled in the yield settlement readout.
**Fix:** Multiply `yieldPotential` by `emergedPlantsPerAcre / targetPlantsPerAcre` and publish the factor in `get_field_status`.

## Resolved since the prior audit

- **Crusting helpers were dead code; now wired.** `crustingEmergenceLossFraction` and `replantTriggered` are called by `cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:1288`, `:1310`) from the live agronomy tick (`agronomy.ts:848-865`).
- **No emerged-population state; now present.** `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `crustLossPct`, `replantRecommended` are written by `withStandTelemetry` (`crop-zones.ts:1243`) and read by `get_field_status` (`observability.ts:293-297`).
- **Replant was notice-only; now settled.** `plant_field` + `replant: true` is gated/priced (`registry-work-order-planting.ts:263-296`) and cleared/rebooked in `crop-completion.ts:435-475`.
- **Rain too light for crusting; now generated from calibrated Markov/Gamma bands** (`weather.ts:228-260`, `:336-353`), with loam opening (`scenario.ts:45`).
- **No perception; now alerted.** `environmentalReadinessAlerts` emits crust/replant alerts with enabling tools (`observe-alerts.ts:810-826`).

## Recommended fix order

1. H-1 (make the population trigger reachable) — without it stage 4 has no decision.
2. H-2 (correct `enablingTool`) — cheap, unblocks tool-following agents.
3. M-1 (one shared rain accumulator) — restores perception/settlement agreement.
4. M-2 (calibrated gate on the whole-field path).
5. M-3 (counterfactual + profitable seed).
6. L-1, L-2 (cleanup and explicit yield reconciliation).
