# Event lifecycle, magnitude, and work windows

Docs: `lat.md/events-markets.md#Events`, `#Event magnitude and breadth`; `lat.md/weather.md`; `lat.md/weather.md#Work windows`.
Source: `src/farmbench/engine/events.ts`, `events-breadth.ts`, `calibrated-weather.ts`, `weather-compound-disasters.ts`, `work-windows.ts`.

## Observed (source-verified)

### Lifecycle

- `rollEvents` (events.ts:497) selects events; `stageForTick` (1331) advances the lifecycle; `isEventActive` (457) gates effects on an inclusive `startTick` and exclusive `expiresAtTick`, the same boundary observation alerts use.
- Event records persist both ends (`startTick`, `expiresAtTick`), and market events expose the window read-only (`marketEventReadout`).
- `createEventSystem` (755) wires rolling/staging into the tick and posts Night `EVENT_WATCH`/`EVENT_WARNING` notices with days-to-onset and an enabling tool derived from the affected systems.
- `armCatalogEvent` (358) and `armDisasterCampaign` (687) let an operator stage a catalog event or a paid compound campaign.

### Reachability

`src/farmbench/catalog/data/events/events.json` gives every hazard a non-zero annual probability (derecho 0.057, flood 0.08, severe drought 0.10, blizzard 0.25, hail 0.20, storm 0.35, wind 0.18, smoke 0.12, replant 0.12, grid outage 0.20; heat dome 1-in-6 with a hot-day gate). `DEFAULT_ENABLED_EXTREME_PACK` is the full `CALIBRATED_EXTREMES` id list and `extremeEnabled` simply tests membership (calibrated-weather.ts:451-460).

### Magnitude and loss bounds

- `EVENT_MAGNITUDES` publishes per-family low/high bands; `eventMagnitude` (events-breadth.ts:56) uses the midpoint, falls back to 1/0.6/0.3 by severity, rounds and clamps to `EVENT_MAGNITUDE_CEILING = 1.5` (77).
- `stockOutImpact` (110) ramps the price multiplier to `1 + magnitude * min(1, daysOut/14)` and cuts availability by `magnitude * min(100, daysOut*8)` percent.
- `eventLossCents` (128) caps overlapping compoundFactor at 2 and never exceeds the quoted exposure.
- `eventStage` (83) discloses watch -> warning -> onset -> active -> resolved with 25%/10% lead times; `summarizeEventBreadth` is an observation helper that asserts no hidden causality.

### Work windows

`workWindowForDay` (work-windows.ts:94) derives smoke/lightning flags on the isolated `weather.ops` stream; `assessWorkWindow` (189) combines smoke, lightning and trafficability into spray/harvest/outdoor verdicts. `SMOKE_RESTRICT_INDEX = 55` (marginal from 35), lightning base 0.06 doubled in summer days 120-260, 2 h restart delay. `fieldWorkToolEntries` refuses a closed spray/harvest window with `WORK_WINDOW_CLOSED` and an enabling tool.

## Verdict

**Guarded**: bounded magnitudes, capped losses, and observable staging.
