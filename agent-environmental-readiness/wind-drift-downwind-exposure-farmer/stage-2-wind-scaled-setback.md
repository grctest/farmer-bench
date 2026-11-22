# Stage 2 — Setback: does the no-spray buffer scale with wind and distance?

The persona expects a setback that grows continuously with wind speed rather than a single fixed label number. **No.** The one helper that implements this is dead code, and even if wired it can never move under the shipped weather generator; the live label gate uses the static per-product `bufferM`.

## What works

- A correct continuous helper exists: `driftSetbackDistanceM` (`src/farmbench/engine/weather.ts#driftSetbackDistanceM:836-847`) returns `baseBufferM + max(0, windMs - 5) * 6`, i.e. a wider no-spray buffer as wind rises above 5 m/s. It validates both inputs. [[lat.md/weather#Field weather]]
- The label engine does read a setback from data: `bufferMet(distanceToSensitiveM, bufferM)` (`src/farmbench/engine/application-constraints.ts#bufferMet:173-185`) and `CROP_PROTECTION_LABELS` publishes per-product `bufferM` of 10–20 m (`:515-588`, e.g. herbicide-broadleaf 15 m at `:523`). `checkApplicationLabel` calls it at `:443-448`, and `applicationViolationReasons` at `:1161-1163`. [[lat.md/compliance-trade#Application label checks]]

## What is broken or missing for an AI agent

- **F-01 — `driftSetbackDistanceM` has no caller.** A retrying search of all 445 `.ts`/`.json` files under `src/` finds the definition at `weather.ts:836` and nothing else. No tool, dispatcher path, work-order gate or settlement helper invokes it. `lat.md` and the persona prompts reference it, but the running season never does.
- **F-01 — even if wired, it is a no-op under generated weather.** `dailyWeather` bounds `windMs` to `[2, 5]` (`weather.ts:129`), so `max(0, windMs - 5)` is always 0 and the function always returns exactly `baseBufferM`. The "continuous" setback has no calibration range in the actual weather stream. This is the clearest uncalibrated mechanic in the lens.
- **F-01 — the live gate is the fixed label number the persona must avoid.** `applySprayLabelChecks` builds conditions without `distanceToSensitiveM` in the whole-field path (`src/farmbench/tools/work-order-label-checks.ts:147-163`), and `bufferMet` deliberately returns `true` when that field is absent (`application-constraints.ts:182`). So in `standard` runs the setback check is silently skipped. Only the zoned/realism path supplies `distanceToSensitiveM` (`work-order-label-checks.ts:319-320,346`), and there it is `field.distanceToWaterM` or a caller value compared to the **static** `bufferM`, never to a wind-scaled value. `BUFFER` is one of the four blocking reasons (`:226-227`), so the one path that can block uses a constant, not wind.
- **F-04 — the ticket `bufferM` field does not become a dynamic setback.** `extractSprayTicketFields` parses `bufferM` (`spray-ticket-terms.ts:512-521,536-538`) and stores it on the spray effect, but `applySprayDriftComplaints` uses the **label** buffer (`crop-interventions.ts:234`, `CROP_PROTECTION_LABELS[productId]?.bufferM ?? 0`), not the ticket's, and the whole ticket stop-rule tree is dead (F-04).

## How to fix

1. Call `driftSetbackDistanceM` from `applySprayLabelChecks` (`work-order-label-checks.ts:105-166`) with `baseBufferM = label.bufferM` and a wind converted from `weather.windMs`; publish the returned `effectiveSetbackM` in the result data and in the observation.
2. Recalibrate the wind range so the continuous term has a live domain: either widen `dailyWeather`'s `windMs` draw (`:129`) to span, say, 1–14 m/s, or lower the helper's 5 m/s knee and raise the per-m/s slope so real days move the setback. Add a fixed-seed assertion that at least one day in the season produces a setback > `baseBufferM`.
3. Feed `distanceToSensitiveM` in the whole-field path from `nearestSensitiveNeighbour` (already imported at `work-order-label-checks.ts:12,128`) scaled by distance, so the `BUFFER` cut actually fires, and compare it against the wind-scaled setback rather than the static `label.bufferM`.
4. Make `applySprayDriftComplaints` (`crop-interventions.ts:234`) use `effectData.bufferM ?? label.bufferM`, so a precision ticket can tighten the setback.

## Evidence

`src/farmbench/engine/weather.ts#driftSetbackDistanceM:836-847`, `#dailyWeather:129-132`; `src/farmbench/engine/application-constraints.ts#bufferMet:173-185`, `CROP_PROTECTION_LABELS:515-588`, `:443-448,1161-1163`; `src/farmbench/tools/work-order-label-checks.ts:105-166,226-227,319-320,346`; `src/farmbench/engine/crop-interventions.ts:234`; `src/farmbench/engine/spray-ticket-terms.ts:512-538`. No production caller of `driftSetbackDistanceM` exists in `src/`. [[lat.md/weather#Field weather]] [[lat.md/compliance-trade#Application label checks]]
