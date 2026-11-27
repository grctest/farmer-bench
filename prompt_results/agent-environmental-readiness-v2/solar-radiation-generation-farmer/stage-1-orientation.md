# Stage 1 — Orientation

Question: does the agent see panel capacity, contract terms and daily solarMj before booking revenue?

## Design intent

`lat.md/tool-catalog.md#Observation and memory` and `lat.md/tools.md#Observations` say observations ground the agent before acting; `lat.md/enterprise-economics.md#Diversified enterprises` says `get_enterprise_status` exposes the diversified layer.

## What works (exposed + reachable + functional)

- `get_enterprise_status` is registered once in `src/farmbench/tools/registry/diversification.ts:324-369` (`order 136`, domain `markets`, phase `*`), and returns `diversified.energySites` (with `acres`, `capitalCents`, `annualRevenueCents`, `capacityKw`, `performanceRatio`, `lastSettledSolarMjTotal`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`), `energyEconomics` (per-technology capital, annual revenue, `paybackYears`, `navDeltaCentsPerAcre`) and `decommissionLiabilityCents`. So panel capacity and contract terms are visible.
- `get_field_status` is registered in `src/farmbench/tools/registry/observe.ts` and exposes field `energyUse`; its fallback schema accepts `fieldId`/`field_ids` (`tools/input-schema-fallbacks.json`, key `tools.get_field_status`).
- `src/farmbench/engine/observe.ts#buildObservation` publishes `weather.solarMj` and `weather.solarAnchorGapMj` (`:904-931`, assembled `:1322`) and `diversified.energySites` counts (`:898-903`, `:1313-1321`). `solarMjToday` is also projected in `observe-views.ts:1005`.
- `src/farmbench/engine/profit-opportunities.ts:187-191` advertises `convert_field_to_energy` as an opportunity with `tool`, `label`, `requires`; `buildObservation` carries the visible-profit slice.

## What is broken / missing for an AI agent

- The observation's `diversified` block is a **count only** (`energySites: number` at `observe.ts:901`). To see capacity/payback/contract terms the agent must call `get_enterprise_status`; the compact observation does not surface a "settlement due" hint for an unconverted-but-capable field beyond the generic opportunity list (the opportunity slice is capped at four and never rotates — see `lat.md/agent-readiness.md`).
- `src/farmbench/engine/profit-opportunities.ts:321-325` labels the `sell_power_export` opportunity's enabling tool as `settle_energy_contracts`, not `sell_power_export`/`settle_power_export`. An agent following the opportunity verb would settle energy contracts rather than the export meter.
- No `solarMj` threshold, high/low-radiation flag, or "good year to convert" signal is published in observation — the raw number is present but there is no derived decision cue.

## How to fix

- Add a `diversified.energy` block to `buildObservation` with per-site `capacityKw`, `annualRevenueCents`, `conditionFactor` and `lastSettledYearIndex`, so capacity and settlement due-date are visible without a second tool call.
- Point the `sell_power_export` opportunity at the correct tool id in `profit-opportunities.ts:321-325`.
- Publish a derived `weather.solarRegime` (e.g. trailing 30-day MJ vs `AMES_ANCHOR`) so radiation is an actionable signal rather than a bare reading.
