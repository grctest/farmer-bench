# Stage 2 - Work-window assessment: does smoke flag a restricted day?

Verdict: **WORKS**.

## Evidence

- `workWindowForDay(seed, yearIndex, day)` (`work-windows.ts` 105-130) draws a
  per-day smoke value on the `weather.ops` stream (`0-100`) and a lightning
  flag, returning `{yearIndex, day, smokeIndex, lightningWindow,
  restartDelayHours}`.
- `advanceWorkWindowNight` caches the **upcoming** day at the night pass
  (`work-windows.ts` 148-197), with wildfire-event smoke taking the max of the
  cached and previous index (166-181).
- `assessWorkWindow` (200-290) resolves event smoke (`WILDFIRE_SMOKE_WORK_INDEX`)
  and closes the outdoor window at `SMOKE_RESTRICT_INDEX = 55`, marginal from
  35, with reason codes `SMOKE_RESTRICTED`/`smoke:<n>`.
- The gate is consumed by work-order owners: `field-work.ts` refuses a closed
  spray/harvest window with `WORK_WINDOW_CLOSED` (`lat.md/weather.md#Work windows`).

## Consumers

1. Field work gating (spray/harvest/outdoor) via `assessWorkWindow`.
2. The apiary tick's `smokeIndex` for forage, taint and health
   (`bees.ts` 1136-1140).
3. The work-window alerts (`work-windows.ts` 390-397).

## What is broken for an agent

The apiary reads the raw cached `today.smokeIndex` rather than the assessed
value that includes event smoke (`bees.ts` 1136-1140 vs `work-windows.ts`
206-212). During a wildfire event that starts after the night cache, the
apiary can see a lower index than the work-window readout. See F40-04.

## Fix

- Share one `effectiveSmokeIndex(state, events, tick)` helper between the
  apiary and `assessWorkWindow`.
