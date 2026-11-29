# Findings and fixes — storm-outage automation farmer (re-run)

Severity order High → Medium → Low. All findings re-verified against current source this pass. Evidence: **[S]** source-verified, **[R]** runtime-probed, **[C]** committed-artifact.

## F-02 — High — Profit lens is a 1-day power/NAV proxy, not continuity

**[S]** `runner/lifecycle-drivers-environmental.ts#powerLens:525-559` backs id `storm-outage-automation-farmer` at `:936-942` with `availabilityFactor` 1 vs 0.4 and arms `['grid-up','outage']`; it runs through `scenario-library.ts#runLensCounterfactual:789-829`, whose horizon is `days ?? spec.horizonDays ?? 1` (`:795`). The spec defines no `horizonDays` and `runAllLensCounterfactuals:832-840` passes none. **[C]** committed lens row in `docs/reference/scripted-year-baseline.json` (seed 3, `deltaCents: 1570000`).

**Fix:** add a 365-day `storm_continuity` driver comparing refuelled/responded versus unhandled outages on realised NAV, fuel spend and incident losses.

## F-03 — Medium — Two independent outage probabilities are undisclosed

**[S]** `events.ts#GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25` (`:75`), rolled once per year on day `outageDay` (`:876-885`). **[C]** Catalogue `events.json:302-305` gives `power_outage.annual_probability = 0.2`, staged through the normal event roll. Both can fire in one season and both reach `reportGridOutage`, but `get_power_status` publishes neither probability.

**Fix:** publish a single combined annual outage probability in `get_power_status`, or disclose the background roll as a second named hazard with its own cause code.

## F-04 — Medium — Repeated `report_grid_outage` can silently extend an outage

**[S]** `power-system.ts#reportGridOutage:167-196` overwrites `outageDaysRemaining: days` with no `gridUp === false` guard and no maximum against the existing remaining days; the public tool (`tools/registry/operations.ts:974-996`) does not pre-check current state. A repeated call can reset or extend an outage indefinitely within the 30-day per-call bound.

**Fix:** return `ALREADY_OUT` with remaining days when the grid is already down, or take the maximum only when an explicit `extend: true` argument is supplied.

## F-05 — Low — No fuel-exhaustion notice and no last-night execution read

**[S]** `power-system.ts#advancePowerNight:232-281` sets `litres = 0` when `generatorUsable(state)` is false (`:241-245`) without a distinct `OUTAGE_FUEL_EXHAUSTED` notice. **[S]** `automation.ts#runNightAutomations:376-641` returns `executions`, but no tool publishes the last-night execution set (`get_power_status` at `operations.ts:1001+`).

**Fix:** emit `OUTAGE_FUEL_EXHAUSTED` with `enablingTool: 'refuel_generator'`, and expose last-night `executions` through `get_power_status`.

## Confirmed working (not findings)

- `report_grid_outage` and `get_power_status` are registered `phase: '*'` with fallback schemas — **[S]** `operations.ts:974-1010`.
- Outage is bounded at `MAX_OUTAGE_DAYS = 30` (`power-system.ts:103`); storm severity maps to 1–4 days — **[R]** `stormOutageDays('storm', 1) === 4`.
- Standing rules/assets skip with `power_unavailable` reasons before `advancePowerNight` — **[S]** `automation.ts` rule gating.
- Nightly fuel burn posts a balanced ledger entry and reduces fuel; power restores when remaining days hit zero — **[S]** `power-system.ts:243-280`.
- Compound `power_outage` campaign step both opens an incident and cuts the grid — **[S]** `events.ts:255-259,752-758,785-794`.

## Previously-reported items that no longer reproduce

- **F-01 (High) campaign outage step never cut the grid — RESOLVED.** `GRID_OUTAGE_EVENT_IDS` now includes `power_outage` (`events.ts:255-259`) and the grid-down loop uses it with a `reportGridOutage` fallback (`:785-794`). No incident-only dead end remains.

## Recommended fix order

F-02 → F-03 → F-04 → F-05.
