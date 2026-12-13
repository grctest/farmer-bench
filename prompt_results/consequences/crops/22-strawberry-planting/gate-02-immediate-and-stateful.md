# Gate 2 — Immediate and stateful

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Establish, prune, thin, harvest |
| Handler | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock` |
| Engine mutation | Establish writes the block (`cropLoadPct: 75`, training, empty history), structure and capital; care writes season/load marks; harvest writes a lot, history and the harvest year |
| Persisted before/after | No block → block + structure + cash −600,000¢/ac × acres × training factor; harvest → `FRUIT-<fieldId>-<year>` with `provisional: true`, `provisionalConstantId`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents` |
| Ledger/NAV | Capital `equipment` debit; sale `crop_sales` credit; NAV carries structure resale |
| Exact source symbol | `establishBlock`, `applyBlockWork`, `harvestBlock` |
| Evidence class | source-verified |
