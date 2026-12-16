# Stage 1 — Orientation

Question: do observation and channel reads expose headline premiums, standing, remaining capacity and
gate status?

## What works

- **source-verified** The channel read publishes per-channel terms, daily capacity, sold-today counters and remaining capacity via `directSalesCounterKey` and `directCapacityRemaining` (`src/farmbench/tools/registry/market-channels.ts:1140-1150`; `src/farmbench/engine/direct-channels.ts:16-22`, `:110-121`).
- **source-verified** Observation publishes the direct-channel slice and the `coop_contract`/channel standing.
- **source-verified** `get_market_channels` returns channel records from the catalog (`markets.json`, 9 channels: `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`, `florist_direct`, `flower_cull`, `oil_crush`, `food_hub`, `cover_mix_service`).
- **source-verified** The sale result echoes `ignoredArgs` for caller price marks and reports labour, price and standing.

## What is missing for an agent

- **source-verified** The readout shows the headline premium but not the standing-scaled premium it will actually pay; the agent must compute `headline × standing/100`.
- **source-verified** `requires_certification` is shown only when the channel read includes it; a missing-certification refusal names the enabling tool in the sale result rather than in the pre-sale read.

Fix: publish `effectivePremiumPct` per channel for the current standing and the certification requirement in the readout.
