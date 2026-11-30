# Stage 7 — Profit (storm-outage farmer)

Verdict: **Unproven** — the committed lens is a 1-day availability patch (`F-02`).

## What works

- **[C]** `docs/reference/scripted-year-baseline.json` publishes a passing storm lens row (seed 3, `deltaCents: 1570000`); the values are re-verified by `scripts/check-reference-year.ts`.
- **[S]** The engine contains the ingredients of a real continuity economics test: nightly fuel ledger postings, bounded outage days, incident playbooks and automation skip (`power-system.ts:232-281`; `events.ts:785-794`).

## What is broken / missing for an AI agent

- **[S]/[C]** `F-02`: `powerLens('storm-outage-automation-farmer', 'power availabilityFactor', 1, 0.4, ['grid-up','outage'])` (`lifecycle-drivers-environmental.ts:936-942`) runs one day (`scenario-library.ts:795`), never calls `report_grid_outage`/`refuel_generator`/`runNightAutomations`, and never books fuel or incident loss. The published NAV delta is not continuity evidence.

## Fix

Add a 365-day `storm_continuity` driver comparing prepared vs unhandled outages with real tool calls and published NAV, fuel and incident-loss deltas.

## Evidence

[C] `docs/reference/scripted-year-baseline.json` lens rows, `scripts/reference-year.ts:25`. [S] `src/farmbench/runner/lifecycle-drivers-environmental.ts:936-942`, `src/farmbench/runner/scenario-library.ts:789-840`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Unproven (`F-02`)** against current source: stage 'Profit'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_FUEL_L`, `GENERATOR_REGISTRATION_KW`, `sellAutomationAsset`. Leading caveat: [High] the profit lens is a 1-day power proxy and repeated `report_grid_outage` can silently extend an outage.
