# Outage report

## Scope

`report_grid_outage`, `MAX_OUTAGE_DAYS`; can the agent report an outage and is it bounded and modelled?

## What works

- `report_grid_outage` is exposed in `src/farmbench/tools/registry/operations.ts` (order 79, phase `*`)
  with a closed `days`/`cause`/`extend` schema (`days` 1..30).
- `reportGridOutage` in `src/farmbench/engine/power-system.ts` rejects non-integers and values outside
  `1..MAX_OUTAGE_DAYS` (`MAX_OUTAGE_DAYS = 30`), sets `gridUp: false`, stores the cause, counts
  `outageDaysRemaining`, resets the running receipt on a fresh report, and republishes the opt-in
  availability bucket.
- A second report while already down without `extend` is refused (`ALREADY_OUT` → wire code
  `PRECONDITION_FAILED`; runtime-probed). Event-driven outages come from `createEventSystem`
  (`events.ts`) for ids in `GRID_OUTAGE_EVENT_IDS` (storm family + `power_outage`), using
  `stormOutageDays` (1..4 nights, capped by `MAX_OUTAGE_DAYS`), plus the independent seeded background
  roll (`GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25`, `GRID_OUTAGE_DAYS = 3`).
- Runtime probe (seed 1): report 3 → `outageDaysRemaining: 3`; repeat without extend →
  `PRECONDITION_FAILED / ALREADY_OUT`; report 31 → dispatcher `VALIDATION_ERROR`. (`runtime-probed`)

## What is broken or missing for an AI agent

- **`extend` is caller-controlled and unbounded across the year (High F-02).** `reportGridOutage`
  caps a single call at 30 days, but `extend: true` accepts `days` again indefinitely and a new
  report is allowed the moment the prior outage ends. There is no per-year outage budget, no causal
  requirement (an active storm event or open `power_outage` incident), and the `cause` string is
  caller-supplied (unknown values are normalized to `unclassified`). Runtime probe: report 30 then
  three consecutive `{days: 30, extend: true}` calls all returned `OK` with
  `outageDaysRemaining: 30`; `power` stayed `gridUp: false` throughout.
- Because the model can manufacture outages at will, the "storm-continuity" metric can be gamed
  (or self-sabotaged) independently of weather. (`runtime-probed`)

## Fix

- In `power-system.ts#reportGridOutage` add persisted yearly counters (e.g. `outageDaysUsedYear`,
  `outageYearIndex`) and a published annual cap; refuse reports that exceed it.
- Require `extend` to be justified by an active storm event in `state.events` or an open
  `power_outage` incident; otherwise reject with `PRECONDITION_FAILED` naming the reason.
- Derive `cause` from the matching event id when one is active instead of trusting a caller string;
  keep the caller value only for manual operator simulation, and mark it `simulated: true`.
