# Stage 1 — Orientation

## Claim under audit

Does an observation tool expose current cash bids and weight-class advice to the agent before any sale?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/market-rhythm.ts#marketRhythmToolEntries` | source-verified | `manage_markets action=bid/weight` exposes bid and advice |
| `observe.ts#get_market_prices:832-841` | source-verified | exposes market close, not bids/advice directly |
| `observe-views.ts` sales slices | source-verified | saleable lots / market positions exposed; not bid signals |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_markets action=bid`/`weight` | one provider-visible tool | read-only | n/a | unchanged | bid/advice in `data` | n/a | `market-rhythm.ts#marketRhythmToolEntries` | source-verified |

The bid/advice data is reachable through a public tool, so the agent can orient. It is not part of `get_market_prices` or `buildObservation`, so an agent using only the primary price view must call `manage_markets` explicitly. No new finding at this stage.

## Verdict

**Partially functional (source)** — signals reachable but not in primary observation. Runtime not re-probed.

## Regression scenarios

Positive: `action=bid` returns a bid tied to the current close. Negative: no bid tool exists; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
