# Stage 3 — Standing and effect

## Claim under audit

Do `DEFAULT_REPUTATION_SCORE=50`, band/multipliers and `adjustReputation` change real price/terms from the regulator's persisted standing rather than a caller label?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#reputationPriceMultiplier:106-109` | source-verified | 50→1.000, 0→0.950, 100→1.050 |
| `reputation.ts#reputationTermsMultiplier:112-114` | source-verified | 50→1.000, 0→0.900, 100→1.100 |
| `buyer-standing.ts#REGULATOR_COMPLIANCE_WEIGHT:60` | source-verified | `0.25` share of regulator price carried into buyer terms |
| `buyer-standing.ts#regulatorComplianceFactor:63-72` | source-verified | `1 + (regPrice-1)*0.25`, rounded 4 dp; neutral = 1 |
| `buyer-standing.ts#getBuyerStanding:100,112,115` | source-verified | factor multiplies both `priceMultiplier` and `termsMultiplier` |
| Live consumers | source-verified | every priced sale outlet calls `getBuyerStanding` (e.g. `markets-tool-sell-spot.ts:365-368`) |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | any priced sale | markets/direct/elevator tools | quote × compliance factor | sale-time | `state.reputation.regulator` | generic counterparty slice | realized cash/receivable changes | `buyer-standing.ts:63-72,100-116` | source-verified |

At score 0: regulator price 0.950 → factor 0.9875 → a buyer's price multiplier is cut by ~1.25% (bounded); at 100: factor 1.0125. Callers cannot supply a score/band/multiplier; all derived from persisted state.

## Verdict

**Fully functional (source)** for price/term effect — the stale "write-only" condition is **resolved**. Runtime not re-probed.

## Regression scenarios

Positive: after regulator standing drops, the same lot sells for less at a buyer outlet. Negative: a forged compliance factor argument changes the quote; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
