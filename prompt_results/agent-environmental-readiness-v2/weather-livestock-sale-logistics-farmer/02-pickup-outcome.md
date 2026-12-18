# Stage 2 - Pickup outcome

## What works (source-verified)

- `src/farmbench/engine/livestock-health.ts#processorPickupOutcome`
  (~lines 404-470) is a bounded model: welfare below the published minimum adds
  refusal risk, weather severity is
  `min(1, max((precip-8)/20, (tMax-32)/8))`, base miss 3%, +4% welfare,
  +25% x severity weather, forced miss at >= 28 mm rain or >= 35 °C. The seeded
  `uniform` draw is keyed by seed/day/year/phase/item id, so it is deterministic
  and replayable.
- The Night settlement (`src/farmbench/engine/livestock.ts#createLivestockSystem`,
  ~lines 684-783) calls it on the due day with `runWx` from
  `weatherForRunDay` (regime-aware weather, ~lines 426-431), so heavy rain and
  extreme heat really cause misses.
- A miss reduces `amountCents` by `penaltyPct` and reschedules the item three
  days out with a `PROCESSOR_PICKUP_MISSED` notice (~lines 720-744).

## Gaps for an agent

- The outcome is not persisted per herd: `HerdState.pickupMisses` and
  `lastPickup*` are declared and validated but never written, so the history
  readout stays `null` (SL-09, Medium).
- Heat-dome uplift is not applied here: `weatherForRunDay` is called without
  `events`/`tick` (`livestock.ts`, ~lines 426-431), so an active heat dome does
  not raise the miss chance (folded into SL-03).
- The `CAPACITY` reason has no capacity input - it is the fallback label for a
  random base miss (SL-08, Medium).
- The constants (3/4/25%, 28 mm / 35 °C, 15% / 10-20% penalties) are inline,
  uncalibrated and unpublished (SL-08, SL-13).

## Verdict

**Functional**: weather genuinely drives missed pickups with settlement - but
the outcome's inputs and history are only partially wired.
