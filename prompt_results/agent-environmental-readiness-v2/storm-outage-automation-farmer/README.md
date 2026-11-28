# Storm-outage automation farmer — agentic readiness audit (v2, re-run)

## Verdict

**Core outage mechanics work; compound-disaster outage steps do not cut the grid, and the profit lens remains a 1-day proxy.** `report_grid_outage` / `get_power_status` are exposed with fallback schemas, outages are bounded at 30 days, nightly fuel burn posts a real ledger entry and automation rules/assets skip during an outage. Still broken: campaign `power_outage` steps open an incident but never set `gridUp === false`; two independent outage probabilities are undisclosed; repeated reports silently extend an outage; no fuel-exhaustion notice.

Evidence labels: **source-verified**, **runtime-probed** (read-only Node TS-strip calls), **committed-artifact** (committed catalog/config values). No live provider; nothing outside this folder modified.

## Lens

Storm-driven grid outages only: do storms truly cut power and stop standing automation, or are they notices? Out of scope: crop agronomy, livestock, energy sales except where a power decision changes them.

## Key design docs (read first)

`lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/cli-and-operations.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source symbols (source-verified)

- `power-system.ts#powerAvailable` (`:155`), `#MAX_OUTAGE_DAYS = 30` (`:103`), `#reportGridOutage` (`:167-196`, no `gridUp === false` guard), `#advancePowerNight` (`:232-281`), `#reportStormGridOutage` (`:309`), `STORM_OUTAGE_EVENT_IDS` (`:284`).
- `automation.ts#runNightAutomations` skip reasons (`:445-462,545-560,599-614`).
- `weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS` (`:37`), `power_outage` steps (`:52,91,125,150`); re-exported by `weather.ts:1651`.
- `events.ts#GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25` (`:60`), `STORM_OUTAGE_EVENT_IDS` (`:66-76`), `CAMPAIGN_STEP_EVENT_IDS.power_outage` (`:293`), incident-open branch (`:568-570`), storm-outage call (`:595-597`).
- `emergency-response.ts#INCIDENT_PLAYBOOKS.power_outage` (`:77`).
- `tools/registry/operations.ts` `report_grid_outage` / `get_power_status` (`:966-1044`).
- `runner/lifecycle-drivers-environmental.ts#powerLens` (`:522`), id (`:933-939`); `scenario-library.ts:791` (`days = 1`).
- **(committed-artifact)** `catalog/data/events/events.json:302-308` `power_outage.annual_probability = 0.2`.

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Outage report](stage-2-outage-report.md) · 3. [Fuel burn](stage-3-fuel-burn.md) · 4. [Automation skip](stage-4-automation-skip.md) · 5. [Compound disaster](stage-5-compound-disaster.md) · 6. [Recovery](stage-6-recovery.md) · 7. [Profit](stage-7-profit.md)

## What works (source-verified unless labelled)

- Tools registered phase `*` with fallback schemas (`operations.ts:966-1044`).
- Outage bounded at 30 days; storm severity → 1..4 days. **Runtime-probed:** `stormOutageDays('storm',1)=4`, `MAX_OUTAGE_DAYS=30`.
- Rules/assets skip with `power_unavailable` reasons and notices before `advancePowerNight`; nightly fuel burn posts a balanced ledger entry and reduces fuel; power restores at zero remaining days.

## What is broken / missing for an AI agent

1. **High** — compound `power_outage` steps open an incident but never cut the grid (`events.ts:568-570,595-597`).
2. **High** — profit lens is a 1-day power proxy (`lifecycle-drivers-environmental.ts:933-939`; `scenario-library.ts:791`).
3. **Medium** — two outage probabilities (catalog 0.2 vs hardcoded 0.25) are undisclosed.
4. **Medium** — repeated `report_grid_outage` silently extends an outage (`power-system.ts:167-196`).
5. **Low** — no fuel-exhaustion notice and no last-night execution readout.

## Previously-reported items that no longer reproduce

None: all five prior findings still reproduce against current source.

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
