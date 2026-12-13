# Stage 4 - Compounding

**Contract:** do overlapping hazards amplify through a compound factor rather than summing or being ignored?

**Result:** yes, there is a real count-based amplification, but the factor is stamped on events at trigger time and settlement reads the first active event's stamp, so overlapping hazards can be under-amplified and the tool read can disagree with settlement. No runtime probe was run.

## Source chain

- `compoundEventFactor` (`src/farmbench/engine/events.ts:1451-1458`):
  `1 + 0.25 * (activeCount - 1)`, capped at 2; 1 for 0 or 1 hazards.
- Stamping: `createEventSystem` computes `alreadyActive = activeHazardCount(state)`
  (`events.ts:918-919`), then `compoundEventFactor(alreadyActive + triggered.length)`
  (`events.ts:919-922`) and writes the same value onto every event triggered this tick
  (`events.ts:923-925`).
- `activeHazardCount` (`events.ts:1404-1432`) de-duplicates active events by id (campaign steps keyed by campaign/kind/day) and adds pending active steps.
- Loss use: `eventLossCents` multiplies exposure by magnitude and the capped compound factor
  (`src/farmbench/engine/events-breadth.ts:128-155`); `eventSeverityMagnitude` uses the event's own
  stamp (`events.ts:447-458`).
- Readers: `compoundLossFactor` (`events.ts:1435-1449`, first active event, used by
  `agronomy.ts:1592`), observation (`src/farmbench/engine/observe-views.ts:1692-1700`, first event),
  incidents Night (`src/farmbench/engine/emergency-response.ts:627-637`, first event) and the
  campaign tool (`src/farmbench/tools/registry/events.ts:231-233`, recomputed from the current count).

## What works

- The amplification is genuine and bounded: two overlapping hazards multiply losses by 1.25, three by 1.5, four or more by 2.
- All events in one trigger batch share the same factor, so they cannot disagree with each other.
- Campaign hazards are counted once per step, not once per day of overlap (`activeHazardCount` de-duplication).
- The factor reaches settlement, not just display: agronomy thermal quality and incident night losses both consume it.

## What is broken or missing

1. **F-04 - readers take the first active event, not the maximum.** `compoundLossFactor`, observation and incident Night all use `Array.find(...)`. The oldest active event usually carries the smallest stamp, so settlement may use 1.25 while a later event carries 1.5. The tool recomputes from the count, so it can show a higher factor than settlement uses.
2. **Stamps are static.** An event triggered alone keeps factor 1 forever; later overlapping hazards do not raise it. Amplification therefore depends on trigger order rather than on the actual overlap at settlement time.
3. **Two different counts are published.** The observation's `activeHazardCount` is `currentActiveEvents.length + open incidents` (`observe-views.ts:1697-1699`), not the de-duplicated hazard count used to stamp the factor (`events.ts:1404-1432`).
4. **No amplification decomposition.** Neither the observation nor the tool lists which hazards contributed to the count.

## Fix

- Replace all first-event reads with one shared helper that reduces active events with
  `Math.max(1, ...factors)`; better, recompute `compoundEventFactor(currentActiveHazardCount)` at read time so the factor always reflects the actual overlap (and stamp it only for display).
- Use the same de-duplicated count in `observe-views.ts` as in `events.ts`.
- Publish the contributing hazard ids with the factor.

## Regression scenarios

- **Positive:** three overlapping hazards yield factor 1.5 regardless of array order, and the observation, incident loss and campaign tool all report the same value.
- **Negative:** a single active event yields its stamped factor (1), and a two-hazard overlap still yields 1.25.
