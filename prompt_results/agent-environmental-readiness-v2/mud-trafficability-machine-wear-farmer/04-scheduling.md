# Stage 4 — Scheduling

Question: does the scheduler refuse or reschedule blocked work, not just warn?

## What works

- **source-verified** `src/farmbench/engine/scheduler/index.ts` gates dispatch on
  `(field?.trafficable ?? true) || trafficOverrideFor(order)` at several paths
  (lines 604, 980, 1255, 1817, 1894), pauses orders with a reason, and releases resources.
  `trafficOverrideFor` reads `order.trafficOverride` or `effectData.trafficOverride`.
- **source-verified** a paused order carries a `pausedReason` and can auto-resume through
  `autoResumeDecision` once conditions change (lat.md `scheduler#Carry-over and resume`).
- **source-verified** forcing work is priced: `forcedWorkWeatherContext` supplies soil water
  and temperature, `workOrderFuelBurnL` adds `terrainFuelUplift`, and wear uses
  `weatherWearMultiplier` (scheduler/index.ts:2551-2567).

## Gaps

- **source-verified** the scheduler reads the cached `field.trafficOverride` boolean, not
  `isTrafficable(field.soil)` at dispatch; if agronomy has not run in the current phase the
  flag can be a phase stale. The prompt's "[High] scheduler gates on the cached boolean" is
  confirmed.
- `trafficOverride` can be set on a field/order record, so a caller can force work and pay
  the uplift, but nothing discloses the extra cost before the pass.

## Fix

- `src/farmbench/engine/scheduler/index.ts`: re-evaluate `isTrafficable(field.soil)` at
  dispatch (keeping the persisted flag for reporting), and quote the forced-work fuel/wear
  uplift in the pause/override result.
