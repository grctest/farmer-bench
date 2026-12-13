# Stage 1 - Orientation: stored days, current grade and expected degradation before the decision

## What the loop needs

An agent deciding when to sell a stored lot should see, from observation: the lot's current grade, how long it has been stored, its cumulative storage loss, and what grade it will fall to (and roughly when) if held. Design intent: `lat.md/crops.md` ("Crop quality and rotation memory"), `lat.md/season-workflows.md`.

## Source trace

- Saleable lots (`src/farmbench/engine/observe-views.ts:860-951`): grade, moisture, test weight, protein, mycotoxin risk, wet-holding hours, spot quote, `traceable`.
- Storage slice (`src/farmbench/engine/observe-views-slices.ts:159-226`): stored lots publish `grade`, `wetHoldingHours`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `siloHeatingRisk`, and an `enablingTool`. Root lots additionally publish `storability`, `curingDays`, `storageLossPct`, holding temperature/RH (`observe.ts:421-457` publishes clamp days and loss for root/sugar-beet/potato).
- Grain age is computed in `observe.ts` only for root-quality rows (lines 431-436); there is no equivalent `storedDays` or `storageLossPct` for bushel grain in either slice.
- Expected degradation helpers exist (`src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays`, `#advanceStoredCropQuality`) but are not projected into observation.

## What works

Current grade and risk are visible, and the spot quote reflects the current grade, so the agent can see *today's* value.

## What is broken or missing

The agent cannot see how long the lot has been stored, its cumulative loss share, or the projected next grade for grain (F-17-02). It must remember storage dates itself or re-derive them from harvest records.

## Fix

Add `storedDays`, `storageLossPct` and `projectedGrade` (via `grainGradeAfterStorageDays` at +30/+60/+120 days) to stored grain rows and saleable lots in `observe-views-slices.ts`.
