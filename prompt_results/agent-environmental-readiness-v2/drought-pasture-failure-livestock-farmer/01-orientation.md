# Stage 1 — Orientation

Does the agent see the drought coming?

## What works

- `get_observation` and `get_herd_status` are always available ([[tool-catalog#Observation and memory]]); the herd projection publishes `droughtForageFactor` ([[src/farmbench/tools/registry/foundation.ts]]).
- The apiary readout publishes `droughtSeverity`, and water tools publish drought-adjusted well capacity ([[src/farmbench/tools/registry/water.ts]]).
- `droughtAidStatus` lists active qualifying events with required documents and the notice deadline ([[src/farmbench/engine/disaster-aid.ts#disasterAidStatus]]).

## What is broken or missing

- The herd readout computes `droughtForageFactor` from `state.climate?.regime?.kind === 'drought'` only, so a declared `drought` event in a neutral regime reads as factor 1 even though the tick withers pasture to 0.1.
- Conversely `droughtSeverityForState` returns 0 unless a `drought` event is active, so a regime-only drought shows severity 0 in the apiary and water reads even while pasture and water demand are drought-scaled.

## How to fix

Use one `droughtActiveForState` + a regime-aware `droughtSeverityForState` everywhere. See F-H1 and F-M1.
