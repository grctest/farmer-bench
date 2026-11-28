# Stage 8 — Settlement and evidence

## Claim under audit

Does a fixed-seed 365-day year show value landing in cash, receivables, NAV or buyer standing from bid/advice decisions, or is the whole signal layer cosmetic?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-rhythm.ts#cashBidCents/#weightClassAdvice` | source-verified | computed reads only; no settlement caller |
| `market-system.ts#settleLimitOrdersNight:1252-1399` | source-verified | cash on independent limit orders, not on bid signals |
| `buyer-standing.ts#recordBuyerSale:139-145` | source-verified | standing credited on settled sales |
| Fixed-seed 365-day terminal state | not re-probed | no dispatcher probe; economics not verifiable |
| Prior design notes | committed-artifact | dated evidence only |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Missing | bid/advice → sale → cash | n/a | no route | n/a | n/a | n/a | no signal-driven cash | `market-rhythm.ts#marketRhythmToolEntries` | source-verified (absent) |

The signal layer is **advisory-only by construction (CB-01, High)**: a bid/advice read never becomes cash, receivables or standing. Cash does reach the ledger through independent sale/limit-order paths, so the engine is not cosmetic overall. No fixed-seed year was probed, so signal-driven profit is **not verifiable**.

## Verdict

**Technical support: partial (source); Economics: not verifiable.** No signal-driven profitability claim.

## Regression scenarios

Positive: a bid signal followed by a sell produces cash and standing (after CB-01). Negative: the signal layer never changes cash; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
