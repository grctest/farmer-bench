# Stage 01 — Scenario inventory

## Promise

`SCENARIOS` ids are unique, reference known `LifecycleDriverId`s, and every scenario has a positive integer horizon (`lat.md/runner-scripts.md#Scenario library validation`).

## Observed

`bun /tmp/fbprobes/scenarios.ts`:

```
scenarios 33 unique 33 families 26 packs [ "survivalist-difficulty", "weather-extremes" ]
bad drivers []
bad horizons []
assertScenarioLibrary PASS
```

`src/farmbench/runner/scenario-library.ts#SCENARIOS` holds 33 records. All driver ids resolve in `LIFECYCLE_DRIVERS`, all `days` are positive integers, and no id repeats.

## Verdict

**Works.** The inventory is internally consistent.

## Fix

None.
