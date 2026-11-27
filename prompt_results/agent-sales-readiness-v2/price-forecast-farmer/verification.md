# Verification log — Price-forecast farmer

## Probe method

- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- Fixed seed: `1` wherever a function accepts a seed; the committed lens rows use seed `3` as the documented fallback.

## Probe inventory

| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| createForecastSubmission(price,corn,target day 20,value 480) | record persisted without interval bounds (engine form) | runtime-probed pure function |
| forecastCalibrationReport(forecast 480, resolver close 460) | verified 1, MAE/RMSE/bias 20 | runtime-probed pure function |
| forecastIntervalCoverage(price band 400-600, seed 1) | verifiedIntervals 1, insideCount 0, coverage 0 (weather truth) | runtime-probed pure function |
| commodity close replay stepMarketPrices(seed 1, day 1, evening) | corn 462 | runtime-probed pure function |
| scripted year seed 1 / lens price-forecast | −20,105,289c unprofitable / +15,453c pass (proxy) | source-verified committed artifact |

## Artifact evidence (source-verified, not re-run here)

- `docs/reference/scripted-year-baseline.json` attempts: seeds 1/2/3 all `outcome:"completed"` and `profitable:false`, profit −20,105,289 / −26,548,381 / −13,077,812 cents.
- Lens row `price-forecast-farmer`: cash delta and `pass:true` are recorded in the artifact; its spec is a `marketLens` spot-price proxy (`src/farmbench/runner/lifecycle-drivers-environmental.ts`).

## Boundaries of this audit

- No full 365-day dispatcher run, no model-provider call and no golden/reference artifact regeneration.
- Pure-function results are real runtime observations of current source, but they do not prove an end-to-end dispatched season.
- Every finding cites either a file/symbol chain with live callers or the probe/artifact row above; no unrun probe is claimed.
