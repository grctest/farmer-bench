# Stage 4 — Standing

Question: does standing dock translate into economics?

## Design intent

`lat.md/community-welfare.md` and `lat.md/compliance-trade.md` define standing consequences and market terms.

## What works (source-verified)

- `communityStandingMultiplier` (`:129`) and `communityTermsMultiplier` (`:137`) are real multipliers; `communityStandingNavHint` (`:1223`) books standing into NAV; `scoring.ts` includes a standing Cents term. Standing is not a cosmetic number.

## What is broken / missing for an AI agent

- The cash lever is narrow: only neighbour-gated spot sales use it (`tools/registry/community.ts:858`); generic outlets in `engine/markets.ts` ignore it. The multiplier is also mild (0.95–1.05), so a large standing collapse barely moves revenue (finding 1).

## How to fix

Apply `communityTermsMultiplier(averageCommunityStanding(state))` in the generic spot/elevator outlet and widen the multiplier band if standing is meant to be global reputation.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: adjustNeighbourStanding (:494) and communityStandingMultiplier (:136) feed economics.
