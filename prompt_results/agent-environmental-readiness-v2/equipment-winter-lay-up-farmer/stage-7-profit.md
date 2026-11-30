# Stage 7 — Profit (winter-lay-up farmer)

Verdict: **Unproven** — the committed lens patches condition and never stores a machine (`F-01`).

## What works

- **[C]** `docs/reference/scripted-year-baseline.json` publishes a passing lay-up lens row (seed 3, `deltaCents: 349952`); values are re-checked by `scripts/check-reference-year.ts`.
- **[S]** The engine can price the decision: 8,500-cent posting, condition/resale preservation, six-night exposure loss (`machinery-system.ts:1496,1688-1746`).

## What is broken / missing for an AI agent

- **[S]/[C]** `F-01`: `machineLens('equipment-winter-lay-up-farmer', 'machine condition + resale', SOUND, WORN, ['stored','exposed'])` (`lifecycle-drivers-environmental.ts:950-956`) is a one-day condition patch (`scenario-library.ts:795`) — no `lay_up_machine` call, no freeze, no cost posting. The row is byte-identical to the cold-start and flood lenses, confirming it is a shared proxy.

## Fix

Add a 365-day `winter_lay_up` driver that calls `lay_up_machine` on the careful arm, lets both arms reach freezing nights, and publishes condition, resale, posted cost and NAV deltas.

## Evidence

[C] `docs/reference/scripted-year-baseline.json` lens rows, `scripts/reference-year.ts:25`. [S] `src/farmbench/runner/lifecycle-drivers-environmental.ts:950-956`, `src/farmbench/runner/scenario-library.ts:789-840`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Unproven (`F-01`)** against current source: stage 'Profit'. Governing symbols re-verified in `src/`: `COLD_WEAR_MULTIPLIER`, `sellAutomationAsset`, `workWindowGateForOrder`. Leading caveat: [High] `applyMachineLayUp` is still private and the six-night cold-loss cap remains.
