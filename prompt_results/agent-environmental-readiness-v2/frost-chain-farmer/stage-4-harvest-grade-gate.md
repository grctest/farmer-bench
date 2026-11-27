# Stage 4 — Harvest-grade gate

**Verdict: Consequential but incomplete.** A forecast frost forces an explicit override and a graded quality risk that reaches lot value, but the gate does not apply the structural frost buffer that the planting gate and stand kill use.

## Design intent

`lat.md/weather.ts#frostHarvestGate` doc says lifting damaged crops discounts grade instead of killing a stand; `lat.md/crops#Yield and harvest` expects grade/price consequences at settlement.

## Traced caller chain

Harvest creation → `tools/registry-work-order-harvest.ts:420-478` (forecast from `dailyWeather` or sugar-beet forward forecast) → `frostHarvestGate({cropId, forecastMinC, override})` (`weather.ts#frostHarvestGate:1203-1250`) → on override, `effectData.frostQualityRisk = qualityRisk` (`:474-477`) → `crop-completion.ts:2116-2120` → `frostFactor = 1 − frostQualityRisk` in `settledValueFactor` (`:2166-2168`).

## What works (source-verified)

- `frostHarvestGate` returns `requiresOverride: true` with `qualityRisk` 0.15 (frost) or 0.4 (freeze) and a canonical warning (`weather.ts:1230-1249`); without override the harvest tool refuses with `FROST_RISK` (`registry-work-order-harvest.ts:449-472`).
- `registry-work-orders.ts:442-466` additionally refuses a harvest when a paid `paid_weather_service` advice read indicates frost, with `enablingTool: 'get_advice'`.
- The override risk is capped at 0.5 and multiplied into price (`crop-completion.ts:2116-2120,2167`), a real cash consequence.

## What is broken / missing for an AI agent (source-verified)

- Neither call site passes `protectedBufferC`: `registry-work-order-harvest.ts:442-448` and `registry-work-orders.ts:449-452` omit it even though `frostHarvestGate` accepts it (`weather.ts:1207`). A greenhouse-protected tender crop is therefore gated as if uncovered, while its stand kill is buffered (Stage 3).
- No grade label is set from frost risk: `quality.grade` and `harvestGrade` remain independent (`crop-completion.ts:2230-2244`); the frost effect is a value haircut, not a visible grade downgrade as the doc implies.
- `[runtime-probed]` Tender-condition days occur only run days 1–31 on seed `"1"`, so the gate rarely engages.

## How to fix

Pass `protectedBufferC: frostBufferC(field)` at both harvest call sites; add a `frostGrade` band to `harvestGrade` so the downgrade is visible on the lot; add a seeded band test that a protected tender harvest clears the gate while an unprotected one requires an override.
