# Stage 1 — Orientation

Gate: **Fully functional**.

Does an observation tool expose active events and the current evening close
before any sale?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `get_events` (event summaries); `get_market_prices` (`observe.ts:884-897`) |
| Registration | observe domain entries; events read |
| Handler | `summarizeEventBreadth` / `summarizeRecordedEvents` (`events-breadth.ts:167-192`, `events.ts:1287-1301`) |
| Engine mutation | none |
| Scheduler/Night caller | n/a |
| Persisted state | `state.events`, `state.market` (`spikeMultiplier` included, `markets.ts:71-72`) |
| Observation/alert | event rows with stage/magnitude; market `pricesCents`/`lastClose`/`spikeMultiplier` |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/engine/events-breadth.ts#summarizeEventBreadth` |
| Evidence | source-verified |

## Trace

The agent can read the active-event list (stage/magnitude/affected systems) and
the market object, which includes `spikeMultiplier` and `basePricesCents`, so it
can see whether a spike is currently applied and what the unshocked close is.
Orientation passes.
