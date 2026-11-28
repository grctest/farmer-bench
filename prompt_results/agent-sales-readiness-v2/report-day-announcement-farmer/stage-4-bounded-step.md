# Stage 4 — Bounded step

## Claim under audit

Does `reportStepBps` produce a seeded step within the published band on each report day?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-rhythm.ts#reportStepBps:60-68` | source-verified | `uniform(seed,'markets.report',day,'report:<id>',0)`; result `(draw−0.5)·2·bandBps`, rounded — bounded by band |
| Caller | source-verified | `advanceMarketRhythmNight:98` passes each report's `bandBps` |
| Applied | source-verified | `:104-109` multiplies the current price by `(1 + bps/10_000)`, floored at 1 |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | no caller day/bps argument | n/a | seeded bounded step to close | `advanceMarketRhythmNight` | `state.market.pricesCents` | `MARKET_REPORT` notice | new close used by sales | `market-rhythm.ts#reportStepBps`, `#advanceMarketRhythmNight` | source-verified |

The step is deterministic under a fixed seed and symmetric within the published band. The write target gap (RPT-02) is covered in stage 5. No new finding.

## Verdict

**Fully functional (source)** for bounded seeded step. Runtime not re-probed.

## Regression scenarios

Positive: `reportStepBps('1','planting_intentions',90,90)` lies in [−90,90]. Negative: a step exceeds its band; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
