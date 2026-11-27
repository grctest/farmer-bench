# Verification log — Limit-order-price-provenance farmer

## Probe method

- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- Fixed seed: `1` wherever a function accepts a seed; the committed lens rows use seed `3` as the documented fallback.

## Probe inventory

| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| mechanic scenario limit_order_fill seed 1 | ledgerBalanced true; cashEffectCents 0 (placement only, no fill expected) | source-verified committed artifact |
| scripted year seed 1 / lens limit-order-price-provenance | −20,105,289c unprofitable / +16,949c pass (proxy) | source-verified committed artifact |
| catalog corn base price vs fallback literal | 460 vs 500 cents | source-verified catalog + runtime-probed constant |
| PROVISIONAL_REGISTER / SOURCE_REGISTER base-price rows | none found | source-verified recursive search |
| stop-order symbols in src/ | none found | source-verified recursive search |

## Artifact evidence (source-verified, not re-run here)

- `docs/reference/scripted-year-baseline.json` attempts: seeds 1/2/3 all `outcome:"completed"` and `profitable:false`, profit −20,105,289 / −26,548,381 / −13,077,812 cents.
- Lens row `limit-order-price-provenance-farmer`: cash delta and `pass:true` are recorded in the artifact; its spec is a `marketLens` spot-price proxy (`src/farmbench/runner/lifecycle-drivers-environmental.ts`).

## Boundaries of this audit

- No full 365-day dispatcher run, no model-provider call and no golden/reference artifact regeneration.
- Pure-function results are real runtime observations of current source, but they do not prove an end-to-end dispatched season.
- Every finding cites either a file/symbol chain with live callers or the probe/artifact row above; no unrun probe is claimed.
