# Findings and fixes — storm-outage automation farmer

Severity order: Critical / High / Medium / Low. Runtime-probe label used only where a probe was actually run.

## F-01 — High — Compound `power_outage` steps open incidents but never cut the grid

**Evidence:** `events.ts#CAMPAIGN_STEP_EVENT_IDS.power_outage = 'power_outage'` (`:277-287`, used `:376-402`), while `STORM_OUTAGE_EVENT_IDS` is `storm|derecho|hail|blizzard|winter_storm` (`events.ts:65-71`, `power-system.ts:284-290`). `reportStormGridOutage` is called only for that storm set (`events.ts:582-608`). The campaign step therefore only auto-opens a `power_outage` incident (`events.ts:552-581`) with a 12,000c/day playbook (`emergency-response.ts:77-93`).
**Fix:** include `power_outage` in both outage id sets or map the campaign step to a `storm` event; add a regression test that a campaign's outage step sets `gridUp === false`.

## F-02 — High — Profit lens is a 1-day power/NAV proxy, not continuity

**Evidence:** `lifecycle-drivers-environmental.ts#powerLens` (`:522-559`) backs id `storm-outage-automation-farmer` (`:933-939`). `scenario-library.ts#runLensCounterfactual` (`:788`) defaults `days = 1`; `runAllLensCounterfactuals` (`:830-838`) omits the argument.
**Fix:** add a 365-day `storm_continuity` driver comparing refuelled/responded vs unhandled outages on realized NAV + fuel + incident losses.

## F-03 — Medium — Two independent outage probabilities are undisclosed

**Evidence:** catalog `power_outage.annual_probability = 0.2` (`catalog/data/events/events.json:302-308`) versus `GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25` hardcoded in `events.ts:58-62,656-667`. Both can fire in one season.
**Fix:** publish a single combined probability or document the background roll as a second hazard in `get_power_status`.

## F-04 — Medium — Repeated `report_grid_outage` can silently extend an outage

**Evidence:** `power-system.ts#reportGridOutage` (`:167-196`) overwrites `outageDaysRemaining` with no `gridUp === false` guard; the tool at `operations.ts:966-992` does not pre-check.
**Fix:** return `ALREADY_OUT` with the remaining days, or take the max only when explicitly requested.

## F-05 — Low — No fuel-exhaustion notice and no last-night execution read

**Evidence:** `advancePowerNight` (`:232-281`) computes `litres = 0` when `generatorUsable` is false without emitting a distinct notice; `runNightAutomations` returns `executions` (`automation.ts:374-381`) but no registered tool publishes them.
**Fix:** emit `OUTAGE_FUEL_EXHAUSTED` with `refuel_generator`, and expose last-night executions via `get_power_status`.

## Confirmed working (not findings)

- `report_grid_outage` / `get_power_status` registered phase `*` (`operations.ts:966-1044`) with fallback schemas (`input-schema-fallbacks.json`).
- Outage bound 30 days; storm severity→1..4 days; runtime-probed `stormOutageDays('storm',1)=4`, `MAX_OUTAGE_DAYS=30`.
- Automation rules/assets skip with `power_unavailable` reasons and notices (`automation.ts:445-462,545-560,599-614`) before `advancePowerNight` (`:638`); scheduler night wiring (`scheduler/index.ts:1858`; `systems.ts:174`).
- Nightly fuel burn posts a balanced ledger entry and reduces fuel (`power-system.ts:232-281`); power restores at zero remaining days.

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
