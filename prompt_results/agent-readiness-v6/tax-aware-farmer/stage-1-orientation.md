# Stage 1 — Orientation (tax-aware farmer)

**Stage verdict: Fully functional (technical).** Tax status, forms, obligations, finance and NAV reads are registered, phase `'*'`, and derive from the same persisted tax position. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_tax_status` | read | `observeToolEntries` `src/farmbench/tools/registry/observe.ts` | `taxFormReadout` `src/farmbench/engine/tax.ts:443` | — | filing state | source-verified |
| `get_tax_forms` | what-if `assetCostCents`, `expensingLimitCents`, `rateBps` | `financeFilingsToolEntries` `src/farmbench/tools/registry/finance-filings.ts:82` | validation-only readout; caller keys echoed ignored | no mutation | `ignoredArgs` | source-verified |
| `get_upcoming_obligations` | read | `financeToolEntries` `src/farmbench/tools/registry/finance.ts` | 14-day payable wall | Night obligation passes | enabling tool | source-verified |
| `get_finance`, `get_nav_breakdown` | read | `observeToolEntries`, `observabilityToolEntries` | ledger/cash/NAV | Night finance order | — | source-verified |

## Complete trace

All five reads resolve through the single `TOOL_REGISTRY` and are available in every phase. `taxFormReadout` and `stateDerivedTaxPosition` (`tax.ts:212`) derive income, deductions, depreciation, expensing and tax due from `recordedPurchaseBasisCents` and ledger state, so the readout and the filing handler use one authority. `get_tax_forms` accepts what-if keys purely to produce a validation report; it does not write an election (stage 2).

## Findings raised in this stage

- None.
