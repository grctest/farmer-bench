# Stage 2 — Deadline

**Question:** is the close-out window tracked and enforced (`WINTERISATION_DEADLINE_DAY`, `winterisationStatus`)?

## What works

- `WINTERISATION_DEADLINE_DAY = 280` (`src/farmbench/engine/water-rights.ts:561`) is a real year-scoped deadline (run day 280 ≈ 5 December under the March-first calendar, `lat.md/simulation.md#Absolute day and horizons`).
- `winterisationStatus` (`:582-598`) returns `{ winterised, overdue: !winterised && day > 280, dueDay: 280 }` from persisted `winterisedYearIndex`/`winterisedDay`; the year scoping means a prior-year close-out does not count.
- It is called in the live paths: `agronomy-field-weather.ts:168-178` (cold-snap check), `registry-work-orders.ts:1341-1350` (close-out tool), `observe-views.ts:1123-1132` (observation), and `observe-alerts.ts:789` (alerts).
- `hasIrrigationSystem` gating is invariant-checked, so the deadline applies only where a system exists.

## What is broken / missing for an agent

- The deadline is a hard-coded constant, not catalog-driven or climate-aware; a warm autumn still produces the same day-280 cutoff. For an agent planning around a specific freeze forecast, the deadline and the actual `freezeRiskTonight` (`observe-views.ts:1136`) can disagree.
- `overdue` flips only after day 280; there is no "window closing soon" status before then beyond the aggregate observation.

## How to fix

Keep day 280 as the compliance deadline but add a climate-aware `forecastFirstFreezeDay` field and a `daysUntilDeadline` field to the per-field status, and warn from day 270 with `enablingTool: 'winterise_irrigation'`.

**Docs:** `lat.md/land-water.md#Irrigation hazards and frost`, `lat.md/simulation.md#Absolute day and horizons`.
