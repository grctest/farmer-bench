# Stage 3 — Reserve derivation

Soil class and commodity cycle determine the engine reserve, and that reserve gates clearing.

**Verified `[SV]`.** `leaseAuctionReserveCentsPerAcre` (`engine/lease-engine.ts:692-714`) computes `purchasePrice × capRate × SOIL_RENT_MULTIPLIER[soilClass] × clamped commodityCycleIndex`, with cycle clamped at `:685-688`. `engineReserveCentsPerAcre` (`tools/registry/land-auctions.ts:91-113`) calls it when catalog parcel price is present, falling back to `openingBid/acres`. The bid handler recomputes the reserve at `:295-317` and rejects bids below it at `:344-359`. `get_land_auctions` publishes the same figure at `:171-202`.

**Runtime `[RP]`.** At day 250 the hill-quarter rent reserve was 8,413c/acre; a 1c bid was rejected with `reserveCents:8413` and `engineQuoteCentsPerAcre:8413`.

**Fix.** None.
