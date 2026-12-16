# Findings and fixes — elevator buyer ranking

Verdict **READY-WITH-GAPS**: net-revenue ranking is live and engine-priced, but competition is
queue-only and the ranking has no standalone tool.

## F1 [Medium] Competitor occupancy never moves price or basis

- **Where:** `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` /
  `#advanceCompetitorArenaState`; consumed at `src/farmbench/tools/registry/logistics.ts:490-505`.
- **Why:** rivals only add to `queuedBu`, which changes wait and idle cost. The quoted
  `priceCentsPerBu`, basis and premium are independent of occupancy, so the headline offer does not
  react to a crowded market.
- **Fix:** add an occupancy-driven basis/scarcity term, or document queue-only competition.
- **Evidence:** source-verified.

## F2 [Medium] No standalone ranking action

- **Where:** `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` (helper only).
- **Why:** the agent can only see the ranking through `get_elevator_matrix` for its current lot and
  cannot evaluate a hypothetical load; the `dest` override bypasses it without consequence.
- **Fix:** expose a read-only `rank_haul_destinations` action and refuse unranked destination
  overrides (or price them).
- **Evidence:** source-verified.

## F3 [Low] `overrides` parameter can inject caller terms

- **Where:** `src/farmbench/tools/registry/logistics.ts:434-458`.
- **Why:** the optional `overrides` record is merged after engine terms; no live caller passes it, but
  nothing prevents a future one from injecting a basis.
- **Fix:** remove it or assert it comes from persisted engine state.
- **Evidence:** source-verified.

## F4 [Low] Successive loads re-use the same queue

- **Where:** `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives` via `rankHaulDestinations`.
- **Why:** each load is ranked against the full booked queue, not the queue remaining after earlier loads of the same day.
- **Fix:** net accepted bushels out when ranking successive loads.
- **Evidence:** source-verified.

## F5 [Low] `selectElevatorBuyer` has no live caller

- **Where:** `src/farmbench/engine/elevator.ts:705-715`.
- **Why:** a public wrapper only; `rankHaulDestinations` uses `elevatorBuyerAlternatives` directly.
- **Fix:** delete or route the caller through it.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `elevatorBuyerAlternatives` ranks on `netRevenueCents` (not headline price) with
  a documented sort order, and is called by `rankHaulDestinations`.
- **source-verified** `rankHaulDestinations` has five live tool callers and `haul_load` picks
  `ranked[0]` as the destination.
- **source-verified** Basis/premium are derived from catalog and persisted standing; caller basis,
  premium and price are echoed as ignored at settlement.
- **source-verified** Queue wait from `elevatorQueueThroughput` is priced and posted at settlement.
- **source-verified** `settle_elevator` reconciles the ticket to posted cash and fails closed.
