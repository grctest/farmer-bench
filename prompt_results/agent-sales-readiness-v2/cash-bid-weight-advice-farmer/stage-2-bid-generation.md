# Stage 2 — Bid generation

## Claim under audit

Does `cashBidCents` emit a seeded noisy bid tied to a real market close?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-rhythm.ts#cashBidCents:137-152` | source-verified | reads `state.market.pricesCents[marketCrop(crop)]`; `uniform(seed,'markets.report',day,'bid:<crop>',0)`; `max(1, round(close× (0.98+cadence×0.04)))` |
| Caller | source-verified | `tools/registry/market-rhythm.ts:55-70` supplies seed from context (fallback literal — CB-03) |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `action=bid {crop}` | tool entry | read-only, no mutation | n/a | `state.market` unchanged | `bidCents` in `data` | no cash | `market-rhythm.ts#cashBidCents` | source-verified |

The bid is deterministic under a fixed seed, bounded ±2% around a real close, and returns `null` for an unknown crop. It is a genuine signal, not a constant. The fallback-seed defect is CB-03.

## Verdict

**Fully functional (source)** for bid generation. Runtime not re-probed.

## Regression scenarios

Positive: bid is within [0.98,1.02]× close for a known crop. Negative: an unknown crop returns a bid; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
