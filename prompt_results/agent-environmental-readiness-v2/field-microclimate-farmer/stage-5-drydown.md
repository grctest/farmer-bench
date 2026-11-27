# Stage 5 — Drydown

**Question:** does drydown rate change how fast a field's grain moisture falls toward equilibrium after rain?

## Source-verified mechanics — and symbol correction

- **Prompt-cited `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` exists** (`:642-657`) but takes only `(airTemperatureC, relativeHumidityPct)`; it estimates an equilibrium moisture for **aeration air** and never reads `drydownRatePctPerDay`. It is not the standing-crop drydown driver. **This is a finding, not a broken symbol.**
- The live field drydown path is `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` (`:30-54`): each weather day applies `drydownRatePctPerDay × temperatureFactor × vpdFactor`, where rain sets `vpdFactor = 0` and re-adds moisture up to a 35% ceiling. The humidity-aware variant at `:136-174` uses VPD from RH, capped at 1.5.
- `src/farmbench/engine/crop-completion.ts:1592-1603` reads `field.microclimate?.drydownRatePctPerDay` and passes it into `estimateHarvestMoisture` at harvest settlement; the settled moisture then prices the lot (`crop-completion.ts:1611-1640`).
- `set_field_microclimate` bounds the rate to 0..10 %/day (`quotes.ts:979-987`) and `get_field_microclimate` reports it.

## Gaps / broken

- Harvest settlement reads the **explicit** `field.microclimate` seam, not `fieldWeatherProfileForField`'s resolved default (which is 0). Fields without an explicit profile therefore get no field-specific drydown, even though other field-weather paths use resolved defaults.
- `calibrated-weather.ts` publishes `CALIBRATED_DRYDOWN` / `calibratedDrydownRatePctPerDay` (`:397-425`), but the field-specific rate is agent-authored rather than derived from the field location profile unless `scenario.ts` seeded it.

**Verdict:** drydown is real and consequential, but the cited symbol governs a different mechanism and the harvest path requires an explicit seam. **Runtime-probed: none.**
