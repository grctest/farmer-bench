# Stage 6 — Missed windows

Delivery-window misses must penalize realized net revenue, not just write a number.

## Intended behavior

`lat.md/marketing-channels#Elevator and freight` describes delivery windows and penalties for misses.

## What works now (source-verified)

- **F-05 FIXED:** `src/farmbench/tools/registry/logistics.ts:752-768` folds `counterpartyStanding[dest]` into `buyerScore` and computes `deliveryMissPenaltyCents(state.programsState.funds, dest)` from a published fund marker; the v3 "standing drops but price unchanged" defect is closed in current source.
- Miss detection remains in `src/farmbench/engine/market-system.ts` (`applyDeliveryWindowMisses`).

## What is broken or missing now

- No v3 F-05 blocker remains. The exact cash delta was a v3 probe result and was not re-probed; current state is source-verified.

## Exact fixes

1. (Optional hardening) assert in a seed-1 regression that a missed window reduces the next settlement's net revenue, now that the penalty path exists.

## v3 finding closed here

F-05 — missed delivery windows now change price (`logistics.ts:752-768`).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
