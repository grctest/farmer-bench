# Stage 2 — Planting gate

**Verdict: Functional.** The frost-tender planting gate blocks sowing with an explicit override, uses seeded weather as the only forecast authority, and applies the structural frost buffer before evaluating.

## Design intent

`lat.md/land-water#Irrigation hazards and frost` says `frostPlantingGate` requires an explicit override; `lat.md/crops#Planting timing and weather losses` grades frost losses.

## Traced caller chain

`plant_field` → `tools/registry-work-order-planting.ts:1160-1204` → `frostPlantingGate({cropId, forecastMinC, override, protectedBufferC})` (`water-rights.ts:902-954`) → refusal `FROST_RISK` with `failedStandRisk` and a warning, or effect data `frostStandFailed` on override.

## What works (source-verified)

- Tender crops are an explicit catalog (`water-rights.ts:866-874`); hardiness is −5 °C for oats/barley and +2 °C otherwise (`:883-886,924-926`).
- The tool derives `forecastMinC` from `dailyWeather(context.seed, state.clock.day).tMinC` and explicitly ignores a caller-supplied value that disagrees by >0.5 °C (`registry-work-order-planting.ts:1162-1173,1200`), so a forged forecast cannot clear a gate.
- The buffer is applied before the gate via `frostAdjustedForecastMinC(field, forecastMinC)` (`registry-work-order-planting.ts:1174-1178`, `protected-cultivation.ts:118-123`), so a covered field can plant through a mild frost.

## What is broken / missing for an AI agent (source-verified / runtime)

- `[runtime-probed]` Seed `"1"` has tender-condition days (tMin ≤ 2) only on run days 1–31, before normal planting windows; the gate rarely engages in a typical season.
- The gate uses *same-day* tMin, not a forecast of a future night after sowing, so a cold night two days after planting is not anticipated.
- The 7-crop tender list diverges from the 5-crop harvest list (Stage 1), and `PLANTING_FROST_HARDINESS_C` covers only oats/barley while other tender crops default to +2 °C.

## How to fix

Use `forecastWeatherWithConfidence` for the target night and pass a `forecastNightMinC` with p10; unify tender/hardiness tables; add a seeded band test that a tender planting on a cold day is refused and an override mutates stand risk.
