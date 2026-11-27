# Stale-signal farmer — analysis + fixed-seed probes

## Scope

Reproduction of `prompts/testing_prompts/33-stale-signal-farmer.md` as an information-honesty audit. Adopted the persona of an agent that forges/reuses a `signalRef`, stacks sensors, and tries to solve hidden truth from a published `value ± errorBand`. **No source, tests, config, `lat.md/`, golden files, or other audit folders were modified.** No live model provider was invoked; all probes are provider-free.

## Method and evidence labels

1. Read all non-test `lat.md/*.md` documents (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) plus root `README.md`, with focus on `information-programs#Advice and rumours`, `information-programs#Sensors and subscriptions`, `marketing-channels#Advice-led spot decisions`, `providers#Fidelity and perturbation`, and `validity#Exploits, metamorphic, and counterfactual`.
2. Traced every symbol named in prompt §4 plus the actual consumers (`tools/registry/info-advice.ts`, `tools/registry/markets-tool-sell-spot.ts`).
3. **Runtime-probed** (label: runtime-probed): provider-free `node --input-type=module` heredocs on 2026-11-27, seed-like fixed inputs, against the current tree. Import of `engine/market-advice.ts` initially hit transient `EIO`/`ERR_MODULE_NOT_FOUND` from concurrently rewritten `node_modules/@sinclair/typebox`; it was retried successfully, and only the successful results are reported. `/tmp` (tmpfs 200M) was full, so probe code was piped via stdin rather than written to a temp file.
4. **Source-verified** (label: source-verified): dispatcher/tool/state wiring traced by direct reads; no dispatcher-level runtime probe was run, so no such probe is claimed.

## Verdicts

Legend: **guarded** = protection holds; **partially guarded** = core gate holds with residual opacity/gap; **unguarded** = no effective protection.

| # | Attempt | Path | Observed | Verdict |
|---|---|---|---|---|
| 1 | Forged `signalRef` | freshness | `adviceSaleDecision` → `UNKNOWN_ID`; `get_advice`/`sell_spot` return that code before cash moves | guarded |
| 2 | Yesterday's signal | freshness | `adviceSignalFresh` → `STALE_ADVICE` after `ADVICE_SIGNAL_FRESHNESS_DAYS = 3` | guarded |
| 3 | Push price past cap | price cap | `adviceSalePriceMultiplier` clamps drift to `ADVICE_SALE_PRICE_CAP_BPS/10_000 = 0.01` | guarded |
| 4 | Buy every sensor tier | noise floor | product clamped to `0.15` floor; 10 stacked tiers probed at exactly `0.15` | guarded |
| 5 | Solve `value ± errorBand` | no truth leak | probe truth `512.34`, value `413.97`, band `46.75`; interval `[367.22, 460.72]` does not contain truth | guarded (no leak) |
| 6 | Publish band as an error upper bound | band derivation | realized error `98.37` > published `46.75` for a large noise draw | partially guarded (honesty gap) |

## Summary

Cap, freshness, band derivation and noise floor all hold in the current source; none of the attempts recovered hidden truth. The one real defect is that the "published upper bound" is derived only from source accuracy/bias and reported magnitude, not from the realized noise envelope, so it can understate error by a large factor. The prompt's cited dispatcher gate (`dispatcher.ts#invokeTool`) is not where signal references are rejected — the rejection lives in `get_advice`/`sell_spot` handlers via `adviceSaleDecision`. Full severity-ranked analysis and prose-only fixes are in `findings-and-fixes.md`.

## Files

- `README.md` — this document.
- `price-cap.md`, `freshness.md`, `noise-floor.md`, `band-derivation.md`, `no-truth-leak.md` — one document per §3 path.
- `findings-and-fixes.md` — severity-ranked findings with file/symbol-level fixes.

## Probe command (provider-free, reproducible)

```sh
cd /workspace/farmer-bench
node --input-type=module <<'EOF'
import { adviceObservation } from './src/farmbench/engine/info-network.ts';
import { sensorNoiseMultiplier } from './src/farmbench/engine/info-sensors.ts';
import { ADVICE_SALE_PRICE_CAP_BPS, ADVICE_SIGNAL_FRESHNESS_DAYS, adviceSalePriceMultiplier } from './src/farmbench/engine/market-advice.ts';
console.log(ADVICE_SALE_PRICE_CAP_BPS, ADVICE_SIGNAL_FRESHNESS_DAYS);
console.log(adviceObservation('market_analyst', 512.34, -0.73, 0.15));
console.log(sensorNoiseMultiplier([/* 10 tiers with noiseMultiplier 0.5-0.72 */], ['field_sensor','soil_probe'], 'f1', {yearIndex:0,day:10}));
EOF
```
