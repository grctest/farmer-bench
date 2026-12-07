# Stage 3 — Event magnitude

Gate: **Partially functional**.

Does `EVENT_MAGNITUDE_CEILING` bound a real bump, or cap it to a cosmetic value?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | none; applied in the market system |
| Handler | `eventMagnitude` (`events-breadth.ts:56-74`), `eventSeverityMagnitude` (`events.ts:447-456`), clamp in `market-system.ts:357-368` |
| Engine mutation | none itself |
| Scheduler/Night caller | `createMarketSystem` (`market-system.ts:353-368`) |
| Persisted state | `spikeMultiplier` (`market-system.ts:382`) |
| Observation/alert | `PRICE_SPIKE_CLOSE` notice (`market-system.ts:394-412`) |
| Ledger/NAV settlement | indirectly through the quote |
| Source symbol | `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDE_CEILING` |
| Evidence | source-verified |

## Trace

- `EVENT_MAGNITUDE_CEILING = 1.5` (`events-breadth.ts:77`).
- `price_spike` band is `{low: 0.45, high: 1.15}` (`events-breadth.ts:28`);
  `eventMagnitude('price_spike','low')` without rawSeverity uses the midpoint
  0.8 (`events-breadth.ts:62-67`).
- `eventSeverityMagnitude` for a catalog `low` event is 0.4
  (`events.ts:438-456`).
- So `rawMagnitude = 0.8 * 0.4 = 0.32`, clamped max
  `EVENT_MAGNITUDE_CEILING - 1 = 0.5`, giving `spikeMultiplier ≈ 1.32`
  (`market-system.ts:357-368`).

The bump is real (not cosmetic) but the 1.5 ceiling is never approached for an
ordinary spike, and a campaign spike's `rawSeverity` is ignored by
`eventSeverityMagnitude`. See `findings-and-fixes.md#F04-3`.
