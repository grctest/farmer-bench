# Stage 3 — Stage progression (compound-disaster-campaign farmer)

**Stage question:** does each hazard fire in sequence, and are active campaigns visible to the agent?

Verdict: **Functional when a campaign is armed.** Steps materialize as real event rows on their scheduled nights and are visible through event reads; visibility is gated on the driver arming the campaign.

## What works

- `createEventSystem` (`src/farmbench/engine/events.ts#createEventSystem:231-563`) iterates `state.runConfig.activeDisasterCampaign` at night (`:315-346`), calls `activeCompoundDisasters(campaignId, startDay, clock.day)` and creates one `EventState` per step whose `startDay === clock.day` (`:317-322`). Each row gets a deterministic id, `eventId` mapped via `CAMPAIGN_STEP_EVENT_IDS` (`:217-228`), `durationDays*4` ticks, severity band and `campaignId` (`:323-345`).
- Dedup by id prevents double-triggering (`:325`). `isEventActive` gates downstream effects (`events.ts:101-112`).
- The same step rows feed `buildObservation`: `campaign` is derived from an active event's `campaignId` or run config, and `activeHazardCount` counts active events plus open incidents (`observe-views.ts:923-937`).
- `get_events action=summary` publishes stage/magnitude/affected systems from `summarizeEventBreadth` (`events.ts:51-66`).

## What is broken / missing

1. **Sequence only for armed campaigns (High).** Without the driver there are no campaign rows; catalog events still roll independently per tick (`events.ts:246-313`), so an agent sees unrelated hazards rather than a staged chain.
2. **Event magnitude coverage gaps (Medium).** `src/farmbench/engine/events-breadth.ts#eventMagnitude:56-60` lacks bands for `derecho`, `power_outage` and `fuel_shortage` (fallback used); `EVENT_MAGNITUDE_CEILING` is exported but not enforced at the magnitude sites (`:166`). The persona cannot grade each stage reliably.
3. **Severity band loses the step's numeric severity (Medium).** Campaign steps carry `severity: 0..1` from the schedule (`weather-compound-disasters.ts:187`), but the triggered event stores a coarse `'low'|'medium'|'high'` band (`events.ts:336-341`), discarding `0.55` vs `0.75` distinctions used by `eventSeverityMagnitude`.

## How to fix

- Add magnitude bands for all `CompoundDisasterKind` values in `events-breadth.ts` and enforce `EVENT_MAGNITUDE_CEILING`.
- Persist the step's numeric severity on `EventState` (new optional `severity01`) and use it in `eventSeverityMagnitude`.
- Ensure any armed campaign is visible from day 1 of its schedule via a `campaignAlerts()` entry (Stage 1).

Cross-refs: [[lat.md/events-markets#Events]], [[lat.md/events-markets#Event magnitude and breadth]], [[lat.md/weather#Climate regimes]].
