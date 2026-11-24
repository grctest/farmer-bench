# Stage 4 — Filings (v4)

**Works and fixed.** `pay_estimated_tax` and `file_tax_return` post balanced cash/tax entries; the latter now derives all figures from state and refuses phantom expensing (`tools/registry/finance.ts:445-562`). The 5% underpayment penalty and 25% audit assessment post real cash (`engine/tax.ts:412-513`, `engine/finance/tax-audit-night.ts:40-109`).

**Still open.** TAX-7: `file_tax_return` is phase-gated only (`:448`) and repeatable in-year with `taxLastFiled` overwritten (`:535-539`). TAX-8: the audit still compares filed *gross income* only (`tax-audit-night.ts:55`) and the penalty re-parses the filed string (`tax.ts:450-468`), so deductions/basis are unpoliced. Source-verified, runtime not re-probed.
