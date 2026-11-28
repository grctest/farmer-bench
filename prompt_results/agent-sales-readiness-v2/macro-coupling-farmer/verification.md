# Verification log — Macro-coupling farmer

## Method and boundaries
- Full dispatcher probe **not run**: bun is absent and `node src/farmbench/cli.ts` fails on `bun:` imports. Runtime probes use a Node 26 ESM loader with `typescript.transpileModule`; pure-function calls only.
- Fixed seed `1` where accepted. No model provider invoked. No source/test/config/`lat.md`/artifact modified.
- Evidence classes: **source-verified**, **runtime-probed**, **committed-artifact**.

## Probe inventory
| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| `commodityReferenceMovePct(560,500)` | 12 | runtime-probed |
| `macroAdjustedUnitPriceCents(1000,'diesel',10)` | 1010 (energy arg omitted) | runtime-probed |
| `macroAdjustedUnitPriceCents(1000,'diesel',10,10)` | 1070 | runtime-probed |
| `macroAdjustedUnitPriceCents(1000,'fertilizer',10,10)` | 1060 | runtime-probed |
| `supplierQuotedUnitPriceCents(500,100,true,25)` | 625 | runtime-probed |
| `fallbackArgKeysFor('sell_spot')` price keys | `priceCents` absent | runtime-probed |
| `FSA_CALIBRATED_REFERENCE_CENTS` keys | corn/soybean/winter_wheat/oats | runtime-probed |
| `MACRO_COUPLING_BETAS` diesel | commodity 0.1, energy 0.6 | source-verified |

## Committed artifact (not re-run here)
- `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 `profitable:false`, profit −20,105,289 / −26,548,381 / −13,077,812 cents.
- Lens row `macro-coupling-farmer`: seed 3, cash, `deltaCents:14952`, `pass:true`, no proxy flag; spec is a `marketLens` spot-price proxy.

## Now-fixed items confirmed this sweep
- Beta table coefficients are real (not a stub); only energy threading remains.
- Live schema no longer exposes the rejected `priceCents` for `sell_spot`.

## Boundaries
- Pure-function probes do not prove an end-to-end dispatched season.
- Every finding cites a live-caller chain, a named probe, or the artifact row.
