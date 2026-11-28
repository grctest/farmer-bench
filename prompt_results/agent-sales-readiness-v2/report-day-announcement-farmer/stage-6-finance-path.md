# Stage 6 — Finance path

## Claim under audit

Does `createFinanceSystem` settle an announcement-driven price change into a real cash or receivable effect?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `finance-system.ts#createFinanceSystem` | source-verified | nightly cash/receivable settlement from `state.ledger` |
| `markets-tool-sell-spot.ts:561-566,755` | source-verified | sale posts cash at engine unit price |
| `buyer-standing.ts#recordBuyerSale:139-145` | source-verified | settled sale credits standing |
| `ledger.ts#postLedgerEntry` | source-verified | balanced postings |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | sale after a report step | markets tools | quote reflects stepped close | Night finance pass | `state.ledger`, `state.finance` | sale data | cash/receivable at stepped price | `finance-system.ts#createFinanceSystem`, `markets-tool-sell-spot.ts` | source-verified |

A report step changes the quoted close, and any sale settled after it posts cash at that engine-derived close, so the announcement effect is not cosmetic. No separate finance-system defect found.

## Verdict

**Fully functional (source)** for settlement of the stepped quote. Runtime not re-probed.

## Regression scenarios

Positive: a sale after a favorable report posts more cash than one before. Negative: the stepped close never reaches a sale; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
