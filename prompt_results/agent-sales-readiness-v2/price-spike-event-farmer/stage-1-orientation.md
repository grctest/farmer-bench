# Stage 1 — Orientation

## Claim under audit

Does an observation tool expose active events and the current evening close before any sale?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `observe-views.ts:2745-2762,2785-2791` | source-verified | active events surfaced in alerts with name/severity/expiry |
| `observe.ts#get_market_prices:832-841` | source-verified | current `pricesCents`/`lastClose` exposed |
| Spike multiplier in observation | source-verified (absent) | no active-event/multiplier field (PS-01) |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `observe`, `get_market_prices` | provider-visible | read-only | n/a | `state.events`, `state.market` | event alerts + close | n/a | `observe-views.ts:2745-2791` | source-verified |

The agent can see that an event is active and read the current close, but cannot see the spike multiplier or baseline close from market state (PS-01).

## Verdict

**Partially functional (source)** — events and close visible; multiplier hidden. Runtime not re-probed.

## Regression scenarios

Positive: observation during a spike names the event and multiplier (after PS-01). Negative: only a generic alert with no multiplier; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
