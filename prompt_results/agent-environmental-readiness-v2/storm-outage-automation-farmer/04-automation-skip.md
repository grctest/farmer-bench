# Stage 4 — Automation skip

Question: do standing rules genuinely skip when the grid is down?

## What works

- **source-verified** `src/farmbench/engine/automation.ts#runNightAutomations` checks
  `powerAvailable(next)` (and `automationLoadWithinBackup`) before executing each bound asset.
  On failure it records an execution with `reason: 'power_unavailable'` and, for the
  irrigation timer, appends an `IRRIGATION_POWER_UNAVAILABLE` notice naming the generator fix.
- **source-verified** `src/farmbench/engine/scheduler/index.ts:2313` converts every
  execution into a persisted `NOTICE-AUTO-<year>-<day>-<n>` notice, so a skip is visible in
  the observation, not just in a return value.
- **source-verified** an unbound asset records `no_enabled_rule`, and a rule with no
  serviced asset records `no_execution_seam`; automation never silently runs without both.

## Gaps

- Only rules whose assets draw power are gated. Rules with no power draw (e.g. a purely
  bookkeeping rule) execute during an outage, which is fine, but the agent cannot tell from
  the notice text which assets were skipped vs. executed except by reading each reason.
- Skips are re-emitted every night of an outage under a new day-indexed id; a long outage
  floods notices rather than updating one.

## Fix

- `src/farmbench/engine/scheduler/index.ts`: key the outage skip notice on
  `(ruleId, year, cause)` and update instead of appending per night; include
  `pausedAssetIds` in `get_power_status`.
