# Stage 1 — Orientation

The agent needs to learn that `auction` is a valid action, see bid bands and reserve guidance, and understand the deductions before calling the tool. None of that reaches the observation surface; the tool must be discovered from source or inferred.

## What works

- `manage_livestock` is registered with a state availability predicate (`src/farmbench/tools/livestock/livestock.ts:8-21`), so an agent that owns a herd sees the tool.
- `get_herd_status` publishes care ages and a sell-readiness picture from `careStatus` ([[lat.md/livestock#Herds]]); the `culls` sales slice (`src/farmbench/engine/observe-views.ts:544-565`) exposes cull class and a read quote for market-ready stock (though that slice points at `send_to_processing`, not auction).
- `reputationBand`/standing reads exist via `get_reputation` ([[lat.md/community-welfare#Counterparty reputation]]), which an agent could use to assess a buyer.

## What is broken or missing for an AI agent

- `buildObservation` has no auction/bid/reserve/shrink/yardage term. The `auctions` slice (`observe-views.ts:492-542`) is populated only from `state.machineAuctions` and `state.landAuctions` — machine and land auctions, not live animals.
- The registered `manage_livestock` description (`livestock.ts:13-18`) lists actions but does not name `auction` or `headCount`; the provider cheat-sheet is similarly thin (`src/farmbench/providers/prompt.ts#buildDayPrompt`).
- There is no auction opportunity in `visibleProfitOpportunities` (only generic `herd → manage_livestock`, `src/farmbench/engine/profit-opportunities.ts:133-136`), so nothing tells the agent an auction is available or what reserve/fee schedule applies.
- `manage_markets action=bid` prices crops (`src/farmbench/tools/registry/market-rhythm.ts`), not live animals, so there is no legitimate quote tool for this channel.

## How to fix

- Add an `auction` field to the sales observation slice with base value, reserve, fee schedule, shrink and enabling tool `manage_livestock` plus the required `action:'auction'`/`headCount` arguments.
- Name `auction` and `headCount` in the tool description and provider hint; add an auction opportunity with a pre-sale quote.

## Evidence

- `src/farmbench/tools/livestock/livestock.ts:8-21`; `src/farmbench/engine/observe-views.ts:492-565`; `src/farmbench/engine/profit-opportunities.ts:133-136`; `src/farmbench/engine/observe.ts#buildObservation`. [[lat.md/tools#Observations]] [[lat.md/events-markets#Markets and prices]]
- Probe availability: `--seed 1` blocked by EIO; no auction quote was observed.
