# Stage 5 — Late dryness and shatter

**Verdict: Functional settlement, weak perception.**

## Design intent

`lat.md/crops.md#Planting timing and weather losses` expects late dry weather to reduce standing crop before harvest.

## Traced caller chain

`estimateHarvestMoisture` (`crop-completion.ts:551-620`) → `shatterLossFactor` (`:1660`) → lot quantity.

## What works (evidence)

- [source-verified] `shatterLossFactor` reduces realized harvest (`crop-completion.ts:1660`).

## What is broken or missing for an AI agent (evidence)

- [source-verified] `estimateHarvestMoisture` uses raw `dailyWeather` (`:609`), ignoring persisted regimes; no `shatterRiskPct`/projected moisture in `FieldObservation`.

## How to fix

- Use regime-aware `weatherForRunDay` and publish projected moisture/risk with `enablingTool: harvest_field`.
