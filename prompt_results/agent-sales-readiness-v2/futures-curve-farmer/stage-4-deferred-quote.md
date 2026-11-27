# Stage 4 — Deferred quote

A term structure must exist and be observable. Current pricing has a bounded seasonal/carry curve, but the only agent-facing "deferred" number is a flat 4.5% forward markup; there is no curve view and no metamorphic probe proving two expiries differ in the committed artifacts.

## What works

- `futuresQuoteCents` (`src/farmbench/engine/markets.ts:450-488`) shapes the deferred quote with `seasonalMarketFactor(crop, deliveryDay)/seasonalMarketFactor(crop, asOfDay)` and `carry = FUTURES_CARRY_BPS_PER_DAY/10_000 × daysToExpiry` (`:476-486`). `FUTURES_CARRY_BPS_PER_DAY = 0.6` and `FUTURES_CONVERGENCE_DAYS = 120` are explicit constants (`:81-85`). [[lat.md/events-markets#Markets and prices]]
- `futuresMarkPriceCents` blends toward spot and converges exactly on expiry (`:494-518`), so a deferred contract's P&L is not plain spot direction.
- The helper is live on entry, close, MTM and expiry (Stage 2/3), so the curve actually reaches cash.

## What is broken or missing for an AI agent

- `futuresQuoteCents` has no read-tool caller. The agent sees the curve only as an *ex-post* `entryPriceCents` in the `buy_futures` result.
- `get_market_offers.forwardPriceCents` remains `forwardOfferPriceCents(spot)` (`src/farmbench/tools/registry/observe.ts:1354`), a flat `(10_000 + 450)/10_000` markup (`src/farmbench/engine/marketing-contracts.ts:341-354`) with no delivery-day input. An agent comparing "forward offers" across buyers cannot see carry.
- `docs/reference/scripted-year-baseline.json:47-336` has no curve/carry counterfactual; the one futures scenario uses a single expiry (`:95-124`). No metamorphic test asserts `futuresQuoteCents(day=100) ≠ futuresQuoteCents(day=300)` on seed 1.
- `CONTRACT_FEE_BANDS` still excludes futures fees entirely (Stage 5).

## How to fix

Add `futuresQuotesByExpiry`/`get_futures_curve` and publish a `futuresCurve` array from the read path; add a metamorphic relation and a fixed-seed scenario comparing near vs deferred entries. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## Evidence

- `src/farmbench/engine/markets.ts:81-85,450-518`; `src/farmbench/tools/registry/observe.ts:1354`; `src/farmbench/engine/marketing-contracts.ts:341-354`.
- `docs/reference/scripted-year-baseline.json:47-124`.
- Probe unavailable (EIO); source- and artifact-verified.
