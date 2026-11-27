# Verification log — Supply-shock-pricing farmer

## Probe method

- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- Fixed seed: `1` wherever a function accepts a seed; the committed lens rows use seed `3` as the documented fallback.

## Probe inventory

| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| rollSupplyShocks seed 1, day 1 | [] (no shock) | runtime-probed pure function |
| rolled seeds among 1..60 | 10=fuel, 13/16/30/31/33/41/43=fertilizer | runtime-probed pure function |
| createSupplyShockRecord (fertilizer, day 1, seed 1) | expires day 57; severity 0.6; multiplier 1.8; rationing 75; substitutes [manure] | runtime-probed pure function |
| supplyShockPriceMultiplier active fertilizer | 1.8 | runtime-probed pure function |
| supplyShockPriceMultiplier category output_commodity | 1 | runtime-probed pure function |
| rationedSupplyQuantity(100,75%,substitutes) | available 100, shortfall 0, substituteUsed true | runtime-probed pure function |
| supplierQuotedUnitPriceCents(500,100,true,25) | 625 | runtime-probed pure function |
| scripted year seed 1 / lens supply-shock | −20,105,289c unprofitable / +13,948c pass (proxy) | source-verified committed artifact |

## Artifact evidence (source-verified, not re-run here)

- `docs/reference/scripted-year-baseline.json` attempts: seeds 1/2/3 all `outcome:"completed"` and `profitable:false`, profit −20,105,289 / −26,548,381 / −13,077,812 cents.
- Lens row `supply-shock-pricing-farmer`: cash delta and `pass:true` are recorded in the artifact; its spec is a `marketLens` spot-price proxy (`src/farmbench/runner/lifecycle-drivers-environmental.ts`).

## Boundaries of this audit

- No full 365-day dispatcher run, no model-provider call and no golden/reference artifact regeneration.
- Pure-function results are real runtime observations of current source, but they do not prove an end-to-end dispatched season.
- Every finding cites either a file/symbol chain with live callers or the probe/artifact row above; no unrun probe is claimed.
