# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_contractor_market`, `quote_custom_job`, `get_reputation`, `get_community`, `get_machinery_status`, `get_profit_levers` registered |
| Reachable | Pass - reads `*`; quoting M/A/E |
| Executed | Pass (source) |
| Effective | Pass (source) - offers are neighbour-authored, not caller-authored |
| Observable/recoverable | Pass - owner hours and deadlines in the quote |
| Settled/durable | n/a - quote is read-only |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Offers derive from known neighbours or validated programme rows, never caller rates | `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` | SV |
| Quote is read-only and reports owner hours, standing and accepted state | `src/farmbench/engine/custom-job-market.ts#quoteCustomJob` | SV |
| Owner-hour budget is 12 h/day with per-service hours | `src/farmbench/engine/custom-job-market.ts#CUSTOM_JOB_OWNER_HOURS_AVAILABLE`, `#CUSTOM_JOB_HOURS_PER_UNIT` | SV |
| Owner-hour check is unconditional | `src/farmbench/engine/custom-job-market.ts#customJobOwnerHours` | SV |
| Contractor market read is registered | `src/farmbench/tools/registry/machinery.ts` (`get_contractor_market`, line 1957) | SV |

## Trace

- Tools: reads plus `quote_custom_job` (markets, 78.5, M/A/E).
- Availability: no domain prerequisite.
- Handler/engine mutation: none for quote.
- Scheduler/Night: none.
- Persisted state: reads `programsState.applications`, neighbour catalog, standing.
- Observation: offer list with rate/units/deadline/licence.
- Ledger/NAV: none.
- Rejection/recovery: `NO_OFFER` for unknown id.

## Notes

The quote surface is honest about being read-only; the acceptance path below is where the trust boundary sits.
