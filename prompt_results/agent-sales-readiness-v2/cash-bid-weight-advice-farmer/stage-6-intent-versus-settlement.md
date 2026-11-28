# Stage 6 — Intent versus settlement

## Claim under audit

Does `place_limit_order` only record intent with no cash, and is there a live executor that actually settles?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/markets.ts#place_limit_order:302-354` | source-verified | parks a `kind:'limit_order'` scheduled item with `cashEffectCents:0`, `fillsAt:'night_close'` |
| `market-system.ts#settleLimitOrdersNight:1252-1399` | source-verified | live executor; rejects ornamental orders, matches lots, fills at engine close |
| Live caller | source-verified | `market-system.ts:329` calls `settleLimitOrdersNight` on Night |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Executed | `place_limit_order` | markets tool | intent only (`cashEffectCents:0`) | Night `settleLimitOrdersNight` | `state.scheduled` | fill/reject/expiry notices | cash posted on fill | `markets.ts:333-353`, `market-system.ts:329,1252-1399` | source-verified |

The prompt's suspected seam (intent-only, no executor) is **stale/resolved**: a real Night executor exists. Note that this executor is not driven by the bid/advice signals (CB-01) — a limit order must be placed independently with its own `priceCents` reference, and fills at the engine close, not at the quoted bid.

## Verdict

**Fully functional (source)** for limit-order settlement; **CB-02 resolved**. Runtime not re-probed.

## Regression scenarios

Positive: a resting bushel limit order fills at Night and posts cash. Negative: a resting order never fills; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
