# Stage 4 — Compounding

**Verdict: Event losses compound; incident losses and magnitude reads do not.**

## Design intent

`lat.md/events-markets.md#Event magnitude and breadth` expects overlapping hazards to amplify rather than sum or be ignored.

## What works

- [source-verified] `compoundEventFactor(activeCount)` (`events.ts:1032+`) is stamped on triggered events (`:610-619`) and consumed by `eventLossCents` (`events-breadth.ts:111-139`) for event losses.
- [source-verified] `events.ts` emits a `COMPOUND_EVENT_FACTOR` notice when hazards overlap.

## What is broken or missing for the agent

- [source-verified] `advanceIncidentsNight` (`emergency-response.ts:468-470`) charges `lossPerDayCents * (1 - containment * 0.75)` with no compound factor (M4).
- [source-verified] `eventMagnitude` (`events-breadth.ts:56-67`) returns `(band.low + band.high)/2` for banded events, ignoring the campaign step's raw 0.4–0.9 severity (M5).
- [source-verified] `tools/registry/events.ts:179-184` adds live `state.events` count to schedule-derived `active.length`, double-counting fired campaign steps (M6).

## How to fix

- Multiply incident `lossCents` by `min(2, factor)`; interpolate magnitude from raw severity within the band; dedupe the hazard count by event/campaign id.

## Renewal (current source)

Stage is fully functional: incident losses now multiply by `compoundFactor` (`emergency-response.ts:534-569`), `eventMagnitude` (`events-breadth.ts:56-67`) interpolates raw severity in-band, and `activeHazardCount` (`events.ts:1099`) de-duplicates fired steps. Former M4/M5/M6 are resolved.
