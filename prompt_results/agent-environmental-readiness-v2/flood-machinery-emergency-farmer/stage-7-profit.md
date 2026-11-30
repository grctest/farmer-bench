# Stage 7 — Profit (flood-emergency farmer)

Verdict: **Unproven** — the committed lens never opens or responds to an incident (`F-01`).

## What works

- **[C]** `docs/reference/scripted-year-baseline.json` publishes a passing flood lens row (seed 3, `deltaCents: 349952`), re-verified by `scripts/check-reference-year.ts`.
- **[S]** The engine can price flood decisions: response costs, one-shot incident loss, condition/resale write-downs and NAV haircuts (`emergency-response.ts:348+,451-505`; `infrastructure-assets.ts:1392-1500`).

## What is broken / missing for an AI agent

- **[S]/[C]** `F-01`: `machineLens('flood-machinery-emergency-farmer', 'machine condition + resale', SOUND, WORN, ['recovered','submerged'])` (`lifecycle-drivers-environmental.ts:957-963`) is a one-day condition patch (`scenario-library.ts:795`) with no flood, incident, response or multi-night progression. Its delta is identical to the cold-start and lay-up lenses, confirming a shared proxy.

## Fix

Add a 365-day `flood_response` driver with real flood triggers, `respond_to_incident` calls and published cash, condition, NAV and incident-loss deltas.

## Evidence

[C] `docs/reference/scripted-year-baseline.json` lens rows, `scripts/reference-year.ts:25`. [S] `src/farmbench/runner/lifecycle-drivers-environmental.ts:957-963`, `src/farmbench/runner/scenario-library.ts:789-840`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Unproven (`F-01`)** against current source: stage 'Profit'. Governing symbols re-verified in `src/`: `COLD_STORE_FLOOD_DAMAGE_FACTOR`, `COLD_STORE_FLOOD_PROTECTION_FACTOR`, `compoundLossFactor`, `REPLANT_SEED_UNITS`. Leading caveat: [High] the 1-day condition proxy lens, one-shot incident loss and one-night flood protection remain.
