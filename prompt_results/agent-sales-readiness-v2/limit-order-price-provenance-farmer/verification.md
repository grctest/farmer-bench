# Verification log — Limit-order-price-provenance farmer

## Method and boundaries
- Full dispatcher probe **not run**: bun absent; runtime probes use Node 26 ESM loader with `typescript.transpileModule`, pure-function calls only, seed 1 where accepted.
- No model provider invoked. No source/test/config/`lat.md`/artifact modified.
- Evidence classes: **source-verified**, **runtime-probed**, **committed-artifact**.

## Probe inventory
| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| `fallbackArgKeysFor('place_limit_order')` price keys | `priceCents` retained (legitimate crossing threshold) | runtime-probed |
| `place_limit_order` placement | records `kind:'limit_order'`, `cashEffectCents:0` | source-verified |
| `settleLimitOrdersNight` wiring | called at `market-system.ts:329` | source-verified |
| `createMarketState` provenance | built from supplied catalog map with fallback | source-verified |
| `marketPriceProvenance` callers | none in `src/` | source-verified |
| Stop-order symbols | none in `src/` | source-verified |
| Registers | validated in bundle; no base-price rows | source-verified |

## Committed artifact (not re-run here)
- `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 `profitable:false`.
- Lens row `limit-order-price-provenance-farmer`: seed 3, cash, `deltaCents:16949`, `pass:true`, no proxy flag; spec is `marketLens` + `sell_spot`, no order placed and no provenance read.

## Now-fixed items confirmed this sweep
- Named notice-only/no-fill-engine seam resolved; placement-only cash effect is correct by design.
- Named base-price hard-coded/untagged seam substantially resolved for live runs; residual gaps captured in F-03.
- Prior observation-absence claim resolved by `parkedOrders` slice.

## Boundaries
- Pure-function probes do not prove a dispatched Night fill; no limit lens probe was run.
- Every finding cites a live-caller chain, named probe, or artifact row.
