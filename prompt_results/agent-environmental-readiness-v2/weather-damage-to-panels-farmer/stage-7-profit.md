# Stage 7 — Profit (panel-damage farmer)

Verdict: **Unproven** — the committed lens never damages or repairs a structure (`F-01`).

## What works

- **[C]** `docs/reference/scripted-year-baseline.json` publishes seeds 1–3 over 365 days and a passing panel lens row (seed 3, `deltaCents: 1195000`); `scripts/check-reference-year.ts` re-verifies committed values.
- **[S]** The engine can price survival: structure damage changes condition, NAV and settled energy revenue (`diversified-enterprises.ts:796-801`; `scoring.ts:285-347`).

## What is broken / missing for an AI agent

- **[S]/[C]** `F-01`: the panel lens is `powerLens('weather-damage-to-panels-farmer', 'power availabilityFactor', 1, 0.55, ['intact','damaged'])` (`lifecycle-drivers-environmental.ts:929-935`). It runs one day (`scenario-library.ts:795`) and patches availability/lot values; the "damaged" arm never registers a hail/derecho event or lowers a structure's condition. Repair cost and avoided loss are not compared.

## Fix

Add a 365-day `panel_resilience` driver with real extreme registration, repair/protect tool calls, and published NAV + energy-cash deltas per seed.

## Evidence

[C] `docs/reference/scripted-year-baseline.json` lens rows, `scripts/reference-year.ts:25`. [S] `src/farmbench/runner/lifecycle-drivers-environmental.ts:929-935`, `src/farmbench/runner/scenario-library.ts:789-840`, `src/farmbench/engine/scoring.ts:285-347`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Unproven (`F-01`)** against current source: stage 'Profit'. Governing symbols re-verified in `src/`: `COLD_STORE_FLOOD_DAMAGE_FACTOR`, `COLD_STORE_FLOOD_PROTECTION_FACTOR`, `fieldInfrastructureServiceFactor`. Leading caveat: [High] the hail swath reaches crops but not panels, and fire damage still bypasses the canonical resale write.
