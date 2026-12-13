# Stage 1 - Orientation

`get_apiary_quality`, `get_bee_treatment_guard`, observation alerts - can the
agent see temperature, rain, wind and the current forage index at each hive?

## What works

- The apiary observation block publishes per-hive weather inputs and the
  computed `forageIndex` scaled to 0..1 (`observe-views.ts:3795-3805`), with
  bloom activity, smoke index and drought severity folded in.
- `apiaryAlerts` (`bees.ts:853-880+`) reports a bloom-window alert, dead
  colonies, mite treatment windows and water stress; alerts are in the farm
  observation (`observe-views.ts:4414`).
- `get_apiary_quality` and `get_bee_treatment_guard` expose honey grade
  readiness, mite thresholds and treatment withdrawal, and
  `assessHiveSiting` exposes the siting suitability and issues.
- The apiary block publishes the bloom calendar windows with active flags
  (`observe-views.ts:3814-3826`).

## What is broken or missing

1. **The bloom calendar shown to the agent uses the wrong calendar mapping.**
   The display duplicates `(month - 1) * 30 + day` (`observe-views.ts:3814-3826`),
   the same flat January-based conversion as `apiaryBloomActive`
   (`bees.ts:688-697`) against a March-start run calendar - so the published
   window days are roughly two months late. Severity: Medium (F32-01).
2. **No enabling tool on the bloom alert.** The "outside calibrated bloom
   windows" alert has no `enablingTool`, so the agent is not pointed at the
   forage/siting read.
3. **The forage index is per hive but the weather is farm-wide.** The same
   `wx` is used for every hive (`bees.ts:1082-1087`); only the field bloom
   bonus differs, so the agent cannot see per-hive microclimate.

## Fixes

- Convert with `runDayFromCalendarDate(month, day)` in both the engine and the
  display (or convert the run day with `calendarDateFromRunDay` first).
- Add `enablingTool: 'get_apiary_quality'` to the bloom alert.
- Publish the field microclimate used for each placed hive's bloom bonus.
