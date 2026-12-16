# Stage 4 — Consequence

Question: does a contamination event or neighbour complaint follow from the computed share, with a specific enabling tool?

## What works

- **source-verified** `advanceDrainageNight` collects `routedFieldIds` and, when non-empty, appends a `YARD_RUNOFF_TO_DITCH` notice (`automation.ts:436`).
- **source-verified** the manure complaint path (`recordNeighbourComplaint` with a `runoff` kind via community events) and the waste spill liability exist independently, so a contamination consequence *could* be wired.
- **source-verified** the sediment debit reaches soil via agronomy even with the hardcoded containment.

## Gaps

- **source-verified** the only Night caller (`src/farmbench/engine/automation.ts:362-363`) passes `yardRunoffTowardDitch: containment?.yardRunoffTowardDitch ?? false` and `contained: containment?.contained ?? true`, and no tool supplies a `DrainageContainmentInput`; so `routedToDitch` is always false and the notice never fires. The prompt's "[High] containment is still hardcoded at the only Night caller, so routing never produces a complaint" is confirmed.
- Even if a caller supplied containment, the consequence is a notice only: no neighbour complaint, no standing hit, no fine or cleanup. The chain stops one step short of "priced".
- The notice has no `enablingTool`.

## Fix

- Thread a persisted containment state through `runNightAutomations`, and on `routedToDitch` call `recordNeighbourComplaint(next, waterBodyNeighbourId, clock, {kind: 'runoff', magnitude: risk})` plus a containment cleanup charge, with `enablingTool: 'manage_water_ops'` on the notice.
