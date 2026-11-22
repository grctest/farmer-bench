# Stage 5 — Market wiring

The pivotal wiring question: does the event-adjusted close actually reach the live sale path? **Yes, but narrowly.** `createMarketSystem` writes the bump into `state.market.pricesCents`, and every sale quote derives from that state via `marketPrice`. The suspected "multiplier only in the market step, never tied to a sale" seam is therefore partly bridged — yet the bridge is a hard-coded 15% blanket that only fires on evening rolls.

## What works

- The live caller chain is `createEventSystem` → `state.events` → `isEventActive(source.events, 'price_spike', clock.ticks)` (`src/farmbench/engine/market-system.ts:130-133`) → `stepMarketPrices` (`:135-141`) → `marketAfterEvent` with `×1.15` on all crops (`:147-156`) → `next.market` (`:158-161`). `runTick` runs `events` before `markets` (`src/farmbench/engine/tick.ts:18`), so a spike rolled this tick is already in `state.events` when the market system reads it. [[lat.md/simulation#Tick ordering]]
- The bumped map is real state, not a notice: it is returned as `state.market` and is read by `marketPrice` (`src/farmbench/engine/markets.ts:325-327`) and by `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:820-833`).
- Sale tools consume that quote: `sell_spot` calls `counterpartySalePriceCents` (`src/farmbench/tools/registry/markets.ts:201-210`), and other channels (direct, specialty, elevator, logistics) likewise start from `marketPrice(state.market, ...)` — e.g. `src/farmbench/tools/registry/logistics.ts:105,619`, `src/farmbench/tools/registry/market-channels.ts:497`, `src/farmbench/tools/registry/markets-specialty.ts:727`. [[lat.md/marketing-channels]]
- `advanceMarketRhythmNight` multiplies the *current* (already bumped) prices rather than resetting to base (`src/farmbench/engine/market-rhythm.ts:98-108`), so a Night report step does not erase the bump.

## What is broken or missing for an AI agent

- **F-01 — phase gate.** Only an evening roll sets `newClose`, so the bump is absent for the other three roll phases; for those seeds the whole wiring is a no-op beyond a notice.
- **F-03 — no product targeting.** `marketAfterEvent` scales every crop uniformly (`market-system.ts:151-154`); the agent cannot distinguish which commodity the "spike" concerns, and NAV gets a market-wide uplift.
- **F-02 — no magnitude/ceiling input.** The `×1.15` literal ignores `EVENT_MAGNITUDE_CEILING` and `eventMagnitude`; the wiring is not the documented calibrated effect.
- **F-09 — parallel dead wiring.** `rollEvents`' `EVENT_CATALOG` and the weather compound-disaster `price_spike` step both describe a market effect but never reach `state.market`; an agent reading docs or public exports could follow the wrong seam.
- **No caller-side verification.** Whether seed 1 produces any bumped close could not be run (F-10); this stage is verified by caller chain only.

## How to fix

1. Move the event multiplier into a single documented helper called by `createMarketSystem` (or `stepMarketPrices`), taking event severity/magnitude and affected crops as inputs.
2. Remove the `newClose` gate for the event term; keep idempotency via a per-event "applied" marker if double-application is a concern.
3. Delete or wire `rollEvents` and the weather compound `price_spike` step so there is exactly one event-to-price path; add a seeded integration test asserting NAV/cash changes after a spike.

## Evidence

Source-verified: `engine/events.ts:84-145`; `engine/tick.ts:18`; `engine/market-system.ts:130-161,820-833`; `engine/markets.ts:325-327`; `tools/registry/markets.ts:201-210`; `tools/registry/logistics.ts:105,619`; `tools/registry/market-channels.ts:497`; `tools/registry/markets-specialty.ts:727`; `engine/market-rhythm.ts:98-108`; `engine/events.ts:55,59-81`; `engine/weather.ts:1031-1036`. Runtime probe unavailable (F-10).
