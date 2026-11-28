# Stage 6 — Sale decision

## Claim under audit

Can the agent observe the spike and sell at the engine-derived bumped close?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `observe-views.ts:2785-2791` | source-verified | active event surfaced as an alert |
| `observe.ts#get_market_prices:832-841` | source-verified | bumped close readable |
| `markets-tool-sell-spot.ts:365-368,561-566` | source-verified | sale at engine quote from bumped close |
| Spike multiplier in observation | source-verified (absent) | PS-01 |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `sell_spot` during spike | markets tool | cash at bumped close | n/a | `state.ledger`, `state.inventory` | event alert + close | realized proceeds | `markets-tool-sell-spot.ts:365-368` | source-verified |

The agent can sell into the bumped close, but cannot verify from market state whether the spike is still active or what multiplier applied (PS-01), so timing confidence depends on the generic alert's expiry tick.

## Verdict

**Partially functional (source)** — sale works; event window opaque. Runtime not re-probed.

## Regression scenarios

Positive: a sale during a spike realizes the bumped close. Negative: a sale after expiry still uses the bumped close; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
