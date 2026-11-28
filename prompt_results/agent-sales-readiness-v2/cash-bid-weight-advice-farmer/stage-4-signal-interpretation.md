# Stage 4 — Signal interpretation

## Claim under audit

Can the agent combine bid and advice into a concrete sell decision for a specific lot?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-rhythm.ts#cashBidCents`, `#weightClassAdvice` | source-verified | both reads available via `manage_markets` |
| `tools/registry/markets.ts#sell_product`, spot sale routes | source-verified | a concrete sell action exists, but it prices from the engine close, not the bid signal |
| Signal→sale binding | source-verified (absent) | no `signalRef` or bid-accepting sale route (CB-01) |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Missing link | bid/advice → sale | n/a | no route consumes the signal | n/a | n/a | n/a | n/a | `market-rhythm.ts#marketRhythmToolEntries` | source-verified (absent) |

The agent can interpret the signals mentally, but no tool accepts a bid reference or advice as a sell input. The only sale path uses the engine quote independently. **CB-01 (High)** is raised here.

## Verdict

**Not functional (source)** for signal-driven sell decision. Runtime not re-probed.

## Regression scenarios

Positive: a `signalRef` from `action=bid` is accepted by a sell action (after CB-01). Negative: no sale route consumes the bid; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
