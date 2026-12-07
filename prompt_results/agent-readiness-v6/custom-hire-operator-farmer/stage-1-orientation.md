# Stage 1 — Orientation

Tools: `get_contractor_market`, `quote_custom_job`, `get_reputation`, `get_community`, `get_machinery_status`, `get_profit_levers`. Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | All read tools registered (`get_contractor_market` in machinery registry; `get_reputation`/`get_community` in community registry) | source-verified | `src/farmbench/tools/registry/machinery.ts:1918`; `community.ts:406,475`; `market-channels.ts:1273` |
| Reachable | Phase-free reads; contractor market exposes capacity | source-verified | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Executed | `quoteCustomJob` is a pure read; `publishedCustomJobOffers` mutates nothing | source-verified | `src/farmbench/engine/custom-job-market.ts#quoteCustomJob:289`, `#publishedCustomJobOffers:222` |
| Effective | Offers expose rate, units, hours, deadline, licence and buyer standing | source-verified | `custom-job-market.ts:222-322` |
| Observable/recoverable | Offers list an `offerId` that booking tools consume | source-verified | `market-channels.ts:1273-1284` |
| Settled/durable | N/A (read-only) | — | — |
| Repeatable/economical | N/A | — | — |

## Trace

- **Tool/schema:** reads only.
- **Registration/availability:** `*`/`M/A/E` reads as registered; no prerequisite.
- **Handler:** `quoteCustomJob`, `getBuyerStanding`, machinery/community views.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** none.
- **Observation/alert:** offers and standing are the discovery surface.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers`, `#quoteCustomJob`.

## Verdict

Fully functional as discovery. Offers are derived from neighbours/program applications, not caller-supplied clients (though their deadlines slide; see stage 3).
