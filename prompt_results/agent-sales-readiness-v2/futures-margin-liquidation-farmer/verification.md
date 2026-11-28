# Verification log — Futures-margin-liquidation farmer

## Method and boundaries
- Full dispatcher probe **not run**: bun absent; runtime probes use Node 26 ESM loader with `typescript.transpileModule`, pure-function calls only, seed 1 where accepted.
- No model provider invoked. No source/test/config/`lat.md`/artifact modified.
- Evidence classes: **source-verified**, **runtime-probed**, **committed-artifact**.

## Probe inventory
| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| `futuresSettlementEntries(800,400)` | cash debit 1200, margin credit 800, other_income credit 400 | runtime-probed |
| `futuresSettlementEntries(800,-1200)` | margin credit 800, marketing debit 1200, accounts_payable credit 400 | runtime-probed |
| `FUTURES_INITIAL_MARGIN_RATE` | 0.08 | source-verified |
| `FUTURES_MAINTENANCE_MARGIN_RATE` | 0.06 (comment still says 4%) | source-verified |
| Night wiring | `market-system.ts:326-331` calls expire/mark/enforce/limit/option chains | source-verified |
| Observation floor vs enforcement | entry×6% vs mark×6%×standing | source-verified |
| `marketPositions.futures` slice | exists with mark/unrealized/margin | source-verified |

## Committed artifact (not re-run here)
- `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 `profitable:false`.
- Lens row `futures-margin-liquidation-farmer`: seed 3, cash, `deltaCents:14949`, `pass:true`, no proxy flag; spec is `marketLens` + `sell_spot`, no futures position.

## Now-fixed items confirmed this sweep
- Prior observation-absence finding resolved; the new finding is a floor mismatch, not missing data.
- Initial margin, balanced P&L, forced liquidation, NAV margin bucket and caller-price rejection re-verified live.

## Boundaries
- Pure-function probes do not prove a dispatched season; no futures lens probe was run.
- Every finding cites a live-caller chain, named probe, or artifact row.
