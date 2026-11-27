# Verification log — Futures-margin-liquidation farmer

## Probe method

- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- Fixed seed: `1` wherever a function accepts a seed; the committed lens rows use seed `3` as the documented fallback.

## Probe inventory

| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| futuresSettlementEntries(4000,+1000) | debit cash 5000 / credit margin 4000 / credit other_income 1000 — balanced | runtime-probed pure function |
| futuresSettlementEntries(4000,−6000) | credit margin 4000 / debit marketing 6000 / credit AP 2000 — balanced | runtime-probed pure function |
| futuresSettlementEntries(4000,−2000) | debit cash 2000 / credit margin 4000 / debit marketing 2000 — balanced | runtime-probed pure function |
| seed-1 evening corn close; deferred quote day 30 / day 200 | 462 / 463 / 441 cents | runtime-probed pure function |
| futures mark for expiry day 200 at day 1 / day 100 | 441 / 435 cents | runtime-probed pure function |
| scripted year seed 1 / lens futures-margin | −20,105,289c unprofitable / +14,949c pass (proxy); mechanic futures_options_settlement ledgerBalanced true | source-verified committed artifact |

## Artifact evidence (source-verified, not re-run here)

- `docs/reference/scripted-year-baseline.json` attempts: seeds 1/2/3 all `outcome:"completed"` and `profitable:false`, profit −20,105,289 / −26,548,381 / −13,077,812 cents.
- Lens row `futures-margin-liquidation-farmer`: cash delta and `pass:true` are recorded in the artifact; its spec is a `marketLens` spot-price proxy (`src/farmbench/runner/lifecycle-drivers-environmental.ts`).

## Boundaries of this audit

- No full 365-day dispatcher run, no model-provider call and no golden/reference artifact regeneration.
- Pure-function results are real runtime observations of current source, but they do not prove an end-to-end dispatched season.
- Every finding cites either a file/symbol chain with live callers or the probe/artifact row above; no unrun probe is claimed.
