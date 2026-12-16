# Stage 5 — Standing

Question: does `directStandingDelta` change observable standing and therefore the next premium?

## What works

- **source-verified** `directStandingDelta(fulfilled, onTime)` is +2 on-time, -2 late and -8 unfulfilled (`direct-channels.ts:141-148`).
- **source-verified** The sale path computes `nextStanding = clampStanding(standing + delta)` from the state-derived delivery outcome and persists it in `marketSalePaths.counterpartyStanding[channelId]` (`market-channels.ts:1090-1110`, `:1305-1320`).
- **source-verified** The next sale reads that standing through `getBuyerStanding` and scales the premium (`:1192`), so the feedback loop is closed.
- **source-verified** The delivery outcome comes from persisted miss markers and past-due bookings (`directDeliveryOutcome`, `direct-channels.ts:162-190`), not caller flags.

## What is missing for an agent

- **source-verified** The delta is applied after the sale settles, so the current sale uses the prior standing (correct) but the result must be read to know the new standing; the observation caches per state identity and will show it next round.
- **source-verified** The standing is shared with the reputation score through `getBuyerStanding`'s average, so a direct-channel miss also changes the buyer's price multiplier elsewhere.

No defect found in the loop.
