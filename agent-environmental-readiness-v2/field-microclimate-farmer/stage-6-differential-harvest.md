# Stage 6 — Differential harvest (field-microclimate farmer)

**Stage question:** can the agent sequence fields differently and see yield and moisture settle accordingly?

Verdict: **Harvest settlement is real; field differentiation is not.** Multiple fields settle yield/moisture through a single path, but with neutral profiles the sequencing choice has no microclimate-driven payoff.

## What works

- Harvest settlement derives biological yield from `yieldPotentialPerAcre × cumulativeQuality` (`src/farmbench/engine/crop-completion.ts:813-816`) and moisture from `estimateHarvestMoisture` (`:827-833`), then grades/discounts and creates lots via `harvestToInventory` (`src/farmbench/engine/harvest.ts`, `lat.md/crops#Yield and harvest`). `moistureDiscountCents` prices wet grain, and lots retain grade/moisture into `sell_spot`.
- Field-specific `hailDamagePct`, `floweringHotDays`, `waterStressKyStage`, `etDeficitFactor`, `crustLossPct`, `emergedPlantsPerAcre` and `replantRecommended` are exposed in `FieldObservation` (`src/farmbench/engine/observe.ts:167-176`), so differential *state* is visible if present.
- Work orders are the capacity-bounded harvest path (`lat.md/scheduler#Work orders`), so an agent can sequence fields via the public surface.

## What is broken / missing

1. **No field-specific inputs to differentiate (Critical).** Because profiles are never populated (Stages 1–5), two identically cropped fields receive the same per-field weather apart from ±1 °C id noise, the same hail intensity (floored to regional), and the same drydown rate; sequencing them yields no microclimate profit.
2. **No harvest-side profile echo (Medium-High).** `get_field_microclimate` reports *today's* local weather, but there is no tool returning a field's **realized season** weather/moisture trajectory or predicted harvest moisture, so the agent cannot plan harvest order from profile differences.
3. **No enabling guidance (Medium).** `buildObservation` surfaces `microclimate` only when an explicit profile exists (`observe-views.ts:1247-1264`), so there is no alert telling the agent that a slow-drydown or frost-pocket field should be harvested differently.

## How to fix

- Populate profiles (Stage 1) and fix the hail/drydown paths (Stages 4–5) so per-field yield/moisture genuinely diverge.
- Add a `get_field_harvest_outlook` tool returning predicted moisture/grade per field from `estimateCalibratedHarvestMoisturePct` with field-resolved weather.
- Emit a `microclimateHarvestAlerts()` entry with `enablingTool: 'get_field_microclimate'`.

Cross-refs: [[lat.md/crops#Yield and harvest]], [[lat.md/scheduler#Work orders]], [[lat.md/tool-catalog#Observation and memory]].
