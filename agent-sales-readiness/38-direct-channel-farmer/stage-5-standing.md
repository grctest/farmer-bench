# Stage 5 — Standing

The agent expects on-time fulfilment to change observable standing and therefore the next premium. **Partly.** Standing is real state — it is per-channel, starts at 70, is written into `marketSalePaths.counterpartyStanding`, is read back by `get_market_standing`, and scales the premium through `directPremiumPct`. But every direct sale calls `directStandingDelta(true, true)`: the `fulfilled`/`deliveredOnTime` inputs are hardcoded, so a direct sale can only *raise* standing (+2) and the `-8`/`-2` branches for a missed or late delivery are never reached on the live direct path.

## What works

- Standing is loaded and bounded: `const standing = priorSales?.counterpartyStanding?.[channelId] ?? 70` (`src/farmbench/tools/registry/market-channels.ts:365`) and the updated value is written with `clampStanding(...)` (`:588-590`, `:449-451`) using `clampStanding` from `src/farmbench/engine/direct-channels.ts:96-98`. It is exposed by `get_market_standing` (`:190-202`). [[lat.md/community-welfare#Counterparty reputation]]
- `directStandingDelta(fulfilled, deliveredOnTime)` (`direct-channels.ts:78-84`) returns `+2` on-time, `-2` late, `-8` unfulfilled; `deliveryWindowStandingDelta(daysLate)` (`:87-93`) and `clampStanding` (`:96-98`) have live callers in `market-system.ts:599-600` and `markets.ts:636-637` for missed forward/haul delivery windows, so the broader standing machinery is real.
- Standing reaches the premium: it is passed into `directSalePriceCents` (`:521`) and, after the first sale, as `counterpartyScore` into `settledLotPriceCents` (`:528-530`) via `reputationPriceMultiplier` (`src/farmbench/engine/reputation.ts:61-64`). The agent can climb from 70 toward 100 (+2 per sale) and see a larger premium and a small reputation-price lift. [[lat.md/marketing-channels#Direct channels]]
- The `nextStanding` value and prior `standing` are echoed in the sale result (`:622-623`, `:482-483`), so the delta is observable post-sale.

## What is broken or missing for an AI agent

- **On-time fulfilment is never measured.** Both branches call `directStandingDelta(true, true)` unconditionally (`:450`, `:589`), so standing is a monotonic function of sale count. The persona's core "build standing through on-time fulfilment" lever does not exist: there is no delivery timestamp, window or late-flag on `sell_direct`, and no state-derived `fulfilled`/`deliveredOnTime` argument. The `-8`/`-2` branches are reachable only in unit tests.
- **The `sell_direct` description overpromises.** It says "a failed delivery costs standing" (`:213`), but a failed/late direct delivery never lowers `counterpartyStanding[channelId]`; the only standing penalty comes from `applyDeliveryWindowMisses` for scheduled `kind:'delivery'` bookings (`src/farmbench/engine/market-system.ts:568-601`), which `sell_direct` never creates. [[lat.md/events-markets#Markets and prices]]
- Standing is keyed to opaque channel ids, so the agent must learn `direct_csa`/`food_hub` identifiers from source to read or build the right standing (see [stage 1](stage-1-orientation.md)).
- Probe note: no seeded run was available to observe standing climbing toward 100 across repeated sales.

## How to fix

- Derive the standing delta from real state: record a per-sale `deliveredOnTime`/`fulfilled` signal (e.g. from a scheduled direct-delivery window or the clock) and pass it to `directStandingDelta(fulfilled, onTime)` instead of `(true, true)` at `:450,589`; keep `+2` only for genuinely on-time fulfilment.
- Either implement a direct-delivery window that can be missed (and feed `deliveryWindowStandingDelta`), or correct the tool description at `:213` so it no longer claims a failed direct delivery costs standing.
- Add a seeded test that a late/missed direct sale lowers standing and reduces the next sale's premium, proving the feedback loop.

## Evidence

Source-verified: `direct-channels.ts:78-98`; `market-channels.ts:213,365,449-451,588-590,622-623,482-483`; `market-system.ts:554-561,568-601`; `markets.ts:636-637`; `reputation.ts:61-64`; `public/engine.ts:461`, `public/engine-finance.ts:76`. Runtime probe unavailable, see folder README.
