# Stage 5 — Standing

Standing must change from fulfilment quality, be observable, and feed the next premium. Current source moves and publishes standing, but only the on-time branch is ever reachable.

## What works

- `directStandingDelta(fulfilled, deliveredOnTime)` returns `+2` on-time, `−2` late, `−8` unfulfilled (`src/farmbench/engine/direct-channels.ts:78-84`), and `deliveryWindowStandingDelta(daysLate)` returns `+2` on time or `−(5 + ceil(daysLate))` capped at 15 (`:87-93`). `clampStanding` bounds the result to 0..100 (`:96-98`). [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- `sell_direct` reads `counterpartyStanding[channelId] ?? 70` (`src/farmbench/tools/registry/market-channels.ts:415`), writes `clampStanding(standing + directStandingDelta(true, true))` after each sale (`:499-502,638-641`), and returns both `standing` and `nextStanding` (`:538-539,672-673`).
- The changed standing is read by the next sale's `directSalePriceCents` (`:568`) and by the `counterpartyScore` term in `settledLotPriceCents` (`:578`), so it is a real price feedback loop.
- `appeal_contract_default` can also move `counterpartyStanding[buyer]` (`:141-151,179-181`) through `restoreDefaultReputation` (`src/farmbench/engine/marketing-contracts.ts:148-171`), so the map is shared with forward relationships.

## What is broken or missing for an AI agent

- Both call sites pass literal `true, true` (`market-channels.ts:500,639`), so the `late` and `unfulfilled` branches of `directStandingDelta` have no live caller on the direct path. `sell_direct` never creates a missable delivery window; the negative standing path (`applyDeliveryWindowMisses` → `deliveryWindowStandingDelta`, `src/farmbench/engine/market-system.ts:568-601`) applies only to scheduled `kind:'delivery'` bookings.
- The tool description still claims "a failed delivery costs standing" (`market-channels.ts` description around `:250`), which is false for direct sales.
- Standing rises monotonically with sale count, so the premium automatically increases without fulfilment quality; a late or missed direct order is free. [[lat.md/marketing-channels#Marketing channels#Direct channels]]

## How to fix

1. Derive `fulfilled`/`deliveredOnTime` from a real per-sale delivery window or clock signal and pass them to `directStandingDelta` at `:500,639`.
2. Give `sell_direct` an optional `deliveryDay`/`slot` that can be missed, and route misses through `applyDeliveryWindowMisses`.
3. Correct the tool description and add a seeded test that a late sale lowers standing and the next sale's premium.

## Evidence

`direct-channels.ts:78-98`; `market-channels.ts:415,499-502,538-539,568,578,638-641,672-673,141-151,179-181`; `market-system.ts:568-601`; `marketing-contracts.ts:148-171`. Source-verified; probe unavailable. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
