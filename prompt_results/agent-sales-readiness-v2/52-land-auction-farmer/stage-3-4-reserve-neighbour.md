# Stages 3-4 - Reserve derivation and neighbour bids

## Stage 3 - Reserve derivation
`leaseAuctionReserveCentsPerAcre`: do soil and commodity cycle actually
determine the reserve?

| Gate | Evidence | Class |
|---|---|---|
| Formula | `price * capRate * soilMultiplier * cycle`, min 1 (`lease-engine.ts:769-791`) | source-verified |
| Soil input | `SOIL_RENT_MULTIPLIER[soilClass]` (`lease-engine.ts:786`) | source-verified |
| Cycle input | `clampCommodityCycleIndex` (`lease-engine.ts:785`) | source-verified |
| Caller | `engineReserveCentsPerAcre` (`land-auctions.ts:93-115`) | source-verified |
| Gates rent/renewal reserve | `reserveCents = isRent ? engineReservePerAcre : (definition.reserve_price_cents ?? opening_bid)` (`land-auctions.ts:307-309`) | source-verified |
| Gates sale reserve? | **No** - sale uses catalog reserve; engine quote only reported (`land-auctions.ts:310-316`) | source-verified |

**Result: functional for rent/renewal, advisory for sale lots.** An agent buying
land at auction cannot derive the reserve from soil and cycle; it is given by
the catalog while `engineReserveCentsPerAcre` is informational (finding LA-2).

## Stage 4 - Neighbour bids
`neighbourAuctionBids`: are bids deterministic under `--seed 1` and consumed by
clearing?

| Gate | Evidence | Class |
|---|---|---|
| Deterministic | appetite from `stableUnitInterval(neighbour.id)` hash, standings/distance from state (`lease-engine.ts:807-869`) | source-verified |
| Seed-dependent? | **No** - no `seed` argument; the run seed cannot change bids | source-verified |
| Consumed by clearing | `settleLeaseAuction` calls `neighbourAuctionBids` (`lease-engine.ts:900-907`) | source-verified |
| Neighbour source | `state.neighbours` mapped in the tool (`land-auctions.ts:363-375`) | source-verified |
| Kind filter | only `kind === 'farm'` or undefined bid (`lease-engine.ts:838-841`) | source-verified |

**Result: deterministic, but seed-independent.** The prompt's "deterministic
under `--seed 1`" is satisfied trivially; the seed has no influence (finding
LA-1, Low).
