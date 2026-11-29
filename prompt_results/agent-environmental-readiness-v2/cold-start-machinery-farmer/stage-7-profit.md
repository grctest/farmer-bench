# Stage 7 — Profit (cold-start farmer)

Verdict: **Unproven** — the committed lens patches condition once and never sees a freeze (`F-01`).

## What works

- **[C]** `docs/reference/scripted-year-baseline.json` publishes a passing cold-start lens row (seed 3, `deltaCents: 349952`), re-verified by `scripts/check-reference-year.ts`.
- **[S]** The engine can produce real cold costs: breakdowns, downtime, repair ledger entries, six-night cold-exposure loss cap (`machinery-system.ts:1688-1746`) and lay-up protection.

## What is broken / missing for an AI agent

- **[S]/[C]** `F-01`: `machineLens('cold-start-machinery-farmer', 'machine condition + resale', SOUND, WORN, ['warmed','cold-start'])` (`lifecycle-drivers-environmental.ts:943-949`) runs for one day (`scenario-library.ts:795`); it never rolls a freezing night, a cold-start breakdown or a lay-up cost. The NAV delta is a condition patch, not cold-readiness economics.

## Fix

Add a 365-day `cold_start` driver with real freezes, winter-diesel/refuel/lay-up tool calls, and published condition, downtime, repair cash and NAV deltas.

## Evidence

[C] `docs/reference/scripted-year-baseline.json` lens rows, `scripts/reference-year.ts:25`. [S] `src/farmbench/runner/lifecycle-drivers-environmental.ts:943-949`, `src/farmbench/runner/scenario-library.ts:789-840`, `src/farmbench/engine/machinery-system.ts:1688-1746`.
