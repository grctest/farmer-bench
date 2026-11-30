# Stage 4 — Physics

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Retention | `water-operations.ts#controlledDrainageRetention 614-627` | source-verified |
| Coefficient | `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay 178-196` | source-verified |
| Live soil flux | `agronomy-field-weather.ts 253-272` | source-verified |

## Complete trace

- **Exposed:** Night/field-weather systems
- **Reachable:** controlled outlet on a tile-drained field
- **Executed:** retention 0.35→0.6 with 30-day ramp; coefficient multiplies control factor
- **Effective:** `updateSoilWithFlux` writes the retained water to soil
- **Observable:** effective mm/day in status (infrastructure.ts 862-863)
- **Settled:** one flux writer per quarter-day
- **Repeatable:** persisted `outletSetDay` survives ticks and year boundary

## Fix / next step

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `effective mm/day`, `calibrated-weather.ts#majorFloodTrafficabilityDays`. No dispatcher probe, live provider, `bun test` or full suite was run.
