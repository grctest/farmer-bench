# Stage 1 — Orientation

Question: can the agent see panel capacity, contract terms and daily solarMj before acting?

## Design intent

`lat.md/enterprise-economics.md#Diversified enterprises` says a converted field is both an `EnergySite` and a `StructureState`; `lat.md/tool-catalog.md#Observation and memory` lists `get_field_status` (1.5) and `get_enterprise_status` (136) as phase-`*` reads.

## What works (source-verified)

- `src/farmbench/tools/registry/diversification.ts#get_enterprise_status` (`:488-564`) returns the full `diversified` seam, `energyEconomics` (capital/revenue/payback/NAV delta), `energyWeather` with `solarMjToday`, `settlementDays: 365`, `source: 'weatherForRunDay'` and `enablingTool: 'settle_energy_contracts'` (`:527-539`).
- Per-site `energySiteStatus` publishes `fieldId`, `technology`, `condition`, `capacityKw`, `performanceRatio`, `conditionFactor`, `contractedFloorShare` (0.4), `gridExportShare` (0.5), `settlementDueDay` and `lastSettledYearIndex` (`:540-563`). So contract terms and structure condition are visible.
- `buildObservation` (`src/farmbench/engine/observe.ts:2280`) merges `weather` (`solarMj`, `solarAnchorGapMj`), `diversified` counts (`:2553-2561`) and `infrastructure.structures` condition/cause (`observe.ts:1955-1963`). `get_observation` passes the dispatcher seed (`tools/registry/observe.ts:310-320`; `runner/dispatcher.ts:568`), so the weather view is populated.
- `get_field_status` exposes per-field `trafficabilityReason`, `tileBlowout`, `solarMjToday` fields in its observation type (`observe.ts:748-781`) and uses `field.trafficable` directly (`observe-views.ts:1911,2232`).

## What is broken / missing for an AI agent

- `energyWeather.solarMjToday` is the **current** regime-adjusted day, while settlement uses a whole-year integral; an agent cannot derive expected settled revenue from the published daily number without re-implementing `energySeasonSolarMjTotal`.
- `energyPaybackYears` shown here is the static `capital / annualRevenue` ratio (see stage 6), not realized one-year payback.

## How to fix

- Publish `settlementSolarMjSeasonToDate` and `projectedSeasonSolarMj` alongside `solarMjToday`, sourced from `energySeasonSolarMjTotal`.
- Publish a realized payback readout after settlement (see stage 6).
