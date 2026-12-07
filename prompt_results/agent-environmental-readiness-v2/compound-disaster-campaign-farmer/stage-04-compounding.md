# Stage 4 - Compounding

Do overlapping hazards amplify through a compound factor rather than summing
or being ignored?

## What works

- `compoundEventFactor` is `min(2, 1 + (count-1)*0.25)` for more than one active
  hazard (`src/farmbench/engine/events.ts:1442-1448`), a real amplification, not
  a sum.
- The factor is stamped on every event triggered that tick (`events.ts:909-915`)
  and is priced into fire/repair loss (`events.ts:929-934`,
  `src/farmbench/engine/events-breadth.ts:128-146`), incident daily loss
  (`src/farmbench/engine/emergency-response.ts:565-608`) and agronomy
  settlement (`src/farmbench/engine/agronomy.ts:1563`, `:2023`).
- `activeHazardCount` de-duplicates campaign events by their suffix rather than
  counting rows (`events.ts:1395-1424`).

## What is broken or missing

- The count is not consistent: `activeHazardCount(state)` counts distinct
  active events, then `triggered.length` is added (`events.ts:909-912`) even
  though some triggered campaign steps map to the same hazard kind as an
  already-active event (for example a second `flood`). The same physical hazard
  can be counted twice.
- `campaign:` keys are built from `startDay` (`events.ts:1421`), so two campaign
  steps of the same kind on different days count separately even while they
  overlap in time; the key is not the overlap window.
- `compoundLossFactor` returns the factor of the **first** active event with a
  factor (`events.ts:1426-1439`), not the maximum. With events from different
  ticks overlapping, the highest compound factor can be missed.

## Fix

- Count hazards by resolved event kind and overlapping window, not by row or
  suffix.
- Make `compoundLossFactor` reduce over active events with `Math.max`.

## Regression scenarios

- Positive: an active flood plus a triggered flood still counts as one hazard.
- Negative: a single hazard returns factor 1.
