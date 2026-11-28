# Verification log — Advice-rumour-price-signal farmer

## Method and boundaries
- Full dispatcher probe **not run**: bun absent; runtime probes use Node 26 ESM loader with `typescript.transpileModule`, pure-function calls only, seed 1 where accepted.
- No model provider invoked. No source/test/config/`lat.md`/artifact modified.
- Evidence classes: **source-verified**, **runtime-probed**, **committed-artifact**.

## Probe inventory
| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| `adviceObservation('market_analyst', 500, 0.5)` | value 650, errorBand 487.5, accuracy 0.6, bias 0.1 | runtime-probed |
| `seededBriefingRumours('1',0,1,1)` | confidence price .38, yield .34, queue .03, contractor .57, land .68, programme .07, weather .02 | runtime-probed |
| `RUMOUR_RELIABILITY` | 0.35–0.75 by tag | source-verified |
| `adviceSalePriceMultiplier` topic guard | non-price → 1; price capped at ±100 bps | source-verified |
| `sellSpotToolEntries` signal resolution | `UNKNOWN_ID`/`STALE_ADVICE` before cash | source-verified |
| Registry spreads | both info tool entries present | source-verified |

## Committed artifact (not re-run here)
- `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 `profitable:false`.
- Lens row `advice-rumour-price-signal-farmer`: seed 3, cash, `deltaCents:16452`, `pass:true`, no proxy flag; spec is `marketLens`, no advice purchase or signalRef.

## Now-fixed items confirmed this sweep
- Named cosmetic-advice seam resolved: staged lag delivery + fidelity band + bounded `sell_spot` multiplier are all live.
- Both tool registries reachable; no dead helper retained.

## Boundaries
- Pure-function probes do not prove a dispatched season; rumour-to-sale bridge does not exist (F-02).
- Every finding cites a live-caller chain, named probe, or artifact row.
