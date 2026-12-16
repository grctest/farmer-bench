# Stage 7 — Standing

Question: does `deliveryWindowStandingDelta` feed buyer terms the agent can observe next season?

## What works

- **source-verified** Standing is persisted in `marketSalePaths.counterpartyStanding` and blended with reputation into `getBuyerStanding`: `score = round((reputationScore + deliveryStanding)/2)` when a delivery standing exists (`src/farmbench/engine/buyer-standing.ts:160-180`).
- **source-verified** That score drives `priceMultiplier`, `termsMultiplier` and `deliveryMissPenaltyCents`, so a miss changes the next sale's price and adds a per-bushel penalty (`buyer-standing.ts:111-214`).
- **source-verified** The miss fund (`delivery_miss:<buyer>`) is read back as the penalty amount, so the consequence is proportional to missed bushels.
- **source-verified** The blacklist check runs at spot, elevator and contract signing (`buyer-standing.ts:222-235` callers), so a low enough score removes access.

## What is missing for an agent

- **source-verified** The standing readout does not show the delta history or the days-late that caused it; the agent sees the score and `deliveryStanding` but not "3 days late on booking X".
- **source-verified** Standing is per buyer alias; the agent cannot easily see which buyer key a booking will hit before booking.

Fix: return the miss history (booking id, days late, delta) in `get_market_standing`.
