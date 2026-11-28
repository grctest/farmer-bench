# Stage 7 — Caller-price rejection

## Claim under audit

Is any caller-supplied bid price rejected in favour of the engine-derived quote?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-rhythm.ts#cashBidCents:142-151` | source-verified | bid computed from `state.market` close + seeded draw; no caller price argument |
| `tools/registry/market-rhythm.ts:55-70` | source-verified | `action=bid` accepts only `crop`; no price arg to forge |
| `markets-tool-sell-spot.ts:194,365-368` | source-verified | sale uses engine quote; caller price ignored |
| `market-system.ts#settleLimitOrdersNight` | source-verified | fills at engine close, not the parked `priceCents` as authority |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guard | caller price | tools | ignored; quote from state | n/a | n/a | `ignoredArgs` | settlement at engine quote | `cashBidCents`, `markets-tool-sell-spot.ts` | source-verified |

No caller-supplied price enters the bid or a sale; the residual seed fallback (CB-03) affects the bid stream, not a forged price. No new finding.

## Verdict

**Fully functional (source)**. Runtime not re-probed.

## Regression scenarios

Positive: a caller `priceCents` argument does not change the bid or sale proceeds. Negative: a forged price changes cash; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
