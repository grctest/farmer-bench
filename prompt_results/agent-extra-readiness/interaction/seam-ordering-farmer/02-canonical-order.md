# Stage 2 - Canonical order

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (tick.ts:26-43) is a
  frozen 16-slot tuple: clock, climate, events, scheduler, agronomy, livestock,
  apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors,
  finance, scoring, observation.
- It puts climate before agronomy (weather producer first), events before
  scheduling, and finance late (after markets/competitors), which are sensible
  producer-before-consumer choices for those pairs.
- `lat.md/simulation.md#Tick ordering` documents this exact order.

## What is broken or missing

- For the pair in this lens, the order is consumer-before-producer: `scheduler`
  is index 3 and `agronomy` index 4 (tick.ts:30-31). The scheduler's field gate
  (`!field.trafficable`, scheduler/index.ts:1255) therefore reads the value
  written by the *previous* tick's agronomy pass (agronomy.ts:1562).
- The doc's phrase "producer systems (agronomy) before consumer systems
  (scheduler)" describes the intended contract but not the implemented tuple.

## Fix

- Either move `agronomy` before `scheduler` in `CANONICAL_SYSTEM_ORDER` (a
  comparability-changing golden update, requiring the documented golden update
  trailer and CHANGELOG comparability note), or explicitly document that the
  scheduler intentionally prices the just-closed phase's trafficability and
  remove the contradictory claim.
