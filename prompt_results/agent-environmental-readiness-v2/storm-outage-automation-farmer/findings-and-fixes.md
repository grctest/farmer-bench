# Findings and fixes — storm-outage automation farmer (re-run)

Severity order: Critical / High / Medium / Low. All findings re-verified this pass.

## F-01 — High — Compound `power_outage` steps open incidents but never cut the grid

**Evidence (source-verified):** `events.ts#CAMPAIGN_STEP_EVENT_IDS.power_outage = 'power_outage'` (`:293`, used `:394`); the incident-open branch maps `'power_outage'` to a `power_outage` incident (`:568-570`) with a 22,000c/day playbook (`emergency-response.ts:77-93`). But the grid-down call is gated on `STORM_OUTAGE_EVENT_IDS.has(event.eventId)` (`:595-597`), and that set is `storm|derecho|hail|blizzard|winter_storm` (`:66-76`; `power-system.ts:284-290`) — `power_outage` is absent. The campaign step therefore opens an incident without ever calling `reportStormGridOutage`.
**Fix:** include `power_outage` in both outage id sets, or map the campaign step to a `storm` event; add a regression test that a campaign's outage step sets `gridUp === false`.

## F-02 — High — Profit lens is a 1-day power/NAV proxy, not continuity

**Evidence (source-verified):** `powerLens` (`lifecycle-drivers-environmental.ts:522-559`) backs id `storm-outage-automation-farmer` (`:933-939`). `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`); `runAllLensCounterfactuals` (`:830-838`) omits it.
**Fix:** add a 365-day `storm_continuity` driver comparing refuelled/responded vs unhandled outages on realized NAV, fuel and incident losses.

## F-03 — Medium — Two independent outage probabilities are undisclosed

**Evidence (source-verified):** `events.ts#GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25` (`:60`, rolled `:656-667`) vs **(committed-artifact)** catalog `power_outage.annual_probability = 0.2` (`events.json:302-308`). Both can fire in one season.
**Fix:** publish a single combined probability or disclose the background roll as a second hazard in `get_power_status`.

## F-04 — Medium — Repeated `report_grid_outage` can silently extend an outage

**Evidence (source-verified):** `power-system.ts#reportGridOutage` (`:167-196`) overwrites `outageDaysRemaining` with no `gridUp === false` guard; the tool (`operations.ts:966-992`) does not pre-check.
**Fix:** return `ALREADY_OUT` with remaining days, or take the max only when explicitly requested.

## F-05 — Low — No fuel-exhaustion notice and no last-night execution read

**Evidence (source-verified):** `advancePowerNight` (`:232-281`) computes `litres = 0` when `generatorUsable` is false (`:241-245`) without a distinct notice; `runNightAutomations` returns `executions` (`automation.ts:374-381`) but no tool publishes them.
**Fix:** emit `OUTAGE_FUEL_EXHAUSTED` with `refuel_generator`, and expose last-night executions via `get_power_status`.

## Confirmed working (not findings)

- Tools registered phase `*` with fallback schemas (source-verified).
- Outage bound 30 days; storm severity → 1..4 days (**runtime-probed**: `stormOutageDays('storm',1)=4`, `MAX=30`).
- Rules/assets skip with `power_unavailable` reasons before `advancePowerNight` (source-verified).
- Nightly fuel burn posts a balanced ledger entry and reduces fuel; power restores at zero remaining days (source-verified).

## Previously-reported items that no longer reproduce

None; all five prior findings still reproduce.

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
