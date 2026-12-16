# Stage 9 — Auction and neighbour competition (`home_place_40`)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Reserve single-sourced | `LEASE_AUCTION_PRICING` in `lease-engine.ts` is the public pricing object; `engineReserveCentsPerAcre` prices soil/cycle | Pass |
| Soil multipliers | A+ 1.12, A 1.07, B+ 1.01, B 0.96, C 0.82 (`SOIL_RENT_MULTIPLIER`) | Pass |
| Bounds | `AUCTION_CAP_RATE = 0.032`, commodity cycle clamped 0.6–1.4 | Pass |
| Caller cannot forge a win | `bid_on_land_auction` compares the bid against the engine reserve and neighbour bids; caller price args are ignored | Pass |
| Published rent equals bid gate | For rent lots whose parcel has a purchase price, the gate is the engine reserve while the published rent can be `definition.rent_cents_per_acre` | **Gap (LAND-C)** |

Finding **LAND-C** (Medium, prompt HP-02): an auction row can show a rent that is not the number the bid must clear. Fix: publish the exact `reserveCents` used by the gate (and label the catalog figure separately). Positive regression: displayed reserve equals `AUCTION_BELOW_RESERVE.suggestedBidCents`. Negative regression: a below-reserve bid still refuses.
