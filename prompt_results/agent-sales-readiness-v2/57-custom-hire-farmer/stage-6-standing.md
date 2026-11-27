# Stage 6 — Standing

The agent needs the standing hit from late/failed custom work to change real buyer or community standing and therefore future terms. **The reputation score does move, but it lives under a client key no sale path prices, and community neighbour standing is never touched.**

## What works

- `customWorkStandingHit` (`src/farmbench/engine/ancillary-income.ts:172-182`) is called live and `adjustReputation` writes the score (`src/farmbench/tools/registry/finance.ts:1986-1995`); the result reports `standingHit` and `clientId` (`:2013`). [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- Reputation scores, bands and the score-based price/terms multipliers are real state and helpers (`src/farmbench/engine/reputation.ts:18-40,61-67,95-111`), and `buildObservation` surfaces reputation records (`src/farmbench/engine/observe-views.ts:1990-1995`), so a score change is observable.
- `ancillaryDominanceGuard` also emits a high-severity notice when caps are hit (`finance.ts:1957-1974`), giving the agent a non-price consequence for over-use of the channel.

## What is broken or missing for an AI agent

- **F-03 — the client key is not a priced counterparty.** `adjustReputation(working, clientId, ...)` uses `clientId`, which defaults to `'custom_work_client'` or a caller string such as `neighbour:<id>` (`finance.ts:1814-1818,1989-1994`). `COUNTERPARTY` (`reputation.ts:18-28`) has no neighbour key; the live priced path is `counterpartySalePriceCents(... COUNTERPARTY.elevator ...)` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:151-155`). No sale or term calculation reads the client key, so the score drop changes no price and no contract term.
- **F-03 — community standing is a separate seam.** `adjustNeighbourStanding`/`communityStandingMultiplier` (`src/farmbench/engine/community.ts#adjustNeighbourStanding`) is never called from `record_ancillary_income`, so neighbour complaints and local access are unaffected despite the `neighbour:` key shape. [[lat.md/community-welfare#Community and welfare#Community standing]]
- **F-02 — the hit disappears on the cap-exhausted path.** The standing block sits after the early return (`finance.ts:1850-1870` vs `:1986-1995`), exactly the case where an over-booked agent most needs the deterrent.
- **F-03 — no standing delta in the observation slice.** `buyerStanding` in `customHire` (`observe-views.ts:775`) is a generic readout; per-job `standingHit`/`clientId` appear only in the one-off settlement result.

## How to fix

1. Route custom-work clients to a counterparty id that a sale path actually prices, or add a neighbour-buyer sale path whose quote consumes the client score.
2. Call `adjustNeighbourStanding` for `neighbour:*` clients so the community multiplier moves, and expose `buyerStandingAfter`/`neighbourStandingAfter` in both the result and observation.
3. Move the standing update above the cap-exhaustion early return (F-02).

## Evidence

Source-verified: `ancillary-income.ts:172-182`; `finance.ts:1814-1818,1850-1870,1986-1995,2013`; `reputation.ts:18-40,61-67,95-111`; `markets-tool-sell-spot.ts:151-155`; `observe-views.ts:764-779,1990-1995`; `src/farmbench/engine/community.ts#adjustNeighbourStanding`. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]] No fixed-seed probe result is available (F-10).
