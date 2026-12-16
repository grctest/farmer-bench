# Stage 3 — Spatial resolution

Question: driving `resolveSpatialConfig` with an explicit override matching `SPATIAL_DEFAULTS`, is the result identical to the implicit default?

## What works

- **source-verified** `SPATIAL_DEFAULTS = { cellM: 1, zonesEnabled: true, gridEnabled: true }`
  (`run-config.ts:82-86`) is the same constant consumed by `resolveSpatialConfig`
  (`override?.cellM ?? SPATIAL_DEFAULTS.cellM`, etc., :115-123), not a duplicated literal.
- **source-verified** with an explicit override equal to the defaults, each field resolves to
  the same value; the returned object is structurally equal (`{ cellM: 1, zonesEnabled: true, gridEnabled: true }`).
- **committed-artifact** `resolveSpatialConfig` and the ruleset stamp are covered by run-config unit tests.

## Gaps

- No test asserts the explicit-equals-default equality specifically; it holds by the `??` chain.

## Fix

- Add a property-style test: for every combination of explicit default fields, `resolveSpatialConfig(explicit)` deep-equals `resolveSpatialConfig()`.
