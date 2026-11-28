# Weather coupling

**Audit lens:** 02 partial coverage application farmer  
**Stage verdict:** Partial: drift unpriced  
**Evidence:** source-verified

## What the design promises

`lat.md/weather.md#Field weather` and prompt 3.6 ask that drift shift which cells receive spray and hail change the outcome.

## What I checked against current source

- `cellDelta`/`cellWeatherInputs` feed precip and temperature into water/thermal quality (`grid-tick.ts:565-662`) (source-verified).
- Hail debits physical quality (`grid-tick.ts:638`) (source-verified).
- `driftExposure01` has no consumer; `sprayDepositCell` is unwired (source-verified).

## Verdict

Partial: drift unpriced.

## Related findings

F5, F6
