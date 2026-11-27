# Futures-margin-liquidation farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Mostly ready — margin/P&L postings are balanced and live; maintenance mark uses spot rather than the persisted deferred mark.**

`buy_futures` debits an 8% margin from cash, `close_position` and expiry post balanced P&L, and a forced liquidation posts through `futuresSettlementEntries`. The suspect seam is partly fixed: cash balances, but enforcement recomputes P&L from spot while nightly marks use the deferred convergence price.

**Lens:** Initial and maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash.

**Persona:** Seed-1 agent opening a hedged futures position, posting initial margin, watching mark-to-market P&L and surviving or suffering a maintenance call.

## Scope and method

- Design grounding: [[lat.md/marketing-channels.md]], [[lat.md/finance.md#Ledger]], [[lat.md/finance-night.md]], [[lat.md/compliance-trade.md]], [[lat.md/events-markets.md#Markets and risks#Contracts and futures]], [[README.md.]].
- All section-3 symbols were opened in current source and their live callers traced recursively across `src/`; caller-price rejection was checked at each settlement path.
- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- No source, test, config, `lat.md/`, golden or reference artifact was modified.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS: futures tools, margin rates and cash are published before entry. |
| 2. Position shape | [stage-2-position-shape.md](stage-2-position-shape.md) | WORKS: quantity, entry, margin, expiry and nightly mark fields exist. |
| 3. Initial margin | [stage-3-initial-margin.md](stage-3-initial-margin.md) | WORKS: 8% of notional is debited from cash at open. |
| 4. Mark-to-market | [stage-4-mark-to-market.md](stage-4-mark-to-market.md) | WORKS with a caveat: nightly marks use deferred convergence, enforcement does not. |
| 5. Maintenance | [stage-5-maintenance.md](stage-5-maintenance.md) | PARTIAL: call fires and liquidates, but threshold is spot-based. |
| 6. Cash balance | [stage-6-cash-balance.md](stage-6-cash-balance.md) | WORKS: balanced postings verified for profit, partial loss and loss beyond margin. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS: entry and mark are engine-derived. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | BALANCED CASH IS REAL; published lens is a spot-price proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 6 ranked findings with file/symbol fixes |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence and unprobed boundaries |

## Cross-cutting facts

- Committed artifact `docs/reference/scripted-year-baseline.json`: scripted seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812 cents (all `profitable:false`); `README.md:3-5`.
- All eight sales lenses in that artifact are `marketLens` rows that set `market.corn price` and run `sell_spot` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:630-655,1061-1101`); none was marked `proxy:true` even though `LensCounterfactualSpec.proxy` exists (`:199-200,224-244,1453-1456`).
- Engine-derived prices win at settlement: `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:113-130`) and `fallbackArgKeysFor` rejection filter (`src/farmbench/tools/input-schema-fallbacks.ts:881-899`).
- Four-phase/365-day clock is in `src/farmbench/engine/clock.ts:20`; evening-only close in `src/farmbench/engine/markets.ts:459-534`; night settlement in `src/farmbench/engine/market-system.ts:323-331` and `src/farmbench/engine/finance-system.ts:90-151`.

## Blockers

No bun runtime for dispatcher probe. Maintenance/mark inconsistency needs a live multi-day run to quantify the P&L divergence.
