# Gate 2 — Immediate and stateful

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Establish, prune, thin, harvest |
| Handler | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock` |
| Engine mutation | Establish writes the block (`cropLoadPct: 60`, training, empty history), structure and capital; prune/thin write season and load marks; harvest writes a fruit lot, history, skipped markers and the harvest year |
| Persisted before/after | No block → block + structure + cash −1,500,000¢/ac × acres × training factor; harvest → lot `FRUIT-<fieldId>-<year>` |
| Ledger/NAV | Capital `equipment` debit; sale `crop_sales` credit; NAV carries structure resale |
| Exact source symbol | `establishBlock`, `applyBlockWork`, `harvestBlock` |
| Evidence class | source-verified |
