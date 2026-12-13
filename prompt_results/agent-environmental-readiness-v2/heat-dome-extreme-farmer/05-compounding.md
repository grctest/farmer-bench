# Stage 5 - Compounding

Question: does the heat dome interact with other events through a compound factor rather than being ignored?

## The factor

- `events.ts#compoundEventFactor(activeCount)` returns 1 for 0 or 1 hazard and `min(2, 1 + (n-1) * 0.25)` otherwise.
- At each event-system pass, `activeHazardCount(state)` counts currently active event records, then every newly triggered event gets `compoundFactor` stamped for `alreadyActive + triggered.length`.
- `activeHazardCount` deduplicates campaign step records by their step key (`campaign:<...>`), so one campaign step counts once, but ordinary events are keyed by their full event id - duplicate dome records each count (HD-02).
- `eventSeverityMagnitude` multiplies a storm/outage event's severity by `max(1, compoundFactor)`, capped at 1.

## Where the factor reaches settlement

- Whole-field agronomy reads `events.ts#compoundLossFactor(state)` and applies `thermalQuality' = 1 - (1 - thermalQuality * frost * floweringHeat) * compoundFactor` (`agronomy.ts`). A factor above 1 therefore amplifies the combined thermal loss, including the dome's flowering term. This path is real state.
- Zone stands do **not** receive the compound factor: `crop-zones.ts#advanceZoneTick` builds `thermalQuality` from frost and flowering factors only. A dome that compounds on a whole field does not compound on its zones.
- `compoundLossFactor` is first-match: it returns the first active event carrying a `compoundFactor`, not the maximum (HD-12). A stale lower factor on an earlier record can shadow a higher one.
- The compound factor only amplifies loss; there is no offsetting "compound benefit" path.

## Observability and bookkeeping

- `get_disaster_campaign` publishes `activeHazardCount` and `compoundEventFactor(hazards)` for the campaign path.
- `get_events` returns each event's stamped `compoundFactor` in the raw list.
- A `COMPOUND_EVENT_FACTOR` notice is appended when the factor exceeds 1, with id `NOTICE-COMPOUND-<yearIndex>-<day>` - no phase component. If two phases of the same day both produce a compound notice, the ids collide and `state/invariants.ts#assertStateInvariants` rejects the duplicate `notice` id at Night close (HD-05). The notice append has no dedupe check, unlike the incident handoff notice which tests `base.notices.some(...)` first.

## Dome-specific reading

A single dome compounds with any other active hazard exactly as any event does; there is nothing dome-specific in the factor. The dome's own `compoundFactor` is not applied to `impactBandMidpoint` directly - it enters through the agronomic thermal product - so a dome alone (one hazard) carries factor 1 and no extra loss.

## Stage verdict

Compounding exists and reaches whole-field crop stress. It is undercut by duplicate dome counting, first-match reads, missing zone application, and a notice-id collision that can abort a multi-hazard day.
