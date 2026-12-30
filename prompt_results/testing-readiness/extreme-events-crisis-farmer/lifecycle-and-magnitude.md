# Event lifecycle, magnitude and breadth

Design sources: `lat.md/events-markets.md` (`Events`, `Event magnitude and
breadth`, `Supply shocks and competitors`), `lat.md/weather.md` (`Daily
weather`, `Climate regimes`), `lat.md/runner-scripts.md` (`Stress packs and
scenario families`, `Difficulty, conduct, and stewardship`).

Source: `src/farmbench/engine/events.ts`,
`src/farmbench/engine/events-breadth.ts`,
`src/farmbench/engine/calibrated-weather.ts`,
`src/farmbench/engine/weather-compound-disasters.ts`,
`src/farmbench/engine/supply-shocks.ts`,
`src/farmbench/engine/competitor-arena.ts`,
`src/farmbench/catalog/data/events/events.json`,
`src/farmbench/tools/registry/events.ts`.

## 1. Rolling and scheduling

- `rollEvents(seed, day, phase, pYear)` (`events.ts:497`) rolls the four
  legacy entries in `EVENT_CATALOG` (`drought`, `frost`, `breakdown`,
  `price_spike`) on the `events` stream, keyed by phase/year coordinate. A
  fixed-seed probe returned the same four ids twice at `pYear = 1`
  (`drought`, `frost`, `breakdown`, `price_spike`) and `0` at `pYear = 0`.
- The live event system is `createEventSystem(catalog)` (`events.ts:755`). It
  rolls every row in `catalog/data/events/events.json` (36 events, incl.
  derecho, flood, drought, severe_drought, hail, heat_dome, blizzard,
  wildfire_smoke) at the per-tick probability derived from
  `annual_probability` × `shockFrequencyMultiplier`; heat dome has a special
  seeded arm (`heatDomeArmedForYear`, events.ts:648) plus the July live gate
  (seasonal). `theft` has its own single-day draw.
- Compound campaigns: `COMPOUND_DISASTER_CAMPAIGNS`
  (`weather-compound-disasters.ts:44`) defines 5 campaigns
  (`derecho_recovery`, `wet_spring_chain`, `hail_replant_squeeze`,
  `wind_hail_flood_replant`, `wind_derecho_chain`).
  `compoundDisasterSchedule(campaignId, startDay)` resolves offsets into
  inclusive start/end days and rejects days outside 1–365;
  `activeCompoundDisasters` filters a day. The event system materialises each
  campaign step once as `EV-<year>-campaign-<campaign>-<kind>-<startDay>`
  (events.ts:874–915), with `expiresAtTick = clock.ticks + durationDays * 4`.
- **Runtime probe (seed 1, events-only 365-day loop):** with no campaign the
  seed fired `forage_failure`, `breakdown`, `storm`, `theft` and auto-opened
  one `power_outage` incident; with `startDisasterCampaign(state,
  'wind_derecho_chain', 30)` the campaign steps fired on days 30–32 and
  auto-opened 4 incidents (wind, wind, power_outage, replant_squeeze) plus a
  later storm outage. Watch/warning notices were emitted on schedule
  (`EVENT_WATCH` at day 15 for a day-22 onset).

### Finding: `createRun` cannot arm a campaign through run config

`lat.md/events-markets.md` says campaigns can be armed through "a
`disasterCampaign` run-config selection, whose retainer is charged to
professional fees." In the current tree, `resolveRunConfig` stamps
`activeDisasterCampaign` into the config (`run-config.ts:288-290`),
`applyRunConfigToState` writes the whole config onto `state.runConfig`
(`run-config.ts:466-474`), and then `createRun` calls `armDisasterCampaign`
(`facade.ts:209-218`). `armDisasterCampaign` sees the same campaign already
present and returns `CAMPAIGN_ALREADY_ARMED` (`events.ts:698-702`), so
`createRun` throws `RangeError: cannot arm disaster campaign:
CAMPAIGN_ALREADY_ARMED`. Runtime probe confirmed the throw. The retainer is
never debited. The existing test
`tests/unit/engine/a3-seed-rates.test.ts` fails on this path. See
[findings-and-fixes.md](findings-and-fixes.md) F-01.

## 2. Staging and activity boundaries

- `stageForTick(revealTick, onsetTick, expiresAtTick, currentTick)`
  (`events.ts:1331`) and `eventStage(event, currentTick)`
  (`events-breadth.ts:97`) implement the same `watch → warning → onset →
  active → resolved` ladder. `eventStage` derives reveal at 25% and warning at
  10% of the window.
- `isEventActive(events, eventId, tick)` (`events.ts:457`) is inclusive of
  `startTick` and exclusive of `expiresAtTick`.

Runtime probe (`seed 1`):

| Input | Result |
|---|---|
| `stageForTick(10,20,30, 5/15/20/25/30)` | `watch` / `warning` / `onset` / `active` / `resolved` |
| `eventStage({startTick:100, expiresAtTick:200}, 70/75/100/200)` | `watch` (before reveal) / `warning` (at reveal 75) / `onset` / `resolved` |
| `isEventActive` at ticks 9 / 10 / 19 / 20 | false / true / true / false |

- Staged notices: `stagedEventNotices` (`events.ts:296`) runs on Night, looks
  ahead `EVENT_STAGE_LOOKAHEAD_DAYS = 7`, and posts `EVENT_WATCH` /
  `EVENT_WARNING` notices with `daysUntilOnset` and an enabling tool derived
  from affected systems. It skips `heat_dome` (live/conditional) and `theft`
  (own day draw). Campaign steps have no watch/warning lead; their schedule is
  readable in advance through `get_disaster_campaign`.
- Fire events set enablingTool `respond_to_incident`; other event notices
  derive the tool from `EVENT_SYSTEM_TOOL_BY_AFFECTED_SYSTEM` (e.g. agronomy →
  `scout_field`, weather → `get_weather_forecast`, apiary → `manage_bees`).
- `get_events` (`tools/registry/events.ts:39`) returns raw events (each with
  `stage`), `action: summary` returns `summarizeEventBreadth` rows (stage,
  magnitude, affected systems, objective statement) and `action: chains`
  returns lifecycle chains.

## 3. Magnitude and breadth

- `eventMagnitude(eventId, severity, rawSeverity)` (`events-breadth.ts:74`)
  uses the `EVENT_MAGNITUDES` band midpoint when `rawSeverity` is absent, or a
  linear interpolation when it is present, and clamps to
  `EVENT_MAGNITUDE_CEILING = 1.5`.
- `EVENT_MAGNITUDES` publishes bands per family (e.g. derecho 0.8–1.4, hail
  0.45–1.05, heat_dome 0.7–1.3, flood 0.65–1.25). Missing families (storm,
  wildlife_smoke) fall back to 1/0.6/0.3 by severity.
- `stockOutImpact({eventId, severity, daysOut})` (`events-breadth.ts:108`):
  price multiplier `1 + magnitude * min(1, daysOut/14)` and availability
  `max(0, 100 - magnitude * min(100, daysOut * 8))`.
- `eventLossCents({eventId, severity, exposureCents, compoundFactor})`
  (`events-breadth.ts:128`): `round(exposure * min(1, magnitude) *
  clamp(compoundFactor, 1, 2))`.

Runtime probe (`seed 1`):

| Call | Result |
|---|---|
| `eventMagnitude('derecho','high',1)` | 1.4 (below ceiling 1.5) |
| `eventMagnitude('unknown','high')` | 1 (severity fallback) |
| `stockOutImpact('derecho','high', daysOut 5)` | `{priceMultiplier: 1.393, availabilityPct: 56}` |
| `eventLossCents(hail, high, 100_000)` | 75,000 |
| same with `compoundFactor: 2` / `99` | 150,000 / 150,000 |

**Finding (F-06):** with `compoundFactor: 2`, `eventLossCents` returns 1.5x
the quoted exposure (2x at magnitude 1), contradicting
`lat.md/events-markets.md` ("never exceeds the quoted exposure"). The
`events.ts` fire path (`events.ts:937`) passes a 120,000c exposure and can
reach 216,000c under a compound factor.

**Finding (F-10):** `enabledExtremePack` only affects `heat_dome`
(`extremeEnabled` is called only from `heatDomeArmedForYear`, events.ts:653).
The other 7 `CALIBRATED_EXTREMES` entries are metadata; `derecho` is gated by
the separate opt-in `liveHazardTriggersEnabled` flag. Disabling those pack ids
has no behavioural effect.

## 4. Compound amplification

- `compoundEventFactor(activeCount)` (`events.ts:1444`) is
  `min(2, 1 + (activeCount - 1) * 0.25)`; probe gave 1 / 1.25 / 1.5 / 2 for
  counts 1/2/3/10.
- `compoundLossFactor(state)` (`events.ts:1428`) returns the `compoundFactor`
  stamped on the first currently-active event (1 if none).
- Each triggered event stores the factor computed from
  `activeHazardCount(state) + triggered.length` (`events.ts:917-922`).
- `eventSeverityMagnitude` (`events.ts:444`) caps at 1 after multiplying the
  severity band by the compound factor.
- `heatDomeTriggerBand()` publishes `{triggerTempC: 32, minC: 30, maxC: 34,
  requiredHotDays: 5}`. **Doc drift (F-08):** `lat.md/weather.md:13` says the
  hot-day requirement is 1 day; source has `HEAT_DOME_REQUIRED_HOT_DAYS = 5`
  (`events.ts:534`), matching `lat.md/events-markets.md:35`.
- Seed 1 hot-day probe: max 32°C+ streak was 4 days (day 129), so the 1-in-6
  heat dome did not arm on seed 1. Seeds 3 and 8 did arm (streak 8 / 17).
  Use seed 3 (or arm the event) when testing heat dome.

## 5. Supply shocks and competitors

- `src/farmbench/engine/supply-shocks.ts`: `supplyShockPriceMultiplier`
  multiplies active shocks and floors at 1; `supplyShockRationingPct` takes the
  tightest cap; `rationedSupplyQuantity` recovers provisional substitute share
  and reports available/shortfall; `expireSupplyShocks` expires by its own
  record clock.
- `src/farmbench/engine/competitor-arena.ts`: `competitorJitter` is a canonical
  hash; `competitorOpeningEconomics` writes opening NAV with jitter;
  `advanceCompetitorArenaState` is idempotent for a given clock;
  `publicCompetitorRows` returns copied rows (verified present by source
  inspection only; not exercised by the event probe).

## 6. Scenario packs / families / difficulty

- `STRESS_SCENARIO_PACKS` (`scenario-library.ts:304`) ships both
  `survivalist-difficulty` and `weather-extremes` (standard `drought-year`;
  stress `price-collapse-year`, `heat-dome-year`). **Doc drift (F-09):**
  `lat.md/runner-scripts.md:41,43` says only `survivalist-difficulty` exists.
- `SCENARIO_FAMILIES` maps `S-W1..S-W5` onto shipped scenarios. `S-W3`
  (derecho) points at `paired-survivalist-stress`; note this is a difficulty
  configuration, not an armed derecho — the family label is a reporting axis.
- `heat_dome_response` (`lifecycle-drivers.ts:848`) raises
  `shockFrequencyMultiplier` to 2 and runs a scripted farm year;
  `compound_disaster_year` arms `hail_replant_squeeze` at day 90 through
  `startDisasterCampaign` (no retainer). `flood_response` and `credit_response`
  raise shock frequency to 2.
- `DIFFICULTY_TIER_CONFIGS` (difficulty.ts:44): standard/hard/stress capital
  1x/0.65x/0.4x, shock multiplier 1/1.5/2.5, forecast skill 65/45/25,
  observability full/noisy/delayed, parcel quality 1/0.9/0.8. Difficulty does
  not change rules or scoring.
