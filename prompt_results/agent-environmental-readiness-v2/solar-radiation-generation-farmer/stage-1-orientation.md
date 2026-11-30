# Stage 1 — Orientation (solar farmer)

Verdict: **Works.**

## What works

- **[S]** `get_field_status` and `get_enterprise_status` expose converted energy sites, `capacityKw`, `conditionFactor`, settlement due day and `lastSettledSolarMjTotal` (`tools/registry/diversification.ts:517-563`; `diversified-enterprises.ts:866-871`).
- **[S]** `observe-views.ts:1216,1241` publishes `solarMj` and `solarAnchorGapMj` from the day's `DailyWeather`, so an agent can see today's irradiation and its Ames gap.
- **[S]** `lat.md/enterprise-economics.md#Diversified enterprises` documents the public tools (`convert_field_to_energy`, `settle_energy_contracts`, `get_enterprise_status`), and `lat.md/tool-catalog.md` documents schema fallbacks.

## What is broken / missing for an AI agent

- **[S]** The status view publishes static payback/NAV figures (`diversification.ts:517-523`) that are not derived from the metered kWh it also publishes (`F-02`).
- **[S]** No regime multiplier is published alongside `solarMj` (`F-04`), so the agent cannot tell whether a high reading is weather or regime-driven.

## Fix

Publish `realizedEnergyPaybackYears`, a condition-aware NAV delta and `regimeSolarMultiplier` in the energy/weather views.

## Evidence

[S] `src/farmbench/tools/registry/diversification.ts:517-563`, `src/farmbench/engine/observe-views.ts:1216,1241`, `src/farmbench/engine/diversified-enterprises.ts:866-871`, `lat.md/enterprise-economics.md#Diversified enterprises`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Orientation'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_KW`, `GENERATOR_REGISTRATION_FUEL_L`, `solarGddModifier`. Leading caveat: [High] the profit lens is a 1-day availability proxy, payback ignores metered output and mid-season calls settle a full year.
