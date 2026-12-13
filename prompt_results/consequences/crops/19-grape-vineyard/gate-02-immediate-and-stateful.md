# Gate 2 — Immediate and stateful

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Establish, prune, thin, harvest |
| Handler | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock` |
| Engine mutation | Establish writes the block (`cropLoadPct: 70`, training system, empty history), appends the NAV structure and posts capital. Prune writes season marks. Thin writes load and year marks. Harvest writes the lot, history and harvest year. |
| Persisted before/after | No block → block + `PERENNIAL-<fieldId>` + cash −2,200,000¢/ac × training cost factor; after harvest → `FRUIT-<fieldId>-<year>` lot |
| Ledger/NAV | Capital `equipment` debit; sale `crop_sales` credit; NAV reads structure resale |
| Exact source symbol | `establishBlock`, `applyBlockWork`, `harvestBlock` |
| Evidence class | source-verified |
