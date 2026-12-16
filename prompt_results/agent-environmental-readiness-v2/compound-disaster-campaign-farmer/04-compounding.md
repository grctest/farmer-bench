# Stage 4 - Compounding

## What works (source-verified)

- `src/farmbench/engine/events.ts#activeHazardCount` counts active events
  (deduplicated by id), and `#compoundEventFactor(count)` returns
  `min(2, 1 + (count - 1) * 0.25)`, so two overlapping hazards amplify 1.25x, five and more cap at 2x.
- New events are stamped with the compound factor when created (line ~917-922),
  and a compounding notice is emitted when it exceeds 1 (lines 1076-1084).
- `eventLossCents` caps overlapping compound factors at 2 and never exceeds the quoted exposure (`events-breadth.ts`), so amplification is bounded.
- The agronomy quality fold consumes `compoundLossFactor` (agronomy line 2030).

## Gaps for an agent

- **Raw step severity never reaches the loss math.**
  `eventLossCents` calls `eventMagnitude(eventId, severity)` with the coarse
  severity *label*; `rawSeverity` is persisted on the event but never read
  (Medium; the prompt's caveat).
- **First active, not maximum.** `#compoundLossFactor` reads
  `state.events.find(event => event.compoundFactor !== undefined && active)?.compoundFactor`,
  i.e. the first active event's stamp, not the maximum or a recomputation from
  the current overlap. Event order can understate the factor (Medium).
- The factor is stamped at creation and not updated as later hazards stack, so an event created alone keeps 1.0 even if three others start the next day (Medium, same root).

## Fix

Recompute `compoundEventFactor(activeHazardCount(state))` at read time (or
update active events' stamps when a new hazard starts), and feed
`rawSeverity` into `eventMagnitude` instead of the label.
