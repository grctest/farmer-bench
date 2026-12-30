# 04 — Compounding

> Prompt stage: do overlapping hazards amplify through a compound factor rather than summing or being ignored?

## Design intent (from lat.md)

- `lat.md/events-markets.md#Event magnitude and breadth` — `eventLossCents` caps overlapping
  `compoundFactor` at 2 and never exceeds the quoted exposure; `eventMagnitude` interpolates a
  per-family band and is clamped to the 1.5 ceiling.
- `lat.md/weather.md#Climate regimes` — campaign schedules produce "multi-hazard campaigns".

## Source verification — `source-verified`

| Mechanism | Symbol | Behaviour |
|---|---|---|
| Factor formula | `src/farmbench/engine/events.ts#compoundEventFactor` | `1 + (activeCount - 1) * 0.25`, capped at 2 (`1` for ≤1) |
| Hazard counting | `events.ts#activeHazardCount` | counts tick-active events, de-duplicating campaign events against `activeCompoundDisasters` step keys |
| Assignment | `events.ts#createEventSystem` | at trigger time: `factor = compoundEventFactor(activeHazardCount(state) + triggered.length)` applied to **every** triggered event |
| Agronomy amplification | `events.ts#compoundLossFactor` → `agronomy.ts` `thermalQuality` | `1 - (1 - q) * factor` on the thermal/frost/flowering channel |
| Incident amplification | `emergency-response.ts#advanceIncidentsNight` | `lossPerDayCents * (1 - containment*0.75) * factor` |
| Fire loss amplification | `events-breadth.ts#eventLossCents` | `exposure * min(1, magnitude) * min(2, factor)` |
| Observation | `observe-views.ts#projectExternalities` | publishes `compoundFactor` from the first active event that has one |
| Storm severity | `events.ts#eventSeverityMagnitude` | `min(1, severityMagnitude * factor)` — **clamped at 1** |

## Runtime probe — `runtime-probed`

**Overlapping campaign (`hail_replant_squeeze`, armed at a past day 1, fired day 3):**

```
EVENT power_outage     campaign=hail_replant_squeeze comp=1.25 sev=medium raw=0.5
EVENT replant_squeeze  campaign=hail_replant_squeeze comp=1.25 sev=medium raw=0.7
notice: "2 overlapping hazards; compound loss factor 1.25"
```

So amplification is real: two overlapping steps produced `compoundFactor = 1.25` on both events and a
`COMPOUND_EVENT_FACTOR` notice.

**Prompt's campaign (`wind_hail_flood_replant`, armed at day 4):**

```
day 5 pre-advance get_disaster_campaign: activeStages=[hail] activeHazardCount=2 compoundFactor=1.25
EVENT day 5 hail: compound=1
all four events: compound=1
COMPOUND_EVENT_FACTOR notices: none
```

The advertised factor and the recorded event factor disagree. Root cause: the step durations
(1/1/2/3 days) converted to `durationDays * 4` ticks **expire exactly when the next step's night tick
runs** (`wind` day 4: start tick 15, expiry 19; `hail` fires at night tick 19, where `15 <= 19 < 19` is
false). `activeHazardCount(state)` therefore sees 0 active events when each step triggers, so
`compoundEventFactor(0 + 1) = 1`. `get_disaster_campaign` uses `activeCompoundDisasters` (calendar-day
overlap) plus the still-live tick event, so it reports 1.25 on the same day the event records 1.

So for the exact wind→hail→flood→replant-squeeze campaign, **compounding never takes effect** even though
the surface implies it does.

### Additional compounding gaps — `source-verified`

- **First, not maximum**: `compoundLossFactor` (`events.ts:1428`), `observe-views.ts:3099` and
  `emergency-response.ts:703` all use `.find(...)` over active events, so the first active event's
  factor wins instead of the highest (F5).
- **Storm severity saturates**: `eventSeverityMagnitude` clamps to 1, so a `high` event (severity
  magnitude 1) gets no amplification from `compoundFactor` at all; structure and machine storm damage
  therefore ignore compounding on high-severity steps (F10).
- **Loss caller ignores raw severity**: `eventLossCents` only reaches the `EVENT_MAGNITUDES` band
  interpolation when `rawSeverity` is passed; neither caller (`events.ts` fire loss,
  `non-crop-insurance.ts:751`) passes it, so step severity collapses to the band midpoint (F8).

## Verdict — Partial

The compound-factor arithmetic, the notice, the agronomy channel and the incident-loss lead all exist
and work for campaigns whose steps overlap in tick space (`hail_replant_squeeze` probed at 1.25).
But the prompt's own `wind_hail_flood_replant` campaign is not actually compounded, the readers take the
first factor rather than the maximum, high-severity storm damage never amplifies, and loss magnitude
never sees the step's raw severity.
