# Stage 2 — Severity

Question: does `droughtSeverityForState` derive severity from active event state, not a caller label?

## What works

- **source-verified** `droughtSeverityForState(state)` returns 0 unless a `drought` event is active at `state.clock.ticks`, otherwise `clamp(eventSeverityMagnitude(active), 0, 1)` from the persisted event's severity band (with compound amplification). No caller value is read.
- **source-verified** `WATER_OUTLET_OVERRIDE_KEYS` lists `droughtSeverity` among keys that outlets refuse and echo, so a caller cannot relabel drought.
- **source-verified** `weatherForStateRead` applies the drought regime to precipitation, and `agronomy.ts` raises `et0` 1.5× under drought, so the same event drives weather, capacity and water demand.

## Gaps

- The severity is capped at 1 by the clamp, so a compound campaign with severity above 1 loses its extra magnitude for water (though `eventSeverityMagnitude` itself can exceed 1 through compound amplification).
- The discount is linear at 25% max - a full drought still leaves 75% of well capacity, which may not match "the well runs dry" expectations.

## Fix

- Document the cap and consider a steeper curve at high severity; publish the event id and band behind the number.
