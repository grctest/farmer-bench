# Findings and fixes — produce holding grade decay

Verdict **READY-WITH-GAPS**: decay-to-lot, catalog profile, harvest overlay and cool-clamp effect are live; the readout and weather coupling are missing.

## F1 [Medium] Storage slice has no projected produce grade or next-night loss

- **Where:** storage tool projection (`src/farmbench/tools/registry/storage.ts`).
- **Why:** the agent cannot see the decay it is about to take; the prompt notes it.
- **Fix:** publish `projectedGrade`, `nextNightLossPct` and the clamp/temp-RH multiplier.
- **Evidence:** committed-artifact (prompt note) + source-verified (fields absent from the readout).

## F2 [Medium] Ambient weather never reaches a held lot

- **Where:** `storageQuality.holdingTempC`/`holdingRhPct` are stamped at harvest (`src/farmbench/engine/crop-completion.ts:1524`) and by cooler structures, not by the daily weather.
- **Why:** the prompt's lens is weather-driven holding temperature, but a warm spell while holding changes nothing unless a structure setpoint was recorded.
- **Fix:** update the lot's holding temperature/RH each Night from the structure setpoint or the live outdoor weather when unstored.
- **Evidence:** source-verified.

## F3 [Medium] No paired clamp/holding lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add `produce_clamped`/`produce_unclamped` with a NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F4 [Low] Produce decay reduces value only, never quantity
- **Where:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` produce branch (`valueCents` only).
- **Why:** a rotted lot keeps full volume and can be sold as if it were sound, only cheaper.
- **Fix:** apply a quantity shrink at high loss and dispose at the cap.
- **Evidence:** source-verified.

## F5 [Low] Missing produce profile means immunity
- **Where:** `produceHoldingProfileForCrop` returning undefined → `return lot`.
- **Fix:** refuse at harvest or stamp a labelled fallback profile.
- **Evidence:** source-verified.

## F6 [Low] Clamp authorities split
- **Where:** root path uses `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (`crop-quality.ts:1485`); produce uses temp/RH bands.
- **Fix:** document both and let a produce lot benefit from a protected clamp structure.
- **Evidence:** source-verified.

## Verified working

- **source-verified** the catalog produce profile is selected by crop id and handling class.
- **source-verified** the Night pass applies an incremental value loss and grade to the persisted lot.
- **source-verified** temperature, humidity, bruise and chilling drive the loss with a bounded ceiling.
- **source-verified** the decayed lot settles at its lower grade/value at the outlets.
