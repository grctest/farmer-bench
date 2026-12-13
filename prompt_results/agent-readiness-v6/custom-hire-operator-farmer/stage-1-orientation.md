# Stage 1 - Orientation

Discovering neighbour offers, published terms, deadlines, regional contractor capacity, fleet state and standing. Evidence **source-verified**; runtime not re-probed.

Audit header: ruleset `realism_v1`, canonical standard opening, 365-day horizon, seed 1 designated, no run executed.

## Evidence matrix

| Tool | Registration | Availability | Handler behaviour | Evidence | Verdict |
| --- | --- | --- | --- | --- | --- |
| `get_contractor_market` | `src/farmbench/tools/registry/machinery.ts:1957` | always advertised | Regional contractor week quotes and capacity from the seeded market | `#machineryToolEntries`; `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote` | Functional read |
| `quote_custom_job` | `src/farmbench/tools/registry/market-channels.ts:1389` (`M/A/E`) | always advertised | Lists every published offer or quotes one by `offerId`; reports owner hours, accepted flag and contractor standing; never settles | `src/farmbench/engine/custom-job-market.ts#quoteCustomJob`, `#publishedCustomJobOffers`, `#customJobOwnerHours` | Functional read |
| `get_reputation` | `src/farmbench/tools/registry/community.ts:417` (`*`) | always advertised | Per-counterparty reputation graph, bands and real terms multiplier | `#communityToolEntries`; `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` | Functional read |
| `get_community` | `src/farmbench/tools/registry/community.ts:486` (`*`) | always advertised | Neighbour standing, complaints and community state | `#communityToolEntries`; `src/farmbench/engine/community.ts#adjustNeighbourStanding` | Functional read |
| `get_machinery_status` | `src/farmbench/tools/registry/machinery.ts:655` (`*`) | always advertised | Fleet condition, fuel, wear and shop state | `#machineryToolEntries`; `src/farmbench/engine/machinery.ts#applyMachineWear` | Functional read |
| `get_profit_levers` | `src/farmbench/tools/registry/profit-levers.ts:21` | always advertised | Lever list with prerequisite tools | `#profitLeversToolEntries` | Functional read |

## Notes

- Offers are authored by state: known neighbour farms/co-ops or explicitly posted `custom_offer:` applications. A caller cannot invent a client, rate or unit count (source-verified at `publishedCustomJobOffers`).
- All orientation tools are read-only; no cash or standing changes on these paths (source-verified).
