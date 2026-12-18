# Event lifecycle, magnitude and work windows

Docs basis: `lat.md/events-markets.md`, `lat.md/weather.md`, `lat.md/runner-scripts.md`,
`lat.md/information-programs.md`, `lat.md/scoring.md`, `lat.md/crops.md`.
Source: `src/farmbench/engine/events.ts`, `events-breadth.ts`, `calibrated-weather.ts`,
`weather-compound-disasters.ts`, `work-windows.ts`. Runtime: `/tmp/opencode/probe-events.ts`.

## Reachability

`src/farmbench/catalog/data/events/events.json` ships 36 events; every `annual_probability`
is strictly positive (committed-artifact check: none is zero). `lat.md` lists the calibrated
values (derecho 0.057, flood 0.08, severe drought 0.10, blizzard 0.25, heat dome 0.1667,
hail 0.20, storm 0.35, ...). A gate behind a zero-probability hazard would be unreachable;
none is.

`DEFAULT_ENABLED_EXTREME_PACK` contains every id in `CALIBRATED_EXTREMES` (8 ids), so the
extreme pack is on by default and `extremeEnabled(id, [])` is false only when a caller
explicitly narrows it (runtime-probed).

## Lifecycle

- `isEventActive(events, id, tick)` is half-open: `startTick <= tick < expiresAtTick`
  (`events.ts:457`). Runtime: false at start-1, true at start, false at expiry.
- `stageForTick(reveal, onset, expiry, tick)` returns
  watch / warning / onset / active / resolved with onset inclusive and expiry exclusive
  (`events.ts:1331`). Runtime checked at every boundary; a negative tick raises
  `RangeError` naming the field.
- `eventStage(event, tick)` in `events-breadth.ts:83` derives the reveal/warning lead from
  the window (25% / 10% of duration) for recorded events; runtime: onset at `startTick`.
- `createEventSystem` (`events.ts:755`) rolls each catalog event on the `events` stream at
  `tickProbability = 1-(1-annual)^(1/1460)` and runs against `context.completedClock`, so a
  Night hazard is recorded when the night phase completes. Staged `EVENT_WATCH` /
  `EVENT_WARNING` notices carry days-to-onset and an enabling tool derived from affected
  systems (`events.ts:330-354`).
- Heat dome is a seeded arm: `heatDomeArmedForYear` at 1-in-6 inside the extreme pack and a
  hot-day streak gate; `HEAT_DOME_TRIGGER_TEMP_C` 32, `HEAT_DOME_REQUIRED_HOT_DAYS` 5,
  duration floor 20 ticks. See E-5 for the doc mismatch (doc says 1 day).

## Magnitude, stock-out and loss

- `eventMagnitude` uses per-family low/high bands and clamps to
  `EVENT_MAGNITUDE_CEILING` 1.5 (`events-breadth.ts:56,77`). Runtime: every calibrated
  extreme at raw severity 1 stays at or below 1.5; unknown event with `high` falls back to 1;
  out-of-band raw severity is clamped to 1.
- `stockOutImpact` ramps `1 + magnitude x min(1, daysOut/14)` and cuts availability by
  `magnitude x min(100, daysOut x 8)` percent (`events-breadth.ts:110`). Runtime: day 0 is
  neutral; day 140 equals day 14 (saturated); negative days raise `RangeError`.
- `eventLossCents` caps `compoundFactor` at 2 and rounds exposure x magnitude x factor
  (`events-breadth.ts:128`). Runtime: factor 99 equals factor 2, and the result is
  **2x the exposure**, contradicting the "never exceeds the quoted exposure" sentence in
  `lat.md/events-markets.md#Event magnitude and breadth` - see E-2. Negative exposure is
  rejected.

## Work windows

`workWindowForDay(seed, yearIndex, day)` is deterministic on the `weather.ops` stream
(runtime: identical repeated call: smoke 42, no lightning on day 1). `assessWorkWindow`
combines cached smoke/lightning with trafficability (`work-windows.ts:189`):

| Input | spray | harvest/outdoor |
|---|---|---|
| nothing cached | open | open |
| active `wildfire_smoke` event at completed tick | closed, `SMOKE_RESTRICTED`, enabling `manage_work_windows` | same |
| cached `lightningWindow` | closed, `LIGHTNING_WINDOW` | closed, `LIGHTNING_WINDOW` |
| non-trafficable ground | closed, `TRAFFICABILITY`, enabling `install_tile` | same |

Runtime-probed for all four rows. `SMOKE_RESTRICT_INDEX` is 55 and marginal starts at 35;
`WILDFIRE_SMOKE_WORK_INDEX` 80 closes spray when the event is active.

## Compound campaigns

`COMPOUND_DISASTER_CAMPAIGNS` ships scripted multi-hazard campaigns (derecho_recovery 4
steps, wet_spring_chain, hail_replant_squeeze, ...). `compoundDisasterSchedule(id, startDay)`
maps offsets to inclusive day windows, clamps severity to 0..1, sorts by start day then kind,
and rejects an unknown campaign or an out-of-range start day with `RangeError`
(`weather-compound-disasters.ts:205`). `activeCompoundDisasters` filters by day only - no
year index (E-4).

Over 8 real phase ticks on seed 1 with the campaign armed:

- Night of day 1 completed -> exactly the two day-1 steps (`derecho`, `power_outage`)
  appeared as events with ids `EV-0-campaign-derecho_recovery-<kind>-1`, `campaignId`
  stamped, and a `compoundFactor` in 1..2.
- Night of day 2 completed -> exactly one `flood` campaign step added (no duplicate).

Arming through `createRun({ disasterCampaign })` crashed before this - see E-1; the probe
armed the opening state through `armDisasterCampaign` instead, which charges the published
250,000-cent retainer and posts a balanced `professional_fees`/`cash` entry.

## Extreme pack and declared triggers

`CALIBRATED_EXTREMES` carries declared trigger text with an optional `liveTrigger` and
`aspirational` flag. `get_extreme_outlook` publishes declared trigger, basis and live band
only on request. The declared derecho (75 mph) and heat-dome (35 C x 5 July days) literals
remain unreachable under the live generator; the live dome band is 32 C x 5 hot days in
July when `liveHazardTriggersEnabled` is set. This is documented metadata, not a hidden
threshold (Info).
