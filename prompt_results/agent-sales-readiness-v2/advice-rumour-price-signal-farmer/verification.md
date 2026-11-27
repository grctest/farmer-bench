# Verification log — Advice-rumour-price-signal farmer

## Probe method

- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- Fixed seed: `1` wherever a function accepts a seed; the committed lens rows use seed `3` as the documented fallback.

## Probe inventory

| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| adviceObservation(market_analyst, truth 500, noise 0) | value 550, errorBand 412.5, accuracy 0.6, bias 0.1 | runtime-probed pure function |
| adviceSalePriceMultiplier(price signal 550, engine 500) | 1.01 (100 bps cap) | runtime-probed pure function |
| seededBriefingRumours(seed 1, year 0, day 1) | 7 items; price confidence 0.38, all stateChange false | runtime-probed pure function |
| RUMOUR_RELIABILITY.price | 0.45 | runtime-probed constant |
| scripted year seed 1 / lens advice-rumour | −20,105,289c unprofitable / +16,452c pass (proxy) | source-verified committed artifact |

## Artifact evidence (source-verified, not re-run here)

- `docs/reference/scripted-year-baseline.json` attempts: seeds 1/2/3 all `outcome:"completed"` and `profitable:false`, profit −20,105,289 / −26,548,381 / −13,077,812 cents.
- Lens row `advice-rumour-price-signal-farmer`: cash delta and `pass:true` are recorded in the artifact; its spec is a `marketLens` spot-price proxy (`src/farmbench/runner/lifecycle-drivers-environmental.ts`).

## Boundaries of this audit

- No full 365-day dispatcher run, no model-provider call and no golden/reference artifact regeneration.
- Pure-function results are real runtime observations of current source, but they do not prove an end-to-end dispatched season.
- Every finding cites either a file/symbol chain with live callers or the probe/artifact row above; no unrun probe is claimed.
