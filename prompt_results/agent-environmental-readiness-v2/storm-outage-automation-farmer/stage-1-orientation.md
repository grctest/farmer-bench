# Stage 1 — Orientation (storm-outage farmer)

Verdict: **Works.**

## What works

- **[S]** `get_power_status` (`tools/registry/operations.ts:1001+`) publishes grid availability, generator capacity/fuel, automatic-transfer condition, low-reserve alert, whether automation has power, and the settlement day; `get_machinery_status` exposes machine condition.
- **[S]** `power-system.ts#powerAvailable:155` treats grid-up or a fuelled automatic-transfer generator as available; the power seam is validated and restored from persisted state (`:333-385`).
- **[S]** `lat.md/land-water.md#Farm utilities` documents these tools and the bounded outage contract.

## What is broken / missing for an AI agent

- **[S]** Neither of the two annual outage probabilities is published (`F-03`), and last-night automation executions are not exposed (`F-05`), so the agent cannot see how often storms are expected or what actually ran.

## Fix

Publish combined outage probability and last-night `executions` in `get_power_status`.

## Evidence

[S] `src/farmbench/tools/registry/operations.ts:974-1010`, `src/farmbench/engine/power-system.ts:155,333-385`, `lat.md/land-water.md#Farm utilities`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Orientation'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_FUEL_L`, `GENERATOR_REGISTRATION_KW`, `sellAutomationAsset`. Leading caveat: [High] the profit lens is a 1-day power proxy and repeated `report_grid_outage` can silently extend an outage.
