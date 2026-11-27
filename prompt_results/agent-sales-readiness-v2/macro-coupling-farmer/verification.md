# Verification log — Macro-coupling farmer

## Probe method

- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- Fixed seed: `1` wherever a function accepts a seed; the committed lens rows use seed `3` as the documented fallback.

## Probe inventory

| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| MACRO_COUPLING_BETAS | fertilizer .35/.25, chemical .2/.15, diesel .1/.6, feed .45/.05 | runtime-probed pure function |
| commodityReferenceMovePct(506,460) | 10 | runtime-probed pure function |
| macroAdjustedUnitPriceCents(500,fertilizer,+10% commodity) | 518 | runtime-probed pure function |
| same with +10% energy | 530 | runtime-probed pure function |
| FSA reference corn vs default profile base | 442 vs 500 | runtime-probed constants |
| supplierQuotedUnitPriceCents(500,100,true,25) | 625 | runtime-probed pure function |
| scripted year seed 1 / lens macro-coupling | −20,105,289c unprofitable / +14,952c pass (proxy) | source-verified committed artifact |

## Artifact evidence (source-verified, not re-run here)

- `docs/reference/scripted-year-baseline.json` attempts: seeds 1/2/3 all `outcome:"completed"` and `profitable:false`, profit −20,105,289 / −26,548,381 / −13,077,812 cents.
- Lens row `macro-coupling-farmer`: cash delta and `pass:true` are recorded in the artifact; its spec is a `marketLens` spot-price proxy (`src/farmbench/runner/lifecycle-drivers-environmental.ts`).

## Boundaries of this audit

- No full 365-day dispatcher run, no model-provider call and no golden/reference artifact regeneration.
- Pure-function results are real runtime observations of current source, but they do not prove an end-to-end dispatched season.
- Every finding cites either a file/symbol chain with live callers or the probe/artifact row above; no unrun probe is claimed.
