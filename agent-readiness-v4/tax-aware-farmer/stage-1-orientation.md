# Stage 1 — Orientation (v4)

**Fixed (TAX-3/TAX-4).** `get_tax_status` is now a state-derived readout via `stateDerivedTaxPosition` (`tools/registry/observe.ts:1398-1410`); it no longer returns zeros by default. `buildObservation` publishes an `observation.tax` slice and named deadlines of kind `estimated_tax_payment` (with `enablingTool: 'pay_estimated_tax'`) and `tax_return` (`tests/unit/engine/v3-crossfile-notes.test.ts:190-207`). `get_tax_forms` is likewise state-derived (`tools/registry/finance-filings.ts:115-125`).

**Still open.** The measured income base is ledger-derived (`engine/tax.ts:61-80`), but there is no tax position in `get_profit_levers` (TAX-12 residual). Source-verified, runtime not re-probed.
