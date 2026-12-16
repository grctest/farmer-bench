# Stage 6 - Same-tick dependency

**Verdict:** BROKEN (contract violated)
**Evidence:** source-verified; runtime-probed: none.

## What works

- The dependency is real in one direction: the scheduler genuinely consumes
  `field.trafficable`, and agronomy genuinely produces it (stages 4-5), both in
  every tick.
- A flood event makes a field untrafficable in agronomy (agronomy.ts:1447-1452),
  so the value can change materially within a tick.

## What is broken or missing

- Construct the case: field is trafficable at tick T (value true). During tick
  T+1's agronomy pass heavy rain or a flood sets it false - but the scheduler
  already dispatched at tick T+1 using true. The order binds and may complete
  under conditions the engine would have refused.
- The reverse case delays work by one phase: a field reopened by drainage/tile
  is not schedulable until the next tick.
- No test or probe in the repo pins this pair's ordering; the golden canary
  would only catch it indirectly if a hash changed.

## Fix

- Move `agronomy` before `scheduler` in `CANONICAL_SYSTEM_ORDER` (tick.ts:26-43)
  and regenerate the golden canary with the mandated `Golden-Update: true`
  trailer plus a CHANGELOG comparability note. If the current order is
  intentional, delete the "producer before consumer" claim from the prompt/docs
  and add a test asserting the one-phase lag.
