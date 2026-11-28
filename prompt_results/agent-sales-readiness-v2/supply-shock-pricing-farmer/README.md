# Supply-shock-pricing farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Partially ready.** The input-shock mechanic is live and settles real cash, but the catalog is input-only and every published lens proof for this persona is a corn spot-price proxy.

**Lens:** Input-side supply shocks re-quote fuel/fertilizer while output-commodity shocks may be absent. **Persona:** seed-1 agent re-quoting inputs and choosing which enterprise to sell and when.

## Method and evidence labels
- Design grounding: `lat.md/events-markets.md#Markets and risks#Supply shocks and competitors`, `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md#Input market quote derivation`, plus `README.md`.
- All section-3 symbols were opened in current `src/` and their live callers traced. Evidence is labeled **source-verified** (file/symbol + live-caller chain), **runtime-probed** (Node 26 TS-transpile loader, fixed seed 1), or **committed-artifact** (`docs/reference/scripted-year-baseline.json`).
- No bun runtime: a full `farmbench run --driver ... --seed 1` dispatcher probe was not run; runtime probes are pure-function calls only. No model provider invoked. No source/test/config/`lat.md`/artifact modified.

## Document index
| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS: `get_input_market` exposes shocks and quotes; seed 1 opens quiet. |
| 2. Shock rolling | [stage-2-shock-rolling.md](stage-2-shock-rolling.md) | WORKS with live system caller; catalog is input-only. |
| 3. Shock record | [stage-3-shock-record.md](stage-3-shock-record.md) | WORKS: real category/magnitude/duration record. |
| 4. Price multiplier | [stage-4-price-multiplier.md](stage-4-price-multiplier.md) | WORKS for inputs; no output-commodity category exists. |
| 5. Rationing | [stage-5-rationing.md](stage-5-rationing.md) | WORKS and reaches order fills; substitute recovery masks the cap. |
| 6. Input-market wiring | [stage-6-input-market-wiring.md](stage-6-input-market-wiring.md) | PARTIAL: 20%/25% fires on order path, not on read quote. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS at settlement; raw JSON still lists one rejected key. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | REAL CASH, but published proof is a spot-price proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 5 open + 1 partial-low + 1 works note + 1 resolved item |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence, boundaries |

## Cross-cutting facts
- `createSupplyShockSystem` is wired at `src/farmbench/engine/systems.ts:110`; annual roll happens once per year in `advanceSupplyShocks` (`supply-shocks.ts:268-306`). (**source-verified**)
- Engine-derived prices win: `IGNORED_SALE_PRICE_ARGS` (`markets.ts:118-130`) and `fallbackArgKeysFor` (`input-schema-fallbacks.ts:881-899`). (**source-verified**)
- Committed artifact: seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812 cents (all `profitable:false`); eight sales lenses are `marketLens` rows at seed 3 with `pass:true`. (**committed-artifact**)
- All eight section-3 spot-price lanes lack the `proxy:true` flag that `LensCounterfactualSpec` publishes (`lifecycle-drivers-environmental.ts:199-200,224-244,630-655`). (**source-verified**)

## Now-fixed since the prior sweep
- Raw-schema caller-price finding is resolved in the live schema: `fallbackArgKeysFor('sell_spot')` removes `priceCents` even though the raw JSON still lists it. Downgraded to a Low provenance nit (F-06). (**source-verified** + runtime-probed)
- Core shock mechanics (roll, record, multiplier, rationing, refund posting) were confirmed still live; no regression found.
