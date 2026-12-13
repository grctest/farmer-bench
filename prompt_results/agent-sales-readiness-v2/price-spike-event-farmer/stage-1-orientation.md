# Stage 1 - Orientation

Question: does an observation tool expose active events and the current evening close before any sale?

## Verdict

Fully functional. The observation carries the event list and the current market, and the market system publishes a dedicated event readout with start/end and days remaining.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Current market in observation | `observe.ts#buildObservation` projects `state.market` prices | source-verified | Pass |
| Active events in observation | `state.events` are projected into the observation event list | source-verified | Pass |
| Market event readout | `market-system.ts#marketEventReadout` (350-390): id, eventId, active, start/end year-day, `daysRemaining` | source-verified | Pass |
| Spike lifecycle notices | `market-system.ts#priceSpikeLifecycleNotices` (391-430): `PRICE_SPIKE_START` when first active, `PRICE_SPIKE_END` after expiry | source-verified | Pass |
| Spike multiplier disclosed | `MarketState.spikeMultiplier` (markets.ts:68-72) written by `market-system.ts:512` | source-verified | Pass |
| Evening close visible | `MarketState.pricesCents` / `lastClose` via `get_market_prices` | source-verified | Pass |
| Arm event by tool | `arm_disaster_campaign` with `eventId` (`tools/registry/events.ts:243-294`) | source-verified | Pass |

## Trace

Before a sale the agent can read the current closes from `get_market_prices`, see whether a `price_spike` is active from the event list and `marketEventReadout`, read the applied `spikeMultiplier`, and receive start/end notices. It can also arm a specific catalog event on a future day with `arm_disaster_campaign {eventId}`, which is the deterministic reachability path when the seeded roll does not produce one.

## Findings

None at this stage.
