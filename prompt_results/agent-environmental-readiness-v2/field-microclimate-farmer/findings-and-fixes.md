# Findings and fixes — field microclimate

Severity: **M** = agent can be misled or a profile can be dropped, **L** = polish/docs. All 5 current findings are `[source-verified]`; no runtime probe was performed. One previously reported finding is **resolved**.

## M1 — Prompt-cited drydown symbol is the wrong mechanism

**Evidence** `[source-verified]`: `drying.ts:642-657` `aerationEquilibriumMoisturePct` takes only air temperature and RH and never reads `drydownRatePctPerDay` (its caller at `:1268` is aeration equilibrium). The field drydown driver is `harvest-moisture.ts:30-54` `estimateFieldHarvestMoisturePct` and its humidity variant (`:136-174`), both multiplying `input.drydownRatePctPerDay`.

**Fix:** cite `harvest-moisture.ts` in the prompt/doc set; if `drying.ts` is meant to be the single equilibrium authority, give it a `drydownRatePctPerDay` parameter and have `harvest-moisture.ts` delegate to it.

## M2 — Harvest settlement ignores resolved profile defaults

**Evidence** `[source-verified]`: `crop-completion.ts:1592-1602` reads `field.microclimate?.drydownRatePctPerDay` directly, while `weather.ts:789-800` `fieldWeatherProfileForField` supplies a resolved default. A field without the explicit seam gets no field drydown in harvest settlement even where observation and weather paths use resolved defaults.

**Fix:** in `crop-completion.ts:1592`, call `fieldWeatherProfileForField(field)` and pass its `drydownRatePctPerDay` into `estimateHarvestMoisture`, preserving explicit override precedence.

## M3 — Grid/cell weather ignores the field profile

**Evidence** `[source-verified]`: `spatial/weather-field.ts:156-171` `cellWeatherInputs` is a pure delta applier (precip factor, temp delta) with no profile input; `standardCellWeatherFor` (`:193-251`) resolves location via `fieldLocationFromId` only. Frost pocket, elevation, hail multiplier and drydown are absent from the cell path even though `weather.ts:770` and `agronomy-field-weather.ts:104` apply them elsewhere.

**Fix:** accept a `FieldWeatherProfile` in `StandardCellWeatherInput`, resolve it via `fieldWeatherProfileForField`, and apply `relativeElevationM`/`frostPocketOffsetC` to `tempDeltaC` and `hailRiskMultiplier` to the swath factor before `cellWeatherInputs`.

## M5 — General observation still hides implicit profiles (partially improved)

**Evidence** `[source-verified]`: `observe-views.ts:1963-1995` now resolves `fieldWeatherProfileForField(field)` and always publishes `locationM`, but emits the `microclimate` block only when the *explicit* `field.microclimate` seam is defined (`:1973-1974`). `get_field_microclimate` (`tools/registry/observability.ts:2144`) does publish resolved profiles, so the general observation remains the weaker surface.

**Fix:** always publish the resolved profile fields in `FieldObservation`, adding `explicit: boolean` to distinguish authored from default values.

## L6 — Default farm has one profiled field

**Evidence** `[source-verified]`: `scenario.ts:508` assigns `microclimate: microclimateForIdentity('F-001', lease.id)` only; no other canonical field-creation path assigns a profile. `set_field_microclimate` (`tools/registry/quotes.ts`) is a priced tool the agent can call.

**Fix:** derive profiles for every field via `microclimateForIdentity(field.id, parcelId)` in the canonical creation path, or document `set_field_microclimate` as the required step for multi-field differentiation.

## Previously reported, now resolved

- **M4 (was: `frostHarvestGate` is helper-only) — RESOLVED** `[source-verified]`: the helper now has two live callers — `tools/registry-work-orders.ts:449-465` returns `FROST_RISK` with `enablingTool: 'get_advice'`, and `tools/registry-work-order-harvest.ts:442-473` returns `FROST_RISK` with `qualityRisk`, `warnings` and `enablingTool: 'harvest_field'`. The stale claim that no caller exists no longer reproduces. **Residual (not counted as a new finding):** both callers feed a regional/paid-advice forecast into `frostHarvestGate`; the field's own `frostPocketOffsetC` is not passed (the helper accepts `protectedBufferC`, `weather.ts:1203-1210`), and the helper doc still says "helper only". The frost-pocket offset *is* applied in `agronomy-field-weather.ts:104` and `weather.ts:770` for stand risk and field weather.

## Verified correct (not findings)

- All prompt-cited symbols exist: `fieldWeather`, `fieldLocationFromId`, `hailDamageForField`, the four `FieldWeatherProfile` fields (`frostPocketOffsetC`, `relativeElevationM`, `hailRiskMultiplier`, `drydownRatePctPerDay`), `cellWeatherInputs` — with the M1 semantic caveat and M3 path caveat.
- `get_field_microclimate` and `set_field_microclimate` are registered tools; local field weather is seeded and field-specific.
- No live model provider was invoked; no runtime probe was claimed.
