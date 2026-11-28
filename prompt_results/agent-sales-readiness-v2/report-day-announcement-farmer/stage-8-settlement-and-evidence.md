# Stage 8 — Settlement and evidence

## Claim under audit

Does a fixed-seed 365-day year show the announcement value landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic (the named suspect seam)?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-rhythm.ts:103-121` | source-verified | report step reaches `pricesCents`, which sales quote |
| `markets-tool-sell-spot.ts:561-566,755` | source-verified | cash posted at engine quote |
| `buyer-standing.ts#recordBuyerSale:139-145` | source-verified | sale credits standing |
| `scoring.ts#scoreFarmRun` | source-verified | NAV from ledger |
| Fixed-seed 365-day terminal state | not re-probed | no dispatcher probe; economics not verifiable |
| Prior design notes | committed-artifact | dated evidence only |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | post-report sale | live tools | cash + standing | Night finance/rhythm | `state.ledger`, `state.reputation` | sale data + report notice | cash/receivable/NAV | `market-rhythm.ts`, `markets-tool-sell-spot.ts` | source-verified |

The named suspect seam ("rhythm off by default so report days never move a default run") is **stale** for dispatcher runs — rhythm is on by default (RPT-01). The effect is not cosmetic at code level. A fixed-seed year was not probed, so realized announcement profit is **not verifiable**.

## Verdict

**Technical support: partial (source); Economics: not verifiable.** No entity-profitability claim.

## Regression scenarios

Positive: a `--seed 1` year shows report notices and cash changes on post-report sales. Negative: report days leave cash unchanged; test must fail (requires authorized probe).

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
