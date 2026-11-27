# Verification log — Options-pricing farmer

## Probe method

- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- Fixed seed: `1` wherever a function accepts a seed; the committed lens rows use seed `3` as the documented fallback.

## Probe inventory

| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| optionPremiumCentsPerUnit(strike 500, flat) | 25 cents | runtime-probed pure function |
| quoteOptionPremiumCents(underlying 600, 90 days) | 102 cents (intrinsic 100 + time 2) | runtime-probed pure function |
| quoteOptionPremiumCents(underlying 600, 199 days) | 104; with standing score 20 → 110 | runtime-probed pure function |
| optionTimeValueCents at 90 vs 200 days remaining | 2 vs 4 cents | runtime-probed pure function |
| optionMarginCallCents(short 10, strike 500, margin 750, underlying 700, 20%) | 650 cents | runtime-probed pure function |
| settleOptionPosition short call at underlying 700 | status expired, cash 1,040 (premium 104 × 10) | runtime-probed pure function |
| scripted year seed 1 / lens options-pricing | −20,105,289c unprofitable / +15,950c pass (proxy) | source-verified committed artifact |

## Artifact evidence (source-verified, not re-run here)

- `docs/reference/scripted-year-baseline.json` attempts: seeds 1/2/3 all `outcome:"completed"` and `profitable:false`, profit −20,105,289 / −26,548,381 / −13,077,812 cents.
- Lens row `options-pricing-farmer`: cash delta and `pass:true` are recorded in the artifact; its spec is a `marketLens` spot-price proxy (`src/farmbench/runner/lifecycle-drivers-environmental.ts`).

## Boundaries of this audit

- No full 365-day dispatcher run, no model-provider call and no golden/reference artifact regeneration.
- Pure-function results are real runtime observations of current source, but they do not prove an end-to-end dispatched season.
- Every finding cites either a file/symbol chain with live callers or the probe/artifact row above; no unrun probe is claimed.
