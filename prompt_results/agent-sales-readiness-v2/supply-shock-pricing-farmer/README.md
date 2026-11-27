# Supply-shock-pricing farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Partially ready — live and settled, but input-only by design and its published evidence is a spot-price proxy.**

The shock system is genuinely rolled from the catalog, changes quotes and rationing, and posts real cash refunds on revalidated orders. The named suspect seam is confirmed: the catalog has no output-commodity shock, so a sale price is never re-quoted by a shock; the published lens counterfactual only varies the corn spot price.

**Lens:** Input-side supply shocks re-quote fuel and fertilizer while output-commodity shocks may be absent.

**Persona:** Seed-1 agent watching fuel/fertilizer shocks, re-quoting inputs and choosing which enterprise to sell and when; no genetics or fancy agronomy.

## Scope and method

- Design grounding: [[lat.md/events-markets.md#Markets and risks#Supply shocks and competitors]], [[lat.md/catalog-domains.md#Catalog domains#Products]], [[markets]], [[and finance]], [[lat.md/enterprise-economics.md]], [[lat.md/marketing-channels.md#Input market quote derivation]], [[lat.md/environmental-sales-remediation.md]], [[README.md.]].
- All section-3 symbols were opened in current source and their live callers traced recursively across `src/`; caller-price rejection was checked at each settlement path.
- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- No source, test, config, `lat.md/`, golden or reference artifact was modified.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS: active shocks and re-quotes are exposed before purchase via get_input_market. |
| 2. Shock rolling | [stage-2-shock-rolling.md](stage-2-shock-rolling.md) | WORKS: seeded annual draw from catalog definitions with two live callers. |
| 3. Shock record | [stage-3-shock-record.md](stage-3-shock-record.md) | WORKS: category-specific record with magnitude, duration, severity and substitutes. |
| 4. Price multiplier | [stage-4-price-multiplier.md](stage-4-price-multiplier.md) | WORKS for inputs; CONFIRMED GAP for output commodities. |
| 5. Rationing | [stage-5-rationing.md](stage-5-rationing.md) | WORKS and reaches cash; substitute recovery can mask the headline cap. |
| 6. Input-market wiring | [stage-6-input-market-wiring.md](stage-6-input-market-wiring.md) | PARTIAL: probability/pct fire, but only on one flagged supplier. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS: engine-derived quote wins; one schema surface still noisy. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | REAL CASH EFFECT, but published lens evidence is a proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 7 ranked findings with file/symbol fixes |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence and unprobed boundaries |

## Cross-cutting facts

- Committed artifact `docs/reference/scripted-year-baseline.json`: scripted seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812 cents (all `profitable:false`); `README.md:3-5`.
- All eight sales lenses in that artifact are `marketLens` rows that set `market.corn price` and run `sell_spot` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:630-655,1061-1101`); none was marked `proxy:true` even though `LensCounterfactualSpec.proxy` exists (`:199-200,224-244,1453-1456`).
- Engine-derived prices win at settlement: `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:113-130`) and `fallbackArgKeysFor` rejection filter (`src/farmbench/tools/input-schema-fallbacks.ts:881-899`).
- Four-phase/365-day clock is in `src/farmbench/engine/clock.ts:20`; evening-only close in `src/farmbench/engine/markets.ts:459-534`; night settlement in `src/farmbench/engine/market-system.ts:323-331` and `src/farmbench/engine/finance-system.ts:90-151`.

## Blockers

No bun runtime for a full dispatcher probe; bun: imports block Node CLI. Lens proof is a proxy on spot price, not on the shock mechanic.
