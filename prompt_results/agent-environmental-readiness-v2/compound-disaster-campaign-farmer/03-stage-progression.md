# 03 — Stage progression

> Prompt stage: does each hazard fire in sequence, and are active campaigns visible to the agent?

## Design intent (from lat.md)

- `lat.md/events-markets.md#Events` — `createEventSystem` rolls, stages and lifecycle-tracks events;
  `isEventActive` gates on inclusive `startTick` / exclusive `expiresAtTick`; shadowed event types are
  converted into incidents when they land.
- `lat.md/tool-catalog.md#Info, compliance, and systems` — `eventsToolEntries` inspects active events.

## Source verification — `source-verified`

`src/farmbench/engine/events.ts#createEventSystem` (lines ~874–900) maps a campaign step kind to a
catalog event id via `CAMPAIGN_STEP_EVENT_IDS`:

```
derecho→derecho, flood→flood, drought→drought, heat_wave→heat_dome, power_outage→power_outage,
price_spike→price_spike, fuel_shortage→fuel_shortage, hail→hail, wind→wind, replant_squeeze→replant_squeeze
```

On a night tick where `step.startDay === clock.day` it pushes an `EventState`:

- id `EV-<year>-campaign-<campaignId>-<kind>-<startDay>`, `campaignId`, `rawSeverity`,
- `startTick = clock.ticks`, `expiresAtTick = clock.ticks + durationDays * 4`,
- severity bucket derived from `step.severity` (≥0.75 high, ≥0.4 medium, else low),
- `affectedSystems: ['events', 'agronomy']`.

Every campaign event also flows into the ordinary event machinery: an `EVENT_<ID>` notice, `incidentKind`
mapping (`flood`, `hail`, `wind`/`derecho`→wind, `replant_squeeze`, `power_outage`/storms) →
`openIncident` with `{eventId, severity, deadlineTick: event.expiresAtTick}`, plus grid-outage and
structure/machine damage for storm-family ids.

## Runtime probe — `runtime-probed`

Fixed seed 1, `wind_hail_flood_replant` armed at day 4, 14 days advanced:

```
day 4 pre-advance: stages=wind            hazards=1 compound=1
EVENT day 4  wind             sev=medium raw=0.65 compound=1
day 5 pre-advance: stages=hail            hazards=2 compound=1.25
EVENT day 5  hail             sev=high   raw=0.80 compound=1
day 6 pre-advance: stages=flood           hazards=2 compound=1.25
EVENT day 6  flood            sev=medium raw=0.70 compound=1
day 7 pre-advance: stages=flood           hazards=1 compound=1
day 8 pre-advance: stages=replant_squeeze hazards=2 compound=1.25
EVENT day 8  replant_squeeze  sev=high   raw=0.75 compound=1
day 9-10 pre-advance: stages=replant_squeeze hazards=1 compound=1
day 11+ pre-advance: stages=none
incidents: wind | hail | flood | replant_squeeze  (all escalated, 0 actions)
```

Sequence and visibility are correct:

- each hazard fires on its scheduled day, in order;
- `get_disaster_campaign` publishes `schedule`, `activeStages`, `activeHazardCount`, `compoundFactor`;
- `get_observation.weather.stormOutlook` publishes the remaining schedule (up to 6 steps) with
  `active` and `daysUntilStart`;
- incidents auto-open for every step (4/4 in the probe), with `eventId`, `severity`, `deadlineTick`.

## Verdict — Working

Stage progression is live and observable through the public tool surface. Minor gaps:

- `get_disaster_campaign` keeps reporting `active: true` after the final step ends (no `finished` flag).
- `get_observation.alerts` (probe) carries no campaign-specific alert before the first step; the only
  pre-onset signal is `weather.stormOutlook`, which an agent must look for explicitly.
- Incident auto-open stores the event's `expiresAtTick` as `deadlineTick`, while the playbook deadline
  (`openedDay + profile.deadlineDays`) can be shorter (e.g. hail 1 day vs a 1-day event): the two are
  not reconciled (see `findings-and-fixes.md` F7).
