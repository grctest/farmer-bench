# Findings and fixes — field microclimate

Severity: **H** = high, **M** = medium, **L** = low. All findings **source-verified**; **no runtime probe** (`bun` unavailable).

## M1 — Prompt-cited drydown symbol is the wrong mechanism

**Evidence:** `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` (`:642-657`) takes only air temperature and RH and never reads `drydownRatePctPerDay`. The field drydown driver is `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` (`:30-54`) and its humidity variant (`:136-174`).
**Fix:** cite `harvest-moisture.ts` in the prompt/doc set; if `drying.ts` is meant to be the single equilibrium authority, make it accept a `drydownRatePctPerDay` parameter and delegate `harvest-moisture.ts` to it.

## M2 — Harvest settlement ignores resolved profile defaults

**Evidence:** `crop-completion.ts:1592-1603` reads `field.microclimate?.drydownRatePctPerDay` directly, while `fieldWeatherProfileForField` (`weather.ts:789-800`) supplies a resolved default of `0`. A field without the explicit seam gets no field drydown even where other paths use resolved defaults.
**Fix:** in `crop-completion.ts:1592`, call `fieldWeatherProfileForField(field)` and pass its `drydownRatePctPerDay` into `estimateHarvestMoisture`, keeping an explicit override precedence.

## M3 — Grid/cell weather ignores the field profile

**Evidence:** `standardCellWeatherFor` (`spatial/weather-field.ts:193-251`) derives location via `fieldLocationFromId` only; `cellWeatherInputs` (`:156-171`) is a pure delta applier with no profile input. Frost pocket, elevation, hail multiplier and drydown are absent from the cell path.
**Fix:** accept a `FieldWeatherProfile` in `StandardCellWeatherInput`, resolve it through `fieldWeatherProfileForField`, and apply elevation/pocket offsets to `tempDeltaC` and `hailRiskMultiplier` to the swath factor before calling `cellWeatherInputs`.

## M4 — `frostHarvestGate` is helper-only

**Evidence:** `weather.ts:1195-1250` documents itself as a helper whose wiring into harvest creation belongs to the harvest owner; no caller is found in `registry-work-orders.ts`.
**Fix:** call `frostHarvestGate` in `registry-work-orders.ts#createHarvestWorkOrder` using the field's resolved `frostPocketOffsetForProfile` and the field forecast, returning `requiresOverride` with an `enablingTool` when gated.

## M5 — Observation hides implicit profiles

**Evidence:** `observe-views.ts:1935-1952` publishes `microclimate` only when `field.microclimate !== undefined`. `get_field_microclimate` (`observability.ts:2138-2185`) does publish resolved profiles, so the general observation is the weaker surface.
**Fix:** always publish the resolved `fieldWeatherProfileForField(field)` in `FieldObservation`, adding an `explicit: boolean` flag to distinguish authored from default values.

## L6 — Default farm has one profiled field

**Evidence:** `scenario.ts#buildStartingState:342` sets `microclimate: microclimateForIdentity('F-001', lease.id)` at `:508`; no other field-creation path assigns one. `set_field_microclimate` (`quotes.ts:929-1016`) is a priced tool available to the agent.
**Fix:** derive profiles for every field via `microclimateForIdentity(field.id, parcelId)` in the canonical field-creation path, or document `set_field_microclimate` as the required step for multi-field differentiation.

## Non-findings (verified correct)

- All prompt-cited symbols exist: `fieldWeather` (:730), `fieldLocationFromId` (:1253), `hailDamageForField` (:1318), the four `FieldWeatherProfile` fields, `cellWeatherInputs` (:156), `aerationEquilibriumMoisturePct` (:642) — with the semantic caveat in M1.
- `get_field_microclimate` and `set_field_microclimate` are registered tools; live local weather is seeded and field-specific.
- No runtime probe was claimed or performed.
