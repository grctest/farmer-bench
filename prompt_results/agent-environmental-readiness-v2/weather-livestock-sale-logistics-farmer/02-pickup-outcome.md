# Stage 2 - Pickup outcome

`processorPickupOutcome` under rain and heat, and whether bad weather actually
forces a miss.

## What works

- `processorPickupOutcome` (`livestock-health.ts:399-466`) is seeded and
  deterministic per item/phase/day. It derives `weatherSeverity` from
  precipitation above 8 mm and heat above 32 C, raises miss probability with
  severity (up to +0.25), and **forces** a miss at >= 28 mm or >= 35 C
  (`livestock-health.ts:417-428`).
- A welfare refusal is separate and real (`welfare < WELFARE_MINIMUM_STANDARD`
  adds 4% and a 15% penalty, `livestock-health.ts:421-462`).
- The Night pass feeds it the same day's `precipMm`/`tMaxC` it uses elsewhere
  (`livestock.ts:666, 691-699`), and the outcome is consumed exactly once per
  due item.

## What is broken or missing

1. **A miss is all-or-nothing per due Night, with no partial truck or capacity
   negotiation.** `reason` distinguishes `WEATHER`, `CAPACITY` and
   `WELFARE_REFUSAL`, but the only capacity input is the seeded draw; there is
   no published capacity or queue state.
2. **The miss draws on the phase coordinate.** `rngPhaseCoordinate(...)` keys
  the draw by phase, so the same day can produce different outcomes for items settled in different phases; the Night pass runs once, so this is currently only a determinism subtlety.
3. **Weather severity is not exposed to the agent before the miss.** The
   outcome returns `weatherSeverity` only after the pickup is settled; the
   status band is a separate re-derivation (stage 1).

## Fixes

- Publish processor capacity and queue occupancy, and allow a partial pickup
  with an explicit remainder reschedule.
- Key the draw by item/day (not phase) so a replay of the same due item is
  phase-independent.
- Surface the same severity/penalty projection in the status read before
  settlement.
