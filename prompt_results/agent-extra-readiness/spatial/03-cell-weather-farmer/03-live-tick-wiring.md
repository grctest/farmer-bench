# Live tick wiring

**Audit lens:** 03 cell weather farmer  
**Stage verdict:** Works  
**Evidence:** source-verified

## What the design promises

Prompt 3.3 asks that `updateDirtyChunks` call `cellDelta` inline and write values into moisture and running-day channels.

## What I checked against current source

- `updateDirtyChunks` calls `cellDelta` at `:565` and `cellWeatherInputs` at `:575` (source-verified).
- `layers.moistureMm[cellIndex]` is written at `:591`; running-day water/thermal accumulators at `:642-661` (source-verified).
- Prompt premise about `cellWeatherInputs` being unwired is stale (source-verified).

## Verdict

Works.

## Related findings

Now-fixed: premise
