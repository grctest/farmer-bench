# Stage 4 — Competitor occupancy

The persona checks whether a rival filling elevator capacity changes the queue or the quoted basis. The competitor system is wired into the canonical tick, but its `run` only moves NPC NAV/cash and regenerates a fixed 40%-booked slot table; it never touches the player's delivery bookings or market prices, which are the two things the ranking reads. Competitor occupancy is therefore observable but inert — the check fails.

## What works

- `createCompetitorSystem` is genuinely registered in the dispatcher when the catalog ships competitors (`src/farmbench/runner/dispatcher.ts:400-404`) and in the engine facade (`src/farmbench/engine/facade.ts:251-253`); `'competitors'` is a named slot in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:31`), assembled by `createStandardSystems` (`src/farmbench/engine/systems.ts:186-187`). [[lat.md/simulation#Tick ordering]]
- Its tick is deterministic and idempotent per day: `competitorJitter` hashes seed/counterparty/day into bounded noise (`src/farmbench/engine/competitor-arena.ts:35-38`), and `run` skips when `lastUpdateYearIndex`/`lastUpdateDay` match the completed clock (`:144-149`). [[lat.md/events-markets#Supply shocks and competitors]]
- `get_elevator_slots`, `get_shared_market` and `get_competitors` expose `capacityUnits`, `bookedUnits`, `availableUnits` and NPC rows (`src/farmbench/tools/registry/foundation.ts:441-473,588-597`; `src/farmbench/tools/registry/advanced-systems.ts:1670-1703`), so occupancy is at least visible when the arena exists.

## What is broken or missing for an AI agent

- **No queue effect.** `createCompetitorSystem.run` returns a state that changes only `competitors[].navCents`, `cashCents`, `lastAction*`, `elevatorSlots`, and the arena timestamps (`competitor-arena.ts:150-183`). It never writes `state.scheduled`, which is where `bookedDeliveryBu` reads the player's delivery queue (`src/farmbench/tools/registry/logistics.ts:169-185`).
- **Slots are a constant, not a competitor decision.** `elevatorSlots` books exactly `ELEVATOR_DAILY_CAPACITY_UNITS * ELEVATOR_NPC_SHARE_PCT / 100 = 5000 * 40% = 2000` units for every day and assigns `ownerId` to the first competitor (`competitor-arena.ts:21-23,88-112`); no behaviour, NAV or cash value changes that number. A rival "filling capacity" is indistinguishable from an idle rival.
- **No price effect.** `rankHaulDestinations` prices every buyer off `marketPrice(market, marketCrop(crop))` (`logistics.ts:109-110,131-135`), which the competitor system does not touch. The shared-market clearing helper that *does* derive `elevatorQueueBu` from arena supply — `clearSharedMarket` (`src/farmbench/runner/competitors.ts:165-...`) — is called only by `src/farmbench/validity/competitors.ts:15`, not by the live season. [[lat.md/validity#Publication gates]]
- **Often not even present.** `createRun` seeds `state.competitors` only with an explicit run config or `options.competitors === true` (`facade.ts:90-100,142-152`); otherwise the registered system returns state unchanged at `competitor-arena.ts:141-142`. `advanceCompetitorArenaState` (`:236-243`) exists for validity checks, not the dispatcher.

## How to fix

1. Have `createCompetitorSystem.run` convert `elevatorSlots[].bookedUnits` for each destination into player-visible booked bushels, and make `rankHaulDestinations` combine that with `bookedDeliveryBu` when building `queuedBu` (`logistics.ts:154-159`), so a rival's slot really lengthens `queueWaitHours` and can flip a close ranking.
2. Make `bookedUnits` respond to competitor behaviour/day (derive from `competitorJitter` and behaviour, bounded by capacity) instead of the fixed 40% constant (`competitor-arena.ts:98-110`), and feed the same number into a bounded market-price haircut if the design intends price pressure.
3. Create `state.competitors` for standard configured runs used by the audit scenario, and add a seeded dispatcher test asserting that increasing `bookedUnits` changes both `rankedDestinations[0].queueWaitHours` and the chosen destination at a near-tie.

## Evidence

Source-verified: `competitor-arena.ts:21-38,88-112,134-186,236-243`; `dispatcher.ts:400-404`; `facade.ts:90-100,142-152,251-253`; `tick.ts:31`; `systems.ts:186-187`; `logistics.ts:109-110,131-135,154-159,169-185`; `runner/competitors.ts:165`; `validity/competitors.ts:15`; `foundation.ts:441-473,588-597`. Probe unavailable, see folder README.
