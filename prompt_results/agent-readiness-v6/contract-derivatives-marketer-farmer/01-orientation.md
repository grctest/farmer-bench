# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_market_prices`, `manage_markets`, `get_market_standing`, `get_options`, `get_profit_levers` registered |
| Reachable | Pass - `*` reads; `manage_markets` M/A/E |
| Executed | Pass (source) |
| Effective | Pass (source) - offers, bids, positions and margin from state |
| Observable/recoverable | Pass |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Market rhythm status reads persisted seam | `src/farmbench/engine/market-rhythm.ts#marketRhythmStatus` | SV |
| Cash bid is a noisy daily read | `#cashBidCents` | SV |
| Options read publishes positions | `src/farmbench/tools/registry/advanced-systems.ts` (`get_options`) | SV |
| Marketing standing resolves to one counterparty key | `src/farmbench/engine/buyer-standing.ts#resolveBuyerStandingKey` | SV |

## Trace

- Tools: reads plus `manage_markets` enable/calendar/bid.
- Availability: none for reads.
- Mutation: enable stamps rhythm.
- Night: report days at Night.
- Persisted state: `extendedSystems.marketRhythm`.
- Observation: offers, bids, positions.
- Ledger/NAV: none.
- Rejection: unknown report id.

## Notes

Cash bids and supply-shock reads are advisory, not settlement authorities.
