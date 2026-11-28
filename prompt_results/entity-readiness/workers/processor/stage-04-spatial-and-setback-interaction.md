# Stage 4 — Spatial and setback interaction

## Claim under audit

Does the processor interaction use neighbour spatial flags (`distance_km`, `bearing`, `sensitive_crop`, `water_body`) where a documented drift/setback seam requires them, and does welfare move processor standing read by a later sale?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `catalog/data/community/neighbours.json` | source-verified | neighbour rows carry spatial fields; none is a processor |
| `markets.ts#send_to_processing` | source-verified | `:1172-1234` uses slot capacity, `herdWelfare`, weight bounds, transport settlement — no neighbour spatial flag |
| `reputation.ts#recordWelfareReputation` | source-verified | `:325-338` signature `(state, herdId, welfareScore)`; no spatial fields |
| `reputation.ts#recordCommunityReputation` | source-verified | `:341-348` uses `neighbour:<id>`, not a processor key |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Spatial | no processor spatial seam | n/a | welfare/weight/transport are state-derived | n/a | `state.livestock`, `state.market` | `deliveryAcceptance.reasons` | n/a | `markets.ts:1288-1343` | source-verified |
| Welfare→standing | intended writer `recordWelfareReputation` | no live tool caller | delegates to `recordProcessorStanding` | n/a | `state.reputation.processor` | generic counterparty slice | later sale reads standing | `reputation.ts:325-338` | source-verified |

**Scope note:** the prompt's spatial flags belong to the neighbour/water setback seams, not to the processor reputation key. No processor-specific setback is documented in the design docs (`lat.md/community-welfare#Counterparty reputation`, `lat.md/land-water#Leases`), so there is no missing processor spatial mechanic to report here. The material gap is the absent welfare call-site (P-04).

## Verdict

**Not applicable (source)** for processor spatial flags; **partially functional** for welfare→standing. Runtime not re-probed.

## Regression scenarios

Positive: a welfare event with score ≥50 moves processor standing +1 and the next sale reprices (after P-04 fix). Negative: a welfare event leaves standing unchanged; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
