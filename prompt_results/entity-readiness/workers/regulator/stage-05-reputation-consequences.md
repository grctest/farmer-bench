# Stage 5 — Reputation consequences

## Claim under audit

Do the reputation writers record the right key and does a later interaction read the updated regulator standing?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#recordViolationReputation:277-292` | source-verified | writes `COUNTERPARTY.regulator`, marks keyed by violation kind + day |
| `reputation.ts#recordCommunityReputation:341-348` | source-verified | `neighbour:<id>` (not regulator) |
| `reputation.ts#recordWelfareReputation:325-338` | source-verified | processor key (not regulator) |
| `reputation.ts#landlordReputationKey:167-180` | source-verified | lease → `landlordId` (not regulator) |
| `buyer-standing.ts#regulatorComplianceFactor:63-72` | source-verified | later sale reads persisted regulator score |
| `reputation.ts#adjustReputation:212-222` | source-verified | suppression branch unreachable (R-01) |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Record | compliance / inspection tools | live handlers at `compliance.ts:369`, `compliance-night.ts:119` | `adjustReputation` writes regulator record + mark | Night compliance | `state.reputation.regulator` | penalty notice | score change; no cash from score alone | `reputation.ts#recordViolationReputation` | source-verified |
| Read-back | any priced sale | all sale outlets | price × compliance factor | sale-time | score survives tick | generic counterparty slice | realized cash changes | `buyer-standing.ts:100-116` | source-verified |

`adjustReputation` also increments `violations` on negative deltas (`:228`) and records `lastReason`/day/year (`:229-231`). The one-hit-per-day guard is the open R-01 defect.

## Verdict

**Partially functional (source).** Write and read-back are real; suppression is dead. **R-01 (Medium)**. Runtime not re-probed.

## Regression scenarios

Positive: one breach lowers the score and a later sale pays less. Negative: two same-day breaches double-charge; test must fail after R-01 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
