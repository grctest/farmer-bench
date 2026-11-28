# Stage 6 — Observation and alerts

## Claim under audit

Do the status tool and `buildObservation` disclose the supplier standing band, distance/bearing where relevant, and the next enabling tool?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `observe-views.ts:1030-1042` | source-verified | generic counterparty slice includes `input_supplier` score/band |
| `tools/registry/markets.ts#get_input_market:1453-1458` | source-verified | surfaces quotes, stock, ETAs, supplier bulk tiers and active shock rationing |
| `input-market.ts:923` | source-verified | order `data` exposes `supplierStandingPriceMultiplier` |
| `observe.ts#SalesObservation` / `marketReport` slice | source-verified | other sales/rhythm context, not supplier-specific |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observable | `get_input_market`, `observe` | markets + observe domains | read-only | n/a | n/a | score/band + quote multipliers + ETA | n/a | `observe-views.ts:1030-1042`, `markets.ts:1453` | source-verified |

Standing is not hidden: the counterparty slice and order `data` expose the score-derived multiplier. There is no supplier-specific band dashboard, but the generic slice suffices to avoid a hidden standing change. No new finding at this stage; the attribution problem (I-01) is the substantive gap.

## Verdict

**Fully functional (source)** for observability. Runtime not re-probed.

## Regression scenarios

Positive: an order result shows the same price multiplier the ledger uses. Negative: the displayed quote ignores standing; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
