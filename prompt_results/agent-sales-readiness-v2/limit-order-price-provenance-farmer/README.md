# Limit-order-price-provenance farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Both named seams disproven — limit fills post real cash and live base prices carry catalog provenance; stop orders and register tagging are the residual gaps.**

`place_limit_order` is notice-only at placement by design, but `settleLimitOrdersNight` fills resting orders at the engine close through `sellSpotLot` and posts cash. Live runs source base prices from catalog crops with provenance, though the code-literal fallbacks are untagged in the two registers and no stop-order action exists anywhere.

**Lens:** Limit/stop fills and catalog provenance for base prices may both be dead.

**Persona:** Seed-1 agent placing limit orders, expecting fills against the engine price path, and checking that base prices trace to a catalog source.

## Scope and method

- Design grounding: [[lat.md/catalog-domains.md#Catalog domains#Registers and realism data]], [[lat.md/validity.md]], [[lat.md/events-markets.md#Markets and risks#Markets and prices]], [[lat.md/environmental-sales-remediation.md#Tool contracts and perception]], [[README.md.]].
- All section-3 symbols were opened in current source and their live callers traced recursively across `src/`; caller-price rejection was checked at each settlement path.
- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- No source, test, config, `lat.md/`, golden or reference artifact was modified.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS: limit tool and base-price provenance are exposed before sale. |
| 2. Order placement | [stage-2-order-placement.md](stage-2-order-placement.md) | WORKS as designed: intent only, no cash at placement. |
| 3. Fill engine | [stage-3-fill-engine.md](stage-3-fill-engine.md) | FIXED: a live Night fill engine settles at the engine close. |
| 4. Base prices | [stage-4-base-prices.md](stage-4-base-prices.md) | FIXED for live runs: catalog-sourced; fallback literals remain untagged. |
| 5. Provenance registers | [stage-5-provenance-registers.md](stage-5-provenance-registers.md) | CONFIRMED GAP: neither register backs the market base-price literals. |
| 6. Caller-price rejection | [stage-6-caller-price-rejection.md](stage-6-caller-price-rejection.md) | WORKS: threshold is caller-supplied, execution price is engine-derived. |
| 7. Settlement | [stage-7-settlement.md](stage-7-settlement.md) | WORKS: fills post cash and buyer standing, not just a notice. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | FILL ENGINE LIVE; published lens is a spot-price proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 6 ranked findings with file/symbol fixes |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence and unprobed boundaries |

## Cross-cutting facts

- Committed artifact `docs/reference/scripted-year-baseline.json`: scripted seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812 cents (all `profitable:false`); `README.md:3-5`.
- All eight sales lenses in that artifact are `marketLens` rows that set `market.corn price` and run `sell_spot` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:630-655,1061-1101`); none was marked `proxy:true` even though `LensCounterfactualSpec.proxy` exists (`:199-200,224-244,1453-1456`).
- Engine-derived prices win at settlement: `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:113-130`) and `fallbackArgKeysFor` rejection filter (`src/farmbench/tools/input-schema-fallbacks.ts:881-899`).
- Four-phase/365-day clock is in `src/farmbench/engine/clock.ts:20`; evening-only close in `src/farmbench/engine/markets.ts:459-534`; night settlement in `src/farmbench/engine/market-system.ts:323-331` and `src/farmbench/engine/finance-system.ts:90-151`.

## Blockers

No bun runtime for a full dispatcher probe showing a fill; the committed mechanic scenario places an order but records no cash flow.
