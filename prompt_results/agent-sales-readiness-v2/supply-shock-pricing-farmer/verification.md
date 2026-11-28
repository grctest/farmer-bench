# Verification log — Supply-shock-pricing farmer

## Method and boundaries
- Full `farmbench run --driver ... --seed 1` dispatcher probe **not run**: bun is absent and `node src/farmbench/cli.ts` fails on `bun:` imports. Runtime probes use a Node 26 ESM loader with `typescript.transpileModule` and are pure-function calls only.
- Fixed seed `1` where a function accepts a seed. No live model provider invoked. No source/test/config/`lat.md`/golden/reference artifact modified.
- Evidence classes: **source-verified**, **runtime-probed**, **committed-artifact**.

## Probe inventory
| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| `rollSupplyShocks` seed 1, day 1 | `[]` | runtime-probed |
| `rollSupplyShocks` seeds 10/13/16, day 1 | fuel / fertilizer / fertilizer | runtime-probed |
| `createSupplyShockRecord` (fertilizer, seed 1) | expires day 57; severity 0.6; multiplier 1.8; cap 75; substitutes [manure] | runtime-probed |
| `supplyShockPriceMultiplier` active fertilizer | 1.8 | runtime-probed |
| `supplyShockPriceMultiplier` `output_commodity` | 1 | runtime-probed |
| `rationedSupplyQuantity(100,75,[manure])` | available 100; shortfall 0; substituteUsed true | runtime-probed |
| `rationedSupplyQuantity(100,75,[])` | available 75; shortfall 25 | runtime-probed |
| `supplierQuotedUnitPriceCents(500,100,true,25)` | 625 | runtime-probed |
| `fallbackArgKeysFor('sell_spot')` price keys | `priceCents` absent | runtime-probed |

## Committed artifact (source-verified, not re-run here)
- `docs/reference/scripted-year-baseline.json`: attempts seeds 1/2/3 all `outcome:"completed"`, `profitable:false`, profit −20,105,289 / −26,548,381 / −13,077,812 cents.
- Lens row `supply-shock-pricing-farmer`: seed 3, metric cash, `deltaCents:13948`, `pass:true`, no `proxy` flag; spec is a `marketLens` spot-price proxy.

## Now-fixed items confirmed this sweep
- Prior schema finding resolved in the live schema (`fallbackArgKeysFor` filter); downgraded to a Low raw-JSON parity nit.
- Live-caller chains for roll/record/multiplier/rationing/refund re-confirmed; no stale caller claims retained.

## Boundaries
- Pure-function results are real observations of current source but do not prove an end-to-end dispatched season.
- Every finding cites a file/symbol + live-caller chain, a named probe, or the committed artifact row.
