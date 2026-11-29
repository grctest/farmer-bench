# Stage 7 — Profit (trafficability farmer)

Verdict: **Unproven** — the committed lens never schedules a field or works mud (`F-01`).

## What works

- **[C]** `docs/reference/scripted-year-baseline.json` publishes a passing trafficability lens row (seed 3, `deltaCents: 57414`), re-verified by `scripts/check-reference-year.ts`.
- **[S]** The engine can price patience versus forcing: order pauses, 2.5×/1.6× wear, 0.15/0.05 fuel uplift and resale write-downs.

## What is broken / missing for an AI agent

- **[S]/[C]** `F-01`: `fieldLens('mud-trafficability-machine-wear-farmer', 'field.compaction + machine wear', {compaction:0,...SOUND}, {compaction:0.95,...WORN}, ['firm','muddy'])` (`lifecycle-drivers-environmental.ts:968-974`) is a one-day state patch (`scenario-library.ts:795`) — no scheduler, soil reason, fuel or wear settlement. The NAV delta is not trafficability economics.

## Fix

Add a 365-day `trafficability` driver with respect-pause and forced-work arms, publishing completed work, fuel, repairs, downtime and NAV per seed.

## Evidence

[C] `docs/reference/scripted-year-baseline.json` lens rows, `scripts/reference-year.ts:25`. [S] `src/farmbench/runner/lifecycle-drivers-environmental.ts:968-974`, `src/farmbench/runner/scenario-library.ts:789-840`.
