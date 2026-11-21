# Stage 5 — Early threats (crusting, frost kill, population-based replant)

## Intended behavior

`lat.md/weather#Field weather` and `#Climate regimes` describe seeded daily weather and hazard campaigns; `lat.md/crops#Planting timing and weather losses` says stage-specific factors price crusting, frost-kill, and population replant triggers, with the calibrated Plan 29 helpers in `src/farmbench/engine/timing-curves.ts`. The persona expects heavy rain to crust loam/clay-loam stands, frost to kill tender tissue, and a genuinely thin stand to trigger a replant decision while the season can still finish.

## What works now (probe-confirmed)

- Frost kill is live: the nightly agronomy pass calls `frostKillFactor` on emerged/vegetative stands and marks them `failed` with `deathCause: 'frost'` when the factor reaches zero (`src/farmbench/engine/agronomy.ts:886-914`, `src/farmbench/engine/timing-curves.ts#frostKillFactor`, `:207-219`). A failed stand then unlocks the replant path.
- A forecast-frost gate exists for five tender crops: `frostPlantingGate` returns `requiresOverride: true` and `FROST_RISK` for `pumpkin`, `dry_bean`, `potato`, `corn_early`, `sugar_beet` when forecast min ≤ 2 C (`src/farmbench/engine/water-rights.ts#frostPlantingGate`, `:618-685`). Bounded frost protection also exists via `frostProtectionOutcome` (`water-rights.ts:688-698`, `water-operations.ts:175`).
- Replant settlement is real once a stand is failed: a `replant: true` order on a failed stand resettles a new stand, while a plain re-plant returns `REPLANT_REQUIRED` with `replantEconomics` (`src/farmbench/tools/registry-work-order-planting.ts:119-156`, `crop-completion.ts:389-390`).

## What is broken or missing now

1. **Crusting emergence loss is dead code (NEW, High — SB-02).** Both the legacy `crustingStandFactor` (`src/farmbench/engine/timing-curves.ts:192-204`) and the calibrated `crustingEmergenceLossFraction` (`:358-385`) are defined but have **no live engine or tool caller** in `src/` (only unit tests/validity helpers). Heavy rain over 25 mm within 48 h never thins an emerged loam/clay-loam stand; the persona's crusting edge is inert. Fix: call `crustingEmergenceLossFraction` in the nightly agronomy pass for stands in `emergence`, using seeded 48-hour rainfall and `field.soil.texture`, and fold the loss into `physicalQuality`/stand thinning.
2. **Population-based replant trigger is dead code (NEW, High — SB-03).** `replantTriggered` (`timing-curves.ts:406-423`) has no live caller; `REPLANT_REQUIRED` only fires after `stage === 'failed'`. Probe: a half-seed corn stand (`populationFactor: 0.5`, `yieldPotentialPerAcre: 39.77`) persisted 15 days with no notice, no alert, and no replant advice. Fix: in the night pass and `buildObservation`, call `replantTriggered` for corn/soybean stands using stand population and planting day, and emit an observation alert naming the replant path.
3. **Frost override is notice-only (NEW, Medium-High — SB-05).** On override, `plant_field` writes `frostRiskFlag: true` to the field (`registry-work-order-planting.ts:739-748`) and returns `failedStandRisk` from the gate (`:711`), but no code reads `frostRiskFlag` and the risk number is never rolled. Overriding into a freeze has no modeled consequence beyond the generic nightly frost kill. Fix: consume the flag at the first emergence night to roll a bounded failed-stand probability, or remove the dead flag.
4. **Gate scope and input trust (NEW, Medium — SB-08).** Corn (the default crop in the probes) is not in `FROST_TENDER_CROPS`, so a `forecastMinC: -1` corn order was accepted without a gate; `forecastMinC` is a caller-supplied argument that can override the seeded forecast (`registry-work-order-planting.ts:685-697`). Fix: seed `forecastMinC` from `dailyWeather` when absent and ignore caller-supplied values unless a documented `forecastSource` is set.

## Exact fixes

- `src/farmbench/engine/agronomy.ts` night pass (near `:886-950`): add `crustingEmergenceLossFraction(rainMmWithin48h, field.soil.texture)` for `emergence`-stage stands and apply it to `physicalQuality`.
- `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/agronomy.ts`: call `replantTriggered('corn'|'soybean', plantsPerAcre, plantingDay)` and surface a `thin_stand_replant` alert with an enabling tool.
- `src/farmbench/engine/crop-completion.ts`: read `frostRiskFlag` at emergence and roll `failedStandRisk`; delete the flag if no such mechanic is intended.
- `src/farmbench/engine/water-rights.ts#frostPlantingGate` plus `registry-work-order-planting.ts:685-697`: seed the forecast and stop trusting caller-supplied weather.
