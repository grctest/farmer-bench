# Options-pricing farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Partially ready — intrinsic + sqrt-time premium, marks and margin calls are live; stored premium omits the standing factor applied to cash.**

The named flat-premium seam is fixed on the live path: `open_option` passes the engine close so `quoteOptionPremiumCents` adds intrinsic and sqrt-of-time value over a catalog floor. Residual defects: `openOptionPosition` stores a premium without standing while the cash posting uses a standing-adjusted premium, and the published lens never opens an option.

**Lens:** Flat catalog premium versus intrinsic plus square-root time value, marks and short-option margin calls.

**Persona:** Seed-1 agent opening options, checking intrinsic plus time value, watching nightly marks and answering a short-option margin call.

## Scope and method

- Design grounding: [[lat.md/marketing-channels.md]], [[lat.md/catalog-domains.md#Catalog domains#Water]], [[sensors]], [[and contracts]], [[lat.md/validity.md]], [[lat.md/enterprise-economics.md#Enterprise economics#Options and negotiation]], [[README.md.]].
- All section-3 symbols were opened in current source and their live callers traced recursively across `src/`; caller-price rejection was checked at each settlement path.
- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- No source, test, config, `lat.md/`, golden or reference artifact was modified.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS: contract strikes/expiries are catalog-backed and tools are registered. |
| 2. Premium | [stage-2-premium.md](stage-2-premium.md) | FIXED: intrinsic + sqrt-time over a catalog floor, not a flat literal. |
| 3. Time value | [stage-3-time-value.md](stage-3-time-value.md) | WORKS: a real sqrt-of-days-to-expiry factor from persisted dates. |
| 4. Marking | [stage-4-marking.md](stage-4-marking.md) | WORKS: nightly marks against the engine close and persisted on the position. |
| 5. Margin call | [stage-5-margin-call.md](stage-5-margin-call.md) | WORKS: short-option maintenance posts a real cash debit once per shortfall. |
| 6. Tool route | [stage-6-tool-route.md](stage-6-tool-route.md) | WORKS: both routes mutate state and post cash; caller price is rejected. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS at handlers; schema allowlist is stale. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | PREMIUM/MARGIN CASH IS REAL; published lens is a spot-price proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 6 ranked findings with file/symbol fixes |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence and unprobed boundaries |

## Cross-cutting facts

- Committed artifact `docs/reference/scripted-year-baseline.json`: scripted seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812 cents (all `profitable:false`); `README.md:3-5`.
- All eight sales lenses in that artifact are `marketLens` rows that set `market.corn price` and run `sell_spot` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:630-655,1061-1101`); none was marked `proxy:true` even though `LensCounterfactualSpec.proxy` exists (`:199-200,224-244,1453-1456`).
- Engine-derived prices win at settlement: `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:113-130`) and `fallbackArgKeysFor` rejection filter (`src/farmbench/tools/input-schema-fallbacks.ts:881-899`).
- Four-phase/365-day clock is in `src/farmbench/engine/clock.ts:20`; evening-only close in `src/farmbench/engine/markets.ts:459-534`; night settlement in `src/farmbench/engine/market-system.ts:323-331` and `src/farmbench/engine/finance-system.ts:90-151`.

## Blockers

No bun runtime for dispatcher probe. Standing mismatch needs a catalog reputation fixture to quantify at run level.
