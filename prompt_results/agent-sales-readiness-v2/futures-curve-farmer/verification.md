# Verification log — Futures-curve farmer

## Method and boundaries
- Full dispatcher probe **not run**: bun absent; runtime probes use Node 26 ESM loader with `typescript.transpileModule`, pure-function calls only, seed 1 where accepted.
- No model provider invoked. No source/test/config/`lat.md`/artifact modified.
- Evidence classes: **source-verified**, **runtime-probed**, **committed-artifact**.

## Probe inventory
| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| `createMarketState()` spot corn | 500c | runtime-probed |
| `futuresQuoteCents(m, 'corn', 30, 1, 0, 0)` | 501c | runtime-probed |
| `futuresQuoteCents(m, 'corn', 300, 1, 0, 0)` | 503c | runtime-probed |
| `futuresMarkPriceCents(m, expiryDay 1, year 0, day 1)` | 500c (converged) | runtime-probed |
| `CONTRACT_FEE_BANDS` keys | htaLock/Roll/Shortfall, basisLock, minPrice*, deferredPayStorage | runtime-probed |
| `get_futures_curve` tool | registered, read-only, 6-point ladder | source-verified |
| Futures roll search | no `roll_futures` symbol | source-verified |

## Committed artifact (not re-run here)
- `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 `profitable:false`.
- Lens row `futures-curve-farmer`: seed 3, cash, `deltaCents:14950`, `pass:true`, no proxy flag; spec is `marketLens` + `sell_spot`, no curve read or deferred entry.

## Now-fixed items confirmed this sweep
- Named spot-entry seam resolved (expiry-dependent entry/mark).
- Prior curve-observability finding resolved by `get_futures_curve`.

## Boundaries
- Pure-function probes prove the curve math, not a dispatched season; no roll action exists (F-03).
- Every finding cites a live-caller chain, named probe, or artifact row.
