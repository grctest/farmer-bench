# Stage 4 — Competitor occupancy

The agent checks that a rival filling capacity changes queue or price. **Partly ready:** current source genuinely wires arena slots into the queue used by ranking and settlement, but the arena is opt-in and occupancy is a fixed 40% constant rather than behaviour-derived.

## What works

- `createCompetitorSystem` (`src/farmbench/engine/competitor-arena.ts`) advances NPC NAV/cash and regenerates `elevatorSlots`; each slot is `capacityUnits 5000` with `bookedUnits = 40% = 2000` (`competitor-arena.ts:21-23,88-108`). It is wired into the standard systems set (`src/farmbench/engine/systems.ts`, `src/farmbench/engine/tick.ts`).
- `competitorQueueBuForDay` (`src/farmbench/tools/registry/logistics.ts:135-143`) sums `bookedUnits` for the current day and feeds ranking at `:211,224-257` and the unified queue at `:300`.
- A rival's occupancy increases `queuedBu` and therefore `queueWaitHours` and `queueIdleCostCents`, which subtract from a buyer's `netRevenueCents` (`src/farmbench/engine/elevator.ts:514-523`) — so occupancy can now flip the ranking when idle cost outweighs the freight difference. [[lat.md/events-markets#Supply shocks and competitors]]

## What is broken or missing for an AI agent

- **F-03:** `state.competitors` is seeded only when a run config is explicit or `options.competitors === true` (`src/farmbench/engine/facade.ts:157-168`); a plain `--seed 1` run has no arena, so the agent's check reports no change.
- `bookedUnits` is a constant 40% for every day and competitor (`competitor-arena.ts:98-108`), so raising a rival's intensity cannot lengthen the queue incrementally.
- `clearSharedMarket` (`src/farmbench/runner/competitors.ts:165`) still has only a validity consumer (`src/farmbench/validity/competitors.ts:15`), not the live season.

## How to fix

1. Seed the arena by default (or expose an explicit opt-in in observation) so competitor occupancy is observable in a plain run.
2. Derive `bookedUnits` from competitor behaviour/day and merge `clearSharedMarket`'s queue figures into the live season.

## Evidence

Source-verified: `competitor-arena.ts:21-23,88-108`; `facade.ts:157-168`; `logistics.ts:135-143,211,224-257,300`; `elevator.ts:514-523`; `src/farmbench/runner/competitors.ts:165`; `src/farmbench/validity/competitors.ts:15`. Fixed-seed probe unavailable (F-08). [[lat.md/community-welfare#Counterparty reputation]]
