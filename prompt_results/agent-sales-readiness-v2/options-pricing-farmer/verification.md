# Verification log — Options-pricing farmer

## Method and boundaries
- Full dispatcher probe **not run**: bun absent; runtime probes use Node 26 ESM loader with `typescript.transpileModule`, pure-function calls only, seed 1 where accepted.
- No model provider invoked. No source/test/config/`lat.md`/artifact modified.
- Evidence classes: **source-verified**, **runtime-probed**, **committed-artifact**.

## Probe inventory
| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| `optionPremiumCentsPerUnit(contract,500)` | 25c (flat catalog floor) | runtime-probed |
| `optionPremiumCentsPerUnit(contract,500,700,90)` | 202c (intrinsic + time) | runtime-probed |
| `optionTimeValueCents(..., day 275 of 365)` | 2c | runtime-probed |
| `optionMarginCallCents(short 10 @700, margin 750, 20%)` | 650c | runtime-probed |
| `OPTION_MAINTENANCE_MARGIN_RATE` | 0.2 | source-verified |
| `postOptionMarginCalls` / `markOptionsToMarket` night wiring | both called at `market-system.ts:330-331` | source-verified |
| Options observation slice | present with mark value | source-verified |

## Committed artifact (not re-run here)
- `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 `profitable:false`.
- Lens row `options-pricing-farmer`: seed 3, cash, `deltaCents:15950`, `pass:true`, no proxy flag; spec is `marketLens` + `sell_spot`, no option opened.

## Now-fixed items confirmed this sweep
- Named flat-premium seam resolved (intrinsic + sqrt-time, catalog floor).
- Prior observation-absence finding resolved; no stale absence claim retained.
- Tool routes re-verified; caller price ignored at handlers.

## Boundaries
- Pure-function probes do not prove a dispatched season; stored-vs-paid premium mismatch is source-verified, not runtime-probed end-to-end.
- Every finding cites a live-caller chain, named probe, or artifact row.
