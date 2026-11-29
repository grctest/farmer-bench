# Findings and fixes — field microclimate

Severity: **M** = agent misled or profile dropped, **L** = citation/polish. Labels: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**. All stale findings re-checked; one previously reported item is resolved.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| M1 | Medium | Prompt-cited drydown symbol is the wrong mechanism | OPEN | 5 |
| M2 | Medium | Harvest settlement reads only the explicit drydown seam | OPEN | 5,6 |
| M3 | Medium | Grid/cell weather ignores the field profile | OPEN | 2,4,7 |
| M5 | Medium | General observation hides implicit profiles | OPEN | 1,6 |
| L6 | Low | Default farm has one profiled field | OPEN | 1,6,7 |

## M1 — Wrong drydown authority (OPEN)

- **Evidence [source-verified]:** `drying.ts:642-657` takes only temperature/RH; the drydown driver is `harvest-moisture.ts:30-54,136-174`.
- **Fix:** cite `harvest-moisture.ts`, or add the rate parameter to `drying.ts` and delegate.

## M2 — Explicit-only drydown at settlement (OPEN)

- **Evidence [source-verified]:** `crop-completion-harvest.ts:466-481` passes `field.microclimate?.drydownRatePctPerDay`; `fieldWeatherProfileForField` supplies a resolved default of 0 (`weather.ts:810`).
- **Fix:** call `fieldWeatherProfileForField(field)` in settlement and pass its rate, preserving explicit override precedence.

## M3 — Cell path ignores profile (OPEN)

- **Evidence [source-verified]:** `spatial/weather-field.ts:156-171` `cellWeatherInputs` has no profile; `standardCellWeatherFor:193-251` resolves only `fieldLocationFromId` (`:224`).
- **Fix:** accept `FieldWeatherProfile`, apply elevation/frost to `tempDeltaC` and hail multiplier to the swath factor.

## M5 — Observation hides implicit profiles (OPEN)

- **Evidence [source-verified]:** `observe-views.ts:1693-1721` publishes `locationM` always but `microclimate` only when the explicit seam exists; `get_field_microclimate` (`observability.ts:2144`) publishes resolved profiles.
- **Fix:** always publish resolved fields with `explicit: boolean`.

## L6 — One profiled field (OPEN)

- **Evidence [source-verified]:** `scenario.ts:528` assigns `microclimateForIdentity('F-001', lease.id)` only; `set_field_microclimate` (`registry/quotes.ts`) is a priced tool.
- **Fix:** derive profiles for every canonical field or document the paid tool as required.

## Now resolved

- **M4 (stale: `frostHarvestGate` is helper-only) — RESOLVED.** Two live callers: `tools/registry-work-orders.ts:449-465` and `tools/registry-work-order-harvest.ts:442-473`, each returning `FROST_RISK` with an enabling tool. Residual: neither caller passes the field's own `frostPocketOffsetC` as `protectedBufferC` (`weather.ts:1217+`), but the offset still drives stand risk via `agronomy-field-weather.ts:104`. No longer counted.

## Verified correct (not findings)

- `fieldWeather`, `fieldLocationFromId`, `hailDamageForField`, all four `FieldWeatherProfile` fields and `cellWeatherInputs` exist; local field weather is seeded and field-specific; `get_field_microclimate`/`set_field_microclimate` are registered.

## Fix order

1. M2 + M3, 2. M5 + L6, 3. M1 (citation).
