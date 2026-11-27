# Stage 4 — Information output

Does `scoutingObservation` produce a result the agent can act on rather than a notice?

## What works

- `scoutingObservation` (`src/farmbench/engine/scouting.ts:175-234`) returns per-analyte noisy values, a precision score and an 80% error band; noise is drawn on the `advice` stream keyed by `field:focus` and clamped to `[0.15,1]`. **[source-verified]**
- Live chain 1 (paid visit): `scout_field_visit` (`src/farmbench/tools/registry/info-economy.ts:541`) → `createScoutingRecord` (`scouting.ts:237-258`, which calls `scoutingObservation` at 257) → `appendScoutingRecord` (`info-economy.ts:615`) → `field.scoutingHistory`. **[source-verified]**
- Live chain 2 (worker walk): `applyWorkerScoutingEffect` (`src/farmbench/tools/registry/labor.ts:218-242`) → `scoutingObservation` (227) → persisted `field.scoutingHistory` with a numeric `pressure`. **[source-verified]**
- The observation reaches real decisions: `src/farmbench/tools/registry/field-work-resistance.ts:119-132` refuses a spray without a recent scouting record (`SCOUT_REQUIRED`, `enablingTool:'scout_field'`); `src/farmbench/engine/pests.ts#pestObservationAlerts:352-385` raises a spray alert from the latest record; `src/farmbench/engine/crop-operations.ts:667-672` feeds `hasRecentScouting` into `scoutingEfficacyFactor`, a settled efficacy modifier. **[source-verified]**

## What is broken / missing

- The paid tool is named `scout_field_visit` while the gate's `enablingTool` is `scout_field` (a different registered tool in `src/farmbench/tools/registry/field-work.ts:356`). Both exist, so the hint resolves, but an agent that buys `scout_field_visit` may not realize the spray gate reads the `field.scoutingHistory` seam both tools write. **[source-verified]**

## Fix

Emit `enablingTool: 'scout_field_visit'` (or list both) in `field-work-resistance.ts` so the gate names the purchase tool the A/B actually buys.
