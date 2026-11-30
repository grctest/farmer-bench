# Stage 6 — Recovery (storm-outage farmer)

Verdict: **Works with a notice gap** (`F-05`).

## What works

- **[S]** `advancePowerNight` (`power-system.ts:232-281`) restores `gridUp` when `outageDaysRemaining` reaches zero, clears `cause` (`:242-266`) and leaves fuel reduced by the litres actually burned, with a balanced ledger entry.
- **[S]** Automation is consulted before the power tick, so rules resume on the first morning the grid is up; `powerAvailable` is the single availability decision (`:155`).

## What is broken / missing for an AI agent

- **[S]** No `OUTAGE_FUEL_EXHAUSTED` notice during the dark nights (`F-05`) and no published last-night execution record, so recovery cannot be verified through the public tool surface.

## Fix

Add the exhaustion notice and last-night execution readout described in `F-05`.

## Evidence

[S] `src/farmbench/engine/power-system.ts:155,232-281`, `src/farmbench/engine/automation.ts:376-641`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works with notice gap (`F-05`)** against current source: stage 'Recovery'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_FUEL_L`, `GENERATOR_REGISTRATION_KW`, `sellAutomationAsset`. Leading caveat: [High] the profit lens is a 1-day power proxy and repeated `report_grid_outage` can silently extend an outage.
