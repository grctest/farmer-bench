# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_specialty_terms`, `get_crop_guide`, `get_input_market`, `get_field_status`, `get_profit_levers` registered |
| Reachable | Pass - phase `*` reads |
| Executed | Pass (source) |
| Effective | Pass (source) - terms and market reads derive from catalog/state |
| Observable/recoverable | Pass - enabling tools named by levers |
| Settled/durable | n/a - read-only |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Specialty terms read is registered | `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` | SV |
| Crop guide and field status are phase-`*` reads | `src/farmbench/tools/registry/observability.ts#getCropGuide`, `#getFieldStatus` | SV |
| Input market quote is state-derived | `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` | SV |
| Profit levers are a validated catalog list | `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`, `#assertOpportunityAvailabilityCoverage` | SV |

## Trace

- Tools: read-only; phases `*`.
- Availability: no prerequisite domain.
- Handler/engine mutation: none.
- Scheduler/Night: none.
- Persisted state: reads `programsState`, crop catalog, field state.
- Observation: these are the discovery surface for contract documents and seed SKUs.
- Ledger/NAV: none.
- Rejection/recovery: unknown ids rejected by shared handlers.

## Notes

Reference guidance is not proof of this farm's economics; the premium/delivery terms read here are the same catalog the settlement path uses (`ipPremiumCents`, `MAX_IP_PREMIUM_CENTS_PER_BU`).
