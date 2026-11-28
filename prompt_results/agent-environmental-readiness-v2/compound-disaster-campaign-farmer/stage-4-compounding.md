# Stage 4 — Compounding: do overlapping hazards amplify?

Purpose: verify stacked hazards multiply rather than sum or are ignored. **Verdict: event losses compound; incident losses do not.**

## Design intent

`lat.md/events-markets.md#Event magnitude and breadth`:39 defines the compound factor; `lat.md/compliance-trade.md#Compliance filings`:9 covers claim consequences.

## Source verification

- `events.ts:813-819` stamps `compoundEventFactor` on events when hazards overlap; `events-breadth.ts` uses it in `eventLossCents` `[source-verified]`.
- `emergency-response.ts:430-432` `advanceIncidentsNight` charges `lossPerDayCents * (1 - containment * 0.75)` with no factor (M4) `[source-verified]`.
- `events.ts:552-551` emits a `COMPOUND_EVENT_FACTOR` notice with the computed factor `[source-verified]`.

## What works

The event side of the model genuinely amplifies overlapping hazards through a stamped factor and discloses it to the agent.

## What is broken or missing for an AI agent

- **M4:** the larger, nightly incident losses ignore the same factor, so a correctly identified compound campaign still settles as independent losses `[source-verified]`.
- **M5:** per-stage severity 0.4–0.9 is collapsed to a band midpoint, so severity differences between stages do not change magnitude `[source-verified]`.

## How to fix

Pass the campaign factor into `advanceIncidentsNight` and interpolate magnitude from raw severity. See `findings-and-fixes.md` M4, M5.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
