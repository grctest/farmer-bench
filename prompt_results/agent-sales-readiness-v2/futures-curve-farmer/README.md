# Futures-curve farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Largely disproven — expiry-dependent entry and marks are live; a roll/carry *trade* and expiry-aware futures fees are still absent.**

The named seam is fixed: `buy_futures` prices from `futuresQuoteCents`, which applies the seasonal curve and bounded daily carry, and `close_position` uses a converging deferred mark. What remains is that `CONTRACT_FEE_BANDS` explicitly excludes futures, there is no roll action, and the published lens is a spot-price proxy.

**Lens:** Every futures entry uses spot regardless of expiry, so a term structure or carry trade is impossible.

**Persona:** Seed-1 agent reading a term structure, comparing near and deferred contracts and trying to roll a carry position.

## Scope and method

- Design grounding: [[lat.md/marketing-channels.md#Forward contracts and collections]], [[lat.md/validity.md]], [[lat.md/catalog-domains.md#Catalog domains#Products]], [[markets]], [[and finance]], [[lat.md/events-markets.md#Markets and risks#Contracts and futures]], [[README.md.]].
- All section-3 symbols were opened in current source and their live callers traced recursively across `src/`; caller-price rejection was checked at each settlement path.
- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- No source, test, config, `lat.md/`, golden or reference artifact was modified.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS: expiries can be requested through buy_futures; no curve quote tool exists. |
| 2. Entry price | [stage-2-entry-price.md](stage-2-entry-price.md) | FIXED: entry is expiry-dependent, not spot. |
| 3. Position fields | [stage-3-position-fields.md](stage-3-position-fields.md) | WORKS: expiry is stored and read by settlement and marks. |
| 4. Deferred quote | [stage-4-deferred-quote.md](stage-4-deferred-quote.md) | WORKS: seasonal factor + bounded carry; convergence at expiry. |
| 5. Fee bands | [stage-5-fee-bands.md](stage-5-fee-bands.md) | CONFIRMED GAP: published fee bands explicitly exclude exchange-traded futures. |
| 6. Roll/carry | [stage-6-roll-carry.md](stage-6-roll-carry.md) | CONFIRMED GAP: no roll action exists. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS: caller may choose expiry but not price. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | CURVE IS REAL; published lens is a spot-price proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 5 ranked findings with file/symbol fixes |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence and unprobed boundaries |

## Cross-cutting facts

- Committed artifact `docs/reference/scripted-year-baseline.json`: scripted seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812 cents (all `profitable:false`); `README.md:3-5`.
- All eight sales lenses in that artifact are `marketLens` rows that set `market.corn price` and run `sell_spot` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:630-655,1061-1101`); none was marked `proxy:true` even though `LensCounterfactualSpec.proxy` exists (`:199-200,224-244,1453-1456`).
- Engine-derived prices win at settlement: `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:113-130`) and `fallbackArgKeysFor` rejection filter (`src/farmbench/tools/input-schema-fallbacks.ts:881-899`).
- Four-phase/365-day clock is in `src/farmbench/engine/clock.ts:20`; evening-only close in `src/farmbench/engine/markets.ts:459-534`; night settlement in `src/farmbench/engine/market-system.ts:323-331` and `src/farmbench/engine/finance-system.ts:90-151`.

## Blockers

No bun runtime for dispatcher probe. No roll action means a full carry trade cannot be exercised even though the curve exists.
