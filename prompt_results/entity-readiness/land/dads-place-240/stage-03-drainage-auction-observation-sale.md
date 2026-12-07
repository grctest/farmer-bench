# Stage group 8–11: drainage, auction, observation/alerts, sale/lien

Entity `dads_place_240`. seed 42, `standard`, 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | `install_tile`/`repair_tile` | `tools/registry/field-work.ts:1357`; `infrastructure.ts:969` | source-verified |
| Exposed | Tile defaults 15 m/1.1 m/12 mm-day/95,000¢/ac | `engine/tile-drainage.ts:70` | source-verified |
| Executed | Drain/blowout/repair/Night | `tile-drainage.ts:229,465,572,591,748` | source-verified |
| Exposed | Auction + renegotiation tools | `tools/registry/land-auctions.ts:123,236,602,708` | source-verified |
| Effective | Reserve uses B+ multiplier 1.01 | `engine/lease-engine.ts:721-727,769-791` | source-verified |
| Effective | Neighbour bids | `engine/lease-engine.ts:820-846` | source-verified |
| Observable | Auction publishes soilClass (no features for this parcel) | `tools/registry/land-auctions.ts:184-200` | source-verified |
| Executed | Lien guard + single sale posting | `tools/registry/leases.ts:1008-1022,1122-1166` | source-verified |
| Gap | Mortgaged sale drops debt without payoff | DAD-F01 | source-verified |

## Stage verdicts

- **8 Drainage: functional (source).**
- **9 Auction: functional (source).** B+ multiplier private (DAD-F04).
- **10 Observation/alerts: functional (source).**
- **11 Sale/lien: executed, not economically durable** (DAD-F01).
