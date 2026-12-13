# Stage 4 - Cold snap: does a freeze burst an un-winterised system?

## What works (source-verified)

- The burst is deterministic, not seeded: at Night, for a field with an irrigation system, the
  agronomy tick calls `burstPipeOutcome` with the settled status and
  `coldSnap: frost || localWeather.tMinC < 0`
  (`src/farmbench/engine/agronomy-field-weather.ts`, inside the
  `context.completedClock.phase === 'night'` gate).
- `burstPipeOutcome` fails only when the system is not winterised, is overdue (day > 280) and the
  night is a freeze; it returns the 65,000c bill and a `burstUntilDay` 21 days out
  (`src/farmbench/engine/water-rights.ts#burstPipeOutcome`).
- A `BURST_PIPE` notice is emitted once per field-year with the repair hint, and the stamp is
  persisted through `applyBurstToField` with `burstCostPosted` marking the posted bill
  (`src/farmbench/engine/agronomy.ts`).
- The tool description states the exact predicate (night, not winterised, past day 280, frost or
  tMinC < 0), matching the source.

## What is broken or missing

- **The trigger is any sub-zero night, not a cold snap.** `tMinC < 0` is a light frost; a
  `cold_snap` event is not required and is not consulted. A single mild freeze night is enough.
- **One burst per field-year makes the field immune afterwards.** The notice id is
  `NOTICE-BURST-PIPE-<field>-<year>` and the charge once-key is field+year, so after the first
  burst and repair no further burst can occur that year even if the agent never winterises.
- The repair bill is flat: a pivot, a well and a drip system on any acreage all pay 65,000c.
- The `frost` boolean and the field-local `tMinC` are the only evidence; the observation's
  `freezeRiskTonight` is advisory and can differ from the settled trigger.

## How to fix

1. Require or model a real freeze (for example `tMinC <= -5` or an active `cold_snap` event) and
   scale severity.
2. Remove the per-year immunity: re-arm the burst after a repair if the system is still not
   winterised (or key the once-per-year charge to the repair, not the hazard).
3. Scale the repair cost by system size/type.
4. Publish the settled trigger in the status readout.
