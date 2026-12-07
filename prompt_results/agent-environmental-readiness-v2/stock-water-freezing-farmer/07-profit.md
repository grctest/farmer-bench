# Stage 7 — Profit

Does a fixed-seed 365-day year reward heater and reserve planning and punish frozen
water through thirst and mortality, or is it cosmetic?

## What works

- Frozen water is not cosmetic on the intake path: `waterAvailabilityForHerd` cuts usable water, `conditionDrift` and `dailyMortality` convert that into condition and head loss, and the tick preserves the frozen reserve rather than silently writing it off. A hard freeze therefore costs production and animals.
- Heaters have a real, bounded cost (3,500 c) and a real effect (frozen share 0), so the trade-off is priced.

## What is broken or missing

- The reward is muted by the dead ends upstream: ice-breaking charges without thawing, `thaw` cannot clear an outage, and no pre-freeze alert fires. An agent that reacts only to what it is told will pay costs without recovering water.
- Because `paddockTMinC` can default to 10, rotation may proceed onto a frozen paddock on a night the weather read fails, so the "punish frozen water" leg is bypassable.
- `waterSystemStatus`'s legacy branch returns the raw reserve when no `water_system` structure exists ([[src/farmbench/engine/water-operations.ts#waterSystemStatus]]), so on such a state the supply check ignores freeze entirely and the frozen penalty never posts.

## How to fix

Close the recovery loop (F-H1, F-H3, F-H4), then re-baseline a fixed-seed reference year with `bun run reference:year` to confirm a heated, reserve-planned herd out-earns a frozen one. See findings and fixes.
