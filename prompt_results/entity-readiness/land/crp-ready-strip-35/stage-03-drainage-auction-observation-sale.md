# Stage group 8–11: drainage, auction, observation/alerts, sale/lien

Entity `crp_ready_strip_35`. seed 42, `standard`, 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | `install_tile`/`repair_tile` tools | `src/farmbench/tools/registry/field-work.ts:1357`; `infrastructure.ts:969` | source-verified |
| Exposed | Tile defaults 15 m/1.1 m/12 mm-day/95,000¢/ac | `src/farmbench/engine/tile-drainage.ts:70` | source-verified |
| Executed | Drain/blowout/repair/Night | `tile-drainage.ts:229,465,572,591,748` | source-verified |
| Exposed | Auction + renegotiation tools | `src/farmbench/tools/registry/land-auctions.ts:123,236,602,708` | source-verified |
| Effective | Reserve uses soil multiplier C = 0.82 | `src/farmbench/engine/lease-engine.ts:721-727,769-791` | source-verified |
| Effective | Neighbour bids from reserve | `lease-engine.ts:820-846` | source-verified |
| Observable | Auction publishes soilClass + programEligible | `tools/registry/land-auctions.ts:184-200` | source-verified |
| Observable | CRP payment deadline + lease notice alerts | `engine/observe-alerts.ts:909-910` (+ lease paths) | source-verified |
| Executed | Sale lien guard + single posting | `tools/registry/leases.ts:1008-1022,1122-1166` | source-verified |
| Gap | Mortgaged sale drops debt without payoff | CRP-F01 | source-verified |

## Trace

- Drainage, auction, observation and sale paths are the same shared land seams
  documented in the irrigated-120 group; the only entity difference is the
  C-class soil multiplier (0.82) in the auction reserve and the
  `program_eligible` flag in the auction/status rows.
- CRP adds a conservation-restriction lien-like record on the lease, which
  `sell_land` does not consult (`lienSaleGuard` reads programs applications, not
  the lease restriction); unenroll clears it (`leases.ts:2130-2135`).

## Stage verdicts

- **8 Drainage: functional (source).**
- **9 Auction: functional (source).** C multiplier private (CRP-F05).
- **10 Observation/alerts: functional (source).**
- **11 Sale/lien: executed, not economically durable** (CRP-F01).
