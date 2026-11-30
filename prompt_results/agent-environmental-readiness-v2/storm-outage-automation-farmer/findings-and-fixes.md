# Findings and fixes — storm-outage automation farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** The campaign power-outage step now cuts the grid; bounded outages and ledger fuel burn remain live. Four findings remain (1 high, 2 medium, 1 low): the profit lens is a 1-day power proxy, outage probabilities are undisclosed, and repeated reports can silently extend an outage.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F-02 | HIGH | Profit lens is a 1-day power/NAV proxy, not continuity | `[source-verified]` + `[committed-artifact]` | `runner/lifecycle-drivers-environmental.ts:936-942`; `scenario-library.ts:795` |
| F-03 | MEDIUM | Two independent outage probabilities are undisclosed | `[source-verified]` + `[committed-artifact]` | `engine/events.ts#GRID_OUTAGE_ANNUAL_PROBABILITY`; catalog `events.json` |
| F-04 | MEDIUM | Repeated `report_grid_outage` can silently extend an outage | `[source-verified]` | `engine/power-system.ts#reportGridOutage`; `tools/registry/operations.ts` |
| F-05 | LOW | No fuel-exhaustion notice and no last-night execution read | `[source-verified]` | `engine/power-system.ts#advancePowerNight`; `engine/automation.ts#runNightAutomations` |

### F-02 — HIGH — 1-day proxy, not continuity

`powerLens` backs id `storm-outage-automation-farmer` with a static availability factor and no `horizonDays`; the committed row is a 1-day NAV proxy.
**Fix:** add a 365-day `storm_continuity` driver comparing refuelled/responded vs unhandled outages on realized NAV, fuel spend and incident losses.
**Regression scenarios:** positive — a responded fleet loses less NAV over a storm season; negative — only a static availability factor is compared.

### F-03 — MEDIUM — Two outage probabilities

`GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25` (rolled once per year) and catalog `power_outage.annual_probability = 0.2` (normal event roll) can both fire in one season and both reach `reportGridOutage`, but `get_power_status` publishes neither.
**Fix:** publish one combined annual outage probability, or disclose the background roll as a second named hazard with its own cause code.
**Regression scenarios:** positive — the agent sees the true combined hazard; negative — it plans against only one roll.

### F-04 — MEDIUM — Outage extension by repeated reports

`reportGridOutage` overwrites `outageDaysRemaining: days` with no `gridUp === false` guard and no max against existing remaining days; the public tool does not pre-check state. A repeated call can reset or extend an outage indefinitely within the 30-day per-call bound.
**Fix:** return `ALREADY_OUT` with remaining days when already down, or take the maximum only with an explicit `extend: true`.
**Regression scenarios:** positive — a repeat while down is rejected; negative — the outage clock resets on every call.

### F-05 — LOW — No exhaustion notice or execution read

`advancePowerNight` zeroes litres when the generator is unusable without a distinct `OUTAGE_FUEL_EXHAUSTED` notice, and no tool publishes the last-night execution set.
**Fix:** emit `OUTAGE_FUEL_EXHAUSTED` with `enablingTool: 'refuel_generator'`, and expose last-night `executions` through `get_power_status`.
**Regression scenarios:** positive — the agent is told the generator ran dry and how to refuel; negative — fuel silently hits zero.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| F-01 — campaign outage step never cut the grid | RESOLVED `[source-verified]` | `GRID_OUTAGE_EVENT_IDS` includes `power_outage` (`events.ts:282-285`) and the grid-down loop uses it with a `reportGridOutage` fallback (`events.ts:843`) |

## Evidence chain (no fix needed)

`report_grid_outage`/`get_power_status` registered `phase: '*'` with fallback schemas; outage bounded at `MAX_OUTAGE_DAYS = 30`; storm severity maps to 1–4 days; standing rules/assets skip with `power_unavailable`; nightly fuel burn posts a balanced ledger and power restores at zero; the compound campaign step both opens an incident and cuts the grid. No live provider or full suite was run.
