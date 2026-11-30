# Stage 2 — Freezing detection (cold-start farmer)

Verdict: **Works.**

## What works

- **[S]** `machinery.ts#isFreezingSeason:1248` derives freezing from temperature with a calendar fallback, so a genuinely cold night flips the risk; the same predicate is used by the Night pass (`machinery-system.ts:317`), the capability gate (`scheduler/machine-capability.ts:235-237`) and lay-up enforcement (`machinery-system.ts:1585`).
- **[S]** `lat.md/season-workflows.md` fixes the horizon at 365 days, so the freeze window is reachable within the run.

## What is broken / missing for an AI agent

- **[S]** No forward-looking signal (`F-05`): the agent sees `freezing` once it is true but not how many days remain before onset.

## Fix

Expose `daysUntilFreezingSeason` alongside the boolean in `get_machinery_status` and observation alerts.

## Evidence

[S] `src/farmbench/engine/machinery.ts:1248`, `src/farmbench/engine/machinery-system.ts:317,1585`, `src/farmbench/engine/scheduler/machine-capability.ts:233-239`, `lat.md/season-workflows.md`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Freezing detection'. Governing symbols re-verified in `src/`: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. Leading caveat: [High] the profit lens is a 1-day condition proxy and cold risk still excludes machines without a fuel tank.
