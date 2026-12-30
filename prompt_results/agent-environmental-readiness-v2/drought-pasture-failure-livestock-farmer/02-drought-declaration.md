# Stage 2 — Drought declaration

## Scope

Does a declared drought flag actually wire into the livestock system (`createLivestockSystem`, `isEventActive`, event wiring)?

## What the design says

- `lat.md/events-markets.md` (Events): `isEventActive` gates effects using an inclusive start tick and exclusive expiry tick; `createEventSystem` wires catalog events into the tick; the catalog is the probability authority (severe drought 0.10 from 10 years).
- `lat.md/livestock-systems.md` / `lat.md/nutrient-herd-detail.md`: drought is the gate on stock-water need and pasture regrowth.

## What the code does

- `src/farmbench/engine/events.ts#isEventActive` — `startTick <= tick && tick < expiresAtTick`.
- `src/farmbench/engine/events.ts#droughtActiveForState` — true when `isEventActive(state.events, 'drought', clock.ticks)` OR `state.climate?.regime?.kind === 'drought'`.
- `src/farmbench/engine/livestock.ts#createLivestockSystem` — reads `drought = droughtActiveForState(state, context.completedClock)` once per tick and threads it into:
  - `advancePaddocksNight` (`paddocks` regrowth) at ~line 452,
  - field pasture regrowth via `droughtForageFactor(drought)` at ~line 481,
  - `LivestockHerdTickContext.drought` at ~line 558, consumed by `herdSufficiency`.
- `src/farmbench/engine/water-rights.ts#droughtSeverityForState` — returns 0 unless an active `'drought'` event exists, else `eventSeverityMagnitude`.

## Probe evidence

- Arm the catalog `drought` event for day 120: `droughtActiveForState` is true; the livestock night tick applies the 1.5x water multiplier and the 0.1x forage factor (Stage 3/4 probes).
- Arm the catalog `severe_drought` event for day 120: event present in `state.events`, `droughtActiveForState` returns **false**, `droughtSeverityForState` returns **0**, and `FORAGE_DISASTER_EVENTS` does not include `'severe_drought'`.

## What works

- A declared `drought` event flows from `state.events` into `createLivestockSystem` and changes nightly water need, pasture growth and paddock regrowth.
- `droughtActiveForState` also respects the climate drought regime.
- Event windows are inclusive-start / exclusive-expiry and observation uses the same boundary.

## What is broken or missing

1. **`severe_drought` is inert.** `src/farmbench/catalog/data/events/events.json` and `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` define `severe_drought` (annual_probability 0.10, duration 40 ticks, affected systems include livestock), and `createEventSystem` rolls it, but only `'drought'` is consulted by `droughtActiveForState`, `droughtSeverityForState` and `FORAGE_DISASTER_EVENTS`. The longest, highest-probability declared drought therefore does nothing to the herd and cannot be claimed for aid.
2. **Two drought authorities disagree.** `droughtSeverityForState` ignores the climate drought regime, while `droughtActiveForState` includes it. Under a regime-only drought, livestock water rises 1.5x but water rights are uncut (severity 0); under `severe_drought`, neither fires.
3. **Drought event `drought` duration is short (28 ticks = 7 days).** A 7-day drought is mechanically live but brief relative to pasture regrowth (0.1x for only a week). This is a calibration note, not a wiring break — `severe_drought` was presumably meant to be the long one.

## Fixes

- `src/farmbench/engine/events.ts`: export a single `DROUGHT_EVENT_IDS = ['drought', 'severe_drought'] as const` (or a `isDroughtEventId` helper) and use it in `droughtActiveForState`.
- `src/farmbench/engine/water-rights.ts#droughtSeverityForState`: accept any id in `DROUGHT_EVENT_IDS` and take the max severity across active drought events; treat a climate drought regime as a nonzero severity floor (so the severity authority matches the presence authority).
- `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS`: add `'severe_drought'`.
- Add a regression test asserting `droughtActiveForState` is true for an active `severe_drought` event.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: partial — `drought` wired; `severe_drought` dead; severity/flag authorities inconsistent.
