# Stage 6: Intent versus settlement

## Claim under audit

Does `place_limit_order` record intent only, and is there a live executor?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `place_limit_order` | source-verified | `tools/registry/markets.ts:302-354` parks a `limit_order` scheduled item with `cashEffectCents:0`, `fillsAt:'night_close'`. |
| Executor | source-verified | `market-system.ts:1252-1399` `settleLimitOrdersNight` fills at engine close via `sellSpotLot` when `quoteCents>=limitCents`, rejects gated lots and expires unfilled orders; caller at `:329`. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Intent | `place_limit_order` (phase `M/A/E`) | registry single entry | scheduled item only | markets Night executor | scheduled row persists; invariants hold | `LIMIT_ORDER_FILLED`/`REJECTED`/`EXPIRED` notices | cash posts at fill | `market-system.ts#settleLimitOrdersNight` | source-verified |

## Verdict

**Fully functional (executor).** The suspected dead executor seam is stale source-verified. No runtime probe.

## Findings raised by this stage

### CB-02 — Low — Stale suspicion: `place_limit_order` has no executor

The prompt suspects intent-only with no executor. `place_limit_order` does park intent with `cashEffectCents:0` (`tools/registry/markets.ts:302-354`), but `settleLimitOrdersNight` is live (`market-system.ts:1252-1399`, called at `:329`) and fills at the engine close through `sellSpotLot`, with rejection and expiry notices. The suspicion is stale.

**Fix:** Update the sales prompt/docs to cite `market-system.ts#settleLimitOrdersNight` beside `place_limit_order`.

**Positive regression:** A resting limit order fills at Night and posts cash.

**Negative regression:** A resting order never fills; test must fail after doc fix.

## Regression scenarios

Positive: a crossing order fills at Night and cash lands. Negative: a non-crossing order expires without cash.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
