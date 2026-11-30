# Stage 6 — Mitigation (cold-start farmer)

Verdict: **Partial** — winter diesel, refuelling and lay-up work, but the gate misses an absent grade (`F-05`).

## What works

- **[S]** Winter diesel zeroes `coldStartFailureRisk` (`machinery.ts:1312`); `refuelTank` and `lay_up_machine` are real state mutations; `layUpProtectionActive` (`machinery-system.ts:1529`) suppresses cold-soak exposure through the winter.
- **[S]** `scheduler/machine-capability.ts:240-243` refuses a machine explicitly marked `winterDiesel === false`, giving the agent a reason to switch grade before work.

## What is broken / missing for an AI agent

- **[S]** `F-05`: `winterDiesel === undefined` passes the gate despite rolling 0.25 in `machinery-system.ts:317-320`, and no `daysUntilFreezingSeason` readout lets the agent prioritise mitigation before the first freeze.

## Fix

Gate on `winterDiesel !== true`, publish the countdown, and emit an enabling notice naming the refuel/lay-up tool.

## Evidence

[S] `src/farmbench/engine/machinery.ts:1312`, `src/farmbench/engine/machinery-system.ts:1529,317-320`, `src/farmbench/engine/scheduler/machine-capability.ts:233-243`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial (`F-05`)** against current source: stage 'Mitigation'. Governing symbols re-verified in `src/`: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. Leading caveat: [High] the profit lens is a 1-day condition proxy and cold risk still excludes machines without a fuel tank.
