# Stage 2 - Extreme signal

Question: can hail, derecho and blizzard actually occur with real intensity, and is the calibrated extreme data live?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **The extremes are declared and calibrated.** `CALIBRATED_EXTREMES` (`src/farmbench/engine/calibrated-weather.ts:315-399`) lists eight extremes with trigger, return interval, severity bands and source: derecho (wind > 75 mph, 1-in-15-20), major flood, severe drought, heat dome, severe hail (hail > 1.5 in at swath scale, 1-in-3, `stageDependentLoss` 0.4-1), late spring frost, early autumn freeze and blizzard (snow > 12 in with wind > 35 mph, 1-in-4).
- **The default pack enables all of them.** `DEFAULT_ENABLED_EXTREME_PACK` is every id (`src/farmbench/engine/calibrated-weather.ts:445-446`), and `extremeEnabled(id, pack)` is a simple membership test (`:451-456`).
- **The events exist with annual probabilities.** The events catalog gives storm 0.35, damaging wind 0.18, derecho 0.057, hail 0.20, blizzard 0.25, flood 0.08, heat dome 0.1667 (`src/farmbench/catalog/data/events/events.json`, summarised in `lat.md/weather.md`).
- **The heat dome is live-gated.** `heatDomeArmedForYear` checks the pack (`src/farmbench/engine/events.ts:653-655,778`) and the night tick requires a hot-day streak (`:785-795`); when `liveHazardTriggersEnabled` is set, the dome must be in July and a derecho must clear the live wind band (`:806-820`).
- **The agent can read the basis.** `get_extreme_outlook` publishes `triggerBasis`, `aspirational` and optional declared triggers (`src/farmbench/tools/registry/events.ts:102-176`, engine helpers `extremeTriggerBasis`/`aspirationalExtremeIds` at `src/farmbench/engine/calibrated-weather.ts:408-431`).

## What is broken or missing

1. **The extreme pack only gates the heat dome.** `extremeEnabled` has exactly one call site (`src/farmbench/engine/events.ts:653-655`). Hail, derecho, blizzard, flood and the rest roll from the catalog probability regardless of the pack, so the documented contract "only listed ids are enabled in an extreme pack" (`src/farmbench/engine/calibrated-weather.ts:450-456`) does not hold for seven of eight extremes. WD-05.
2. **The declared triggers are aspirational.** Derecho's 75 mph and the heat dome's 35 C x 5 July days are flagged `aspirational: true`; the live bands are provisional (32 C x 1 hot day in `events.ts`, a rounded wind envelope), as `lat.md/weather.md` documents. WD-06.
3. **The calibrated severity bands do not drive damage.** Only the heat-dome midpoint is written into event records (`src/farmbench/engine/events.ts:387-389,854-857,908-911`). The severe-hail band [0.4, 1] and the blizzard/derecho bands are published in the outlook but never consumed by structure damage, which uses the catalog event severity (0.4 / 0.7 / 1, `src/farmbench/engine/events.ts:436-456`). WD-03.
4. **No structure-specific extreme signal.** Nothing maps a hail-size or wind-speed realization to panel damage; the extreme is an event label.

## Fixes

- Map each calibrated extreme to its catalog event id(s) and multiply that event's annual probability by `extremeEnabled(id, pack) ? 1 : 0` in `createEventSystem` (`src/farmbench/engine/events.ts:773-790`), or rename the pack to `heatDomeOnlyPack`.
- Calibrate the live wind/temperature bands to the declared triggers, or publish the provisional bands as the authoritative trigger and stop marking them aspirational.
- Pass the calibrated severity band midpoint into `applyStructureWeatherDamage` for the matching event so panel damage tracks the published impact, not a generic 0.4/0.7/1.
