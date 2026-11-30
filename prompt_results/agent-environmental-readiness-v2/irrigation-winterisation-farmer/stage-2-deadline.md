# Stage 2 — Deadline

Question: is the close-out window tracked and enforced?

## Design intent

`lat.md/land-water.md` sets a fixed winterisation deadline before the freeze season.

## What works (source-verified)

- `WINTERISATION_DEADLINE_DAY = 280` (`water-rights.ts:645`); `winterisationStatus` (`:677-695`) derives `overdue: !winterised && day > 280` and returns `dueDay` (`:690-691`). The stamp is per crop-year, so it resets each season.
- `burstPipeOutcome` (`:709-725`) consumes `winterised`/`overdue` and returns the fixed repair cost (`:725`).

## What is broken / missing for an AI agent

- No deadline-tracking defect remains — the window is real and visible. The published counterfactual (stage 7) does not price it, so an agent cannot be credited for meeting it in the shipped evidence.

## How to fix

Keep the deadline logic; add the priced lens described in stage 7.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: `WINTERISATION_DEADLINE_DAY = 280` (`water-rights.ts:645`); `winterisationStatus` (`:677-695`) derives `overdue: !winterised && day > 280` and returns `dueDay` (`:690-691`). The stamp is per crop-year, so it resets each season. Governing symbols re-verified in `src/`: `fieldInfrastructureServiceFactor`, `dailyWeather`, `weatherYearFor`. Leading caveat: [Medium] `servicePivot` still does not winterise and no paired priced lens exists.
