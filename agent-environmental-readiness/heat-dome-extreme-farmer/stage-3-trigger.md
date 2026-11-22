# Stage 3 — Trigger

The question is whether a multi-day >35 °C trigger band arms an event and fires it across consecutive days. It does not: the dome's trigger is never evaluated, and the only live heat event is an unconditional per-tick Bernoulli draw whose multi-day duration is shorter than the trigger it is supposed to represent.

## What works

- The seeded event trigger machinery is real. `createEventSystem` draws a uniform on the `events` stream addressed by `(seed, yearIndex, day, phase, definition.id)` (`events.ts:96-123`) and appends an `EventState` with `startTick`, `expiresAtTick`, severity, and affected systems (`:127-142`). A `heat_wave` event therefore genuinely appears in `state.events` for some seeds and posts an `EVENT_HEAT_WAVE` notice (`:227-236`).
- The event stays active for a bounded window: `isEventActive` checks `startTick <= tick < expiresAtTick` (`events.ts:30-41`), and `eventStage` in the tool layer resolves watch/warning/onset/active/resolved (`events-breadth.ts:64-88`).
- Per-day heat does mutate crop quality: `heatStressFactor(localWeather.tMaxC, upperTempC ?? 32)` feeds `thermalQuality` (`agronomy.ts:891-898`) and is folded into `cumulativeQuality` through `advanceFieldCrop` (`:1136-1151`, `crop-completion.ts:1326-1373`, `phenology.ts:341-379`). This is a real state mutation, not a notice.

## What is broken or missing for an AI agent

- **No trigger evaluation.** Nothing compares `tMaxC` to 35 °C, counts consecutive July days, or reads `CALIBRATED_EXTREMES[heat_dome].trigger`. `createEventSystem` triggers from `uniform(...) < tickProbability` only (`events.ts:112-123`); weather is not consulted. [[lat.md/weather#Weather and climate#Climate regimes]] describes regime shifts, but `applyClimateRegime` only adds a flat +4 °C in the `heat` case (`weather.ts:630-635`) and that regime is absent in year zero (stage 1).
- **The generator cannot satisfy the band.** July monthly normal tMax is 30 °C (`weather.ts:83`), `persistentTemperatureOffset` is bounded by roughly ±3.9 °C (`:877-900`), and daily noise adds ±1 °C (`:119`), giving a regional July ceiling ≈34.9 °C before field noise. There is no 5-day >35 °C accumulator anywhere in the engine — a search of `src/` for hot-day counters finds only `FLOWERING_HEAT_RULES.minimumHotDays` in the dead `timing-curves.ts:432-454`.
- **Duration is wrong.** `heat_wave` lasts 10 ticks (`events.json:161`) = 2.5 days at four phases per day, half the five-day dome band; it does not persist across the intended consecutive days.
- **Arming is unreachable.** `extremeEnabled(id, pack)` (`calibrated-weather.ts:320-325`) is never called by the event system, and no pack exists in configuration (stage 2). There is no "watch → armed → fired" state machine for the dome.
- **The stage reveal is cosmetic.** The event record is created at the tick it fires (`events.ts:134-135`), so `eventStage`'s reveal/warning offsets (`events-breadth.ts:79-84`) point into the past; an agent never sees a pre-onset warning it can act on. `stageForTick`/`isEventRevealed` in `events.ts:342-377` have no callers (and are listed in `scripts/unused-exports-baseline.json:68-69`).
- **No response action exists.** `scoreEventResponse` (`events.ts:393-410`) is an unused export (`unused-exports-baseline.json:68`); there is no `respond_to_event`/heat-mitigation tool, and a source-wide search finds no shade, cooling, or heat-protection action.

## How to fix

- Add a bounded per-field hot-day accumulator fed from `weatherForRunDay`/`fieldWeather`; when ≥5 consecutive July days at field `tMaxC > 35` occur, emit a `heat_dome` `EventState` with `duration_ticks` covering the remaining hot window, and set a `domeTriggerMet` flag in observation.
- Replace the unconditional `heat_wave` draw with the trigger check (or gate it behind `extremeEnabled` and keep it as a separate generic heat event so the two are not confused).
- Move event creation to `startTick - ceil(duration * 0.25)` and interval-gated reveal so watch/warning are genuinely before onset; wire `stageForTick`/`isEventRevealed` or remove them and keep only `eventStage`.
- Add a heat-response tool with a state effect (e.g. irrigation cooling or shade with a priced cost) and wire `scoreEventResponse` into `scoreFarmRun` so mitigation is scored; at minimum surface the event with an `enablingTool`.

## Evidence

Source-verified: `events.ts:30-41,84-142,227-246,342-377,393-419`; `events-breadth.ts:64-88`; `calibrated-weather.ts:232-270,320-325`; `weather.ts:83,119,402-410,630-635,877-900`; `agronomy.ts:891-898,1136-1151`; `crop-completion.ts:1326-1373`; `phenology.ts:341-379`; `catalog/data/events/events.json:157-165`; `scripts/unused-exports-baseline.json:65,68,69`.
