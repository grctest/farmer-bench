# Stage 1 — Orientation

There is no yard readout that discloses containment state, ditch proximity and the last rain event together; evidence is **source-verified** by tool-registry search.

## Trace

- Rain is available: `src/farmbench/engine/weather.ts#dailyWeather` and `weatherForRunDay`; the field microclimate tool (`src/farmbench/tools/registry/observability.ts:2141-2211`) returns local rain/temperature/wind, and `get_field_microclimate` accepts `fieldId`.
- Containment surfaces exist for a *different* mechanic: `src/farmbench/tools/registry/operations.ts:165,311-362` records spill/rinsate containment; `src/farmbench/tools/registry/emergency-response.ts:106-113` publishes a farm-wide `containmentPct` for incidents. Neither is a yard-to-ditch state.
- `get_herd_guide` (`src/farmbench/tools/registry/housing.ts:738-748`) is a housing-economics bulletin with no containment/ditch/rain row.
- No tool field named `contained`, `containment`, `ditchProximity`/`ditchDistanceM` or `lastRainMm` was found on a yard-status readout.

## Verdict

**Partial.** The agent can learn recent rain from forecast/microclimate tools, but cannot read whether the yard is contained or how close the ditch is before committing to an uncontained layout — the enabling information for stage 2 is missing (Y-F2).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: No yard-status readout for containment/ditch/rain (Medium). Open lens-level caveats: Medium No enabling yard-status readout for containment/ditch distance/last rain (see findings-and-fixes.md).
