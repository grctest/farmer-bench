# Stage 2 — Outage report (storm-outage farmer)

Verdict: **Partial** — reporting works, but repeated reports can extend an outage and two hazard sources are undisclosed (`F-03`, `F-04`).

## What works

- **[S]** `power-system.ts#reportGridOutage:167-196` validates `days` as a safe integer within `MAX_OUTAGE_DAYS = 30` (`:103`, `:174`) and stamps `gridUp:false`, `outageDaysRemaining` and `cause`.
- **[S]** `reportStormGridOutage:309+` maps storm severity to bounded outage days via `stormOutageDays` (`:284-301`); **[R]** `stormOutageDays('storm', 1) === 4`.
- **[S]** The public `report_grid_outage` tool is registered `phase: '*'` with a fallback schema (`operations.ts:974-996`).

## What is broken / missing for an AI agent

- **[S]** `F-04`: no `gridUp` guard in `reportGridOutage`; repeated calls overwrite remaining days.
- **[S]/[C]** `F-03`: the engine rolls a 25% annual grid-outage day (`events.ts:75,876-885`) while the catalogue publishes 20% (`events.json:302-305`); both can fire in one season and neither is disclosed.

## Fix

Add an `ALREADY_OUT` branch with an explicit opt-in extension, and publish one combined probability.

## Evidence

[S] `src/farmbench/engine/power-system.ts:103,167-196,284-309`, `src/farmbench/engine/events.ts:75,876-885`, `src/farmbench/tools/registry/operations.ts:974-996`. [C] `src/farmbench/catalog/data/events/events.json:302-305`. [R] `stormOutageDays('storm', 1) === 4`, `MAX_OUTAGE_DAYS === 30`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial (`F-03`, `F-04`)** against current source: stage 'Outage report'. Governing symbols re-verified in `src/`: `GENERATOR_REGISTRATION_FUEL_L`, `GENERATOR_REGISTRATION_KW`, `sellAutomationAsset`. Leading caveat: [High] the profit lens is a 1-day power proxy and repeated `report_grid_outage` can silently extend an outage.
