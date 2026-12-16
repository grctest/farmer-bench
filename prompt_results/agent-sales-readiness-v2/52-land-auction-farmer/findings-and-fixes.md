# Findings and fixes - land auction

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## Medium

### F52-1 - Sale-lot reserve is catalog, not soil/cycle; engine quote is display-only
- `src/farmbench/tools/registry/land-auctions.ts:362-380`: `engineReserveCentsPerAcre` is computed, but for non-rent lots the gate is `definition.reserve_price_cents ?? opening_bid_cents`.
- `get_land_auctions` (`:174-201`) publishes both figures without saying which gates.
- Fix: name the gate reserve explicitly and mark the other advisory, or gate on `max(catalog reserve, engine quote)`.

### F52-2 - Unit labels lie for sale lots in the sealed-bid helper
- `src/farmbench/engine/lease-engine.ts#settleLeaseAuction` (`:909-974`) fields are named `...CentsPerAcre`; `land-auctions.ts:429-435` passes total reserve and total bid for sale lots, and `:442` stores the total in `currentBidCents`.
- Fix: make the helper unit-explicit (e.g. `reserveCents`, `agentBidCents` with a `unit` field) or convert to per-acre at the boundary.

## Low

### F52-3 - Neighbour bids are seed-independent
- `lease-engine.ts#stableUnitInterval` (`:830-836`) hashes only the neighbour id; no run seed or RNG stream is consumed.
- Effect: different seeds with the same neighbours/market give identical bids, so the auction is not part of seed-driven variation.
- Fix: mix the run seed into the appetite hash if seed variation is intended.

### F52-4 - "Clearing" bid is not the settled price
- `settleLeaseAuction` reports `clearingBidCentsPerAcre = max(agent, top)` (`:933-936`) while a rent win sets `annualRentCentsPerAcre: bidCents` (`land-auctions.ts:516,561`).
- Fix: rename to `topBidCentsPerAcre` or switch to a second-price settlement.

## Passing checks (no finding)

- `get_land_auctions` and `bid_on_land_auction` are both exposed and reachable (`land-auctions.ts:120-660`).
- `settleLeaseAuction` has one live caller, the bid tool (`:429`).
- Below-reserve and outbid bids mutate nothing and return explicit codes (`:404-422`, `:457-484`).
- Caller price keys ignored and echoed (`:381-385`, `:568`, `:657`).
- Rent and sale wins both mutate cash/lease/parcel/field state (`:494-660`).
