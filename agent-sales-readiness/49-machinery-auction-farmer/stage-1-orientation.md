# Stage 1 — Orientation

Before listing, the agent needs to see the machines it can auction (condition, hours, book basis), any open listings, and some guidance on what hammer and reserve are realistic. The machine reads are live and phase-safe, but the auction-specific view is absent: `buildObservation` publishes no auction lots, reserve guidance or hammer estimate, and `get_machinery_status` deliberately omits the book value the hammer is computed from. The agent must set a reserve blind.

## What works

- `get_machinery_status` is a live `phase:'*'` read that returns per-machine `machineId`, `condition`, `engineHours`, `outOfService`, `hoursUntilService`, `grounded`, `delivered` and more (`src/farmbench/tools/registry/machinery.ts:154-256`, machine map at `:209-252`). Condition and hours are exactly two of the five hammer inputs. [[lat.md/tool-catalog#Tool catalog#Machinery and labor]]
- `get_observation` publishes pending inputs, work orders, notices, opportunities and alerts through `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:895`), including a `floodProtected.machines` count (`:952-960`). [[lat.md/tools#Observations]]
- The seed-1 probe read the bought machine as `condition 58`, `engineHours 2000`, `book(purchaseCostCents) 945000`, and confirmed `listTools({phase:'morning'})` exposes `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction`.

## What is broken or missing for an AI agent

- **No auction view in the observation.** `buildObservation` (`observe.ts:895-1034` and onward) contains zero matches for `auction`, `listing`, `reserve` or `hammer`; there is no `machineAuctions` projection and no alert source for an open, failed-relist or sold listing. The agent cannot see auction lots or reserve guidance through [[lat.md/tools#Observations]].
- **The book basis is hidden.** `get_machinery_status` (`:209-252`) returns condition and hours but not `purchaseCostCents` or `resaleValueCents`. `auctionRealisedGrossCents` uses `purchaseCostCents ?? resaleValueCents` as its book (`machinery-auction.ts:156`; `machinery.ts:926`), so the agent cannot pre-compute the hammer it is being asked to reserve against.
- **No pre-listing quote tool.** The hammer estimate only appears in the *result* of `settle_machine_auction` (`machinery-auction.ts:183,269`), i.e. after the sale attempt. There is no `get_auction_quote` that calls `auctionRealisedGrossCents` read-only, so reserve guidance never exists before the listing.
- **No read tool recovers a listing.** State stores `state.machineAuctions` (`state/types.ts:466-467`; validated by `invariants-foundation.ts:539-571`) but the only registry tools are the three mutations (`registry/machinery-auction.ts:25,111,284`); if the agent loses the returned `listingId` it cannot re-discover an open or `not_sold` auction.

## How to fix

- Add a `get_auction_quote` read tool that calls `auctionRealisedGrossCents` and `auctionSettlement` with state-derived seed/day/book and returns `grossCents`, `noisePct`, `netCents` plus a recommended reserve band, without mutating state.
- Extend `get_machinery_status` (`registry/machinery.ts:209-252`) with `bookCents = purchaseCostCents ?? resaleValueCents` so the agent can see the hammer basis.
- Project `state.machineAuctions` into `buildObservation` (`observe.ts:895`) as an `auctions` array (`id`, `machineId`, `status`, `reservePriceCents`, `realisedPriceCents`, `relistCostCents`) and add a `get_machine_auctions` read tool; surface a `not_sold` alert with `enablingTool: 'relist_machine_auction'`.

## Evidence

Source-verified: `observe.ts:895-1034` (zero auction matches), `registry/machinery.ts:154-256`, `machinery-auction.ts:156,183,269`, `state/types.ts:466-467`, `invariants-foundation.ts:539-571`, `registry.ts:162`. Seed-1 probe: status read `condition 58 / hours 2000 / book 945000`; `listTools` exposed all three auction tools. See folder README for probe method. [[lat.md/machinery-labor#Acquisition and auctions]] [[lat.md/tool-domains#Registry groups]]
