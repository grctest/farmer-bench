# Stage 4 — Bounded step

Gate: **Fully functional** for boundedness; default-band drift noted.

Does `reportStepBps` produce a seeded step within the published band on each
report day?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | none directly; internal to `advanceMarketRhythmNight` |
| Handler | `reportStepBps` (`market-rhythm.ts:60-68`) |
| Engine mutation | none itself |
| Scheduler/Night caller | `market-rhythm.ts:98` passes `report.bandBps` |
| Persisted state | applied bps are not persisted, only the report marker |
| Observation/alert | `MARKET_REPORT` notice (`market-rhythm.ts:126-136`) |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/engine/market-rhythm.ts#reportStepBps` |
| Evidence | source-verified |

## Trace

`draw = uniform(seed, 'markets.report', day, 'report:<id>', 0)` then
`round((draw - 0.5) * 2 * bandBps)`, i.e. a symmetric integer step in
`[-bandBps, +bandBps]`. The draw is deterministic for a fixed seed. The live
caller passes the published band, so the step is bounded correctly on the live
path.

Caveat (Low): the function's own default `bandBps = 200` matches none of the
four published bands, so a caller that omits the band silently gets 200 bps.
See `findings-and-fixes.md#F02-3`.
