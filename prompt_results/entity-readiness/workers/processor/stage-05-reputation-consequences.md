# Stage 5 — Reputation consequences

## Claim under audit

Do the reputation writers record the right key and does a later interaction read the updated standing?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#recordCommunityReputation:341-348` | source-verified | writes `neighbour:<id>` — correct for neighbours, not processor |
| `reputation.ts#recordWelfareReputation:325-338` | source-verified | routes to `recordProcessorStanding`, but has no live caller |
| `reputation.ts#recordProcessorStanding:301-307` | source-verified | writer with a live caller in `tools/registry/programs.ts:990` (clawback) |
| `reputation.ts#recordViolationReputation:270-293` | source-verified | writes `COUNTERPARTY.regulator` (−12 severe / −4 otherwise) |
| `reputation.ts#landlordReputationKey:167-180` | source-verified | lease → `landlordId` |
| `markets.ts:1268-1271` | source-verified | later processor sale reads the stored score |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Record | welfare/clawback tools | clawback live; welfare caller absent | `adjustReputation` writes keyed record | n/a | `state.reputation.counterparties` | `buyerStandingBefore/After` in clawback data | score changes, no cash | `reputation.ts#recordProcessorStanding` | source-verified |
| Read-back | `send_to_processing` | markets tool | prices with stored score | sale-time | score survives tick (immutable update) | `data.processorStandingScore` | adjusted receivable | `markets.ts:1268,1425` | source-verified |
| Sale credit | none | n/a | sale does not write standing | n/a | n/a | n/a | n/a | `markets.ts:1393-1406` | source-verified (absent) |

## Verdict

**Partially functional (source).** Clawback writes and sale reads work; the welfare writer is dead and the sale never credits standing. **P-02 (High)** and **P-04 (High)**. Runtime not re-probed.

## Regression scenarios

Positive: a clawback lowers the score and the next processor sale pays less. Negative: a completed sale leaves the score unchanged; test must fail after P-02 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
