# Stage 1 - Identity and terms

## Evidence matrix

| Term | Value | Source | Evidence |
|---|---|---|---|
| Covenants | 7 names incl. `insurance_maintained`, `no_collateral_sale_without_consent` | `engine/lender.ts:76-84` | source-verified |
| Thresholds | WC 500,000c; debt/NAV 0.6; current ratio 1.2; capex 200,000c | `engine/lender.ts:90-95` | source-verified |
| Covenant day | `COVENANT_CHECK_DAY = 306` | `engine/lender.ts:98` | source-verified |
| Cure window | `CURE_WINDOW_DAYS = 7` | `engine/lender.ts:100` | source-verified |
| Guarantee fee | `GUARANTEE_FEE_BPS = 150` | `engine/lender.ts:1182` | source-verified |
| Advance rate | `ADVANCE_RATE_PCT` from `COLLATERAL_ADVANCE_PCT` | `engine/lender.ts:46-48` | source-verified |
| Status readout | `get_lender_status` reports base, covenants, package, line, rollover, pledged collateral | `tools/registry/finance.ts:1261-1434` | source-verified |

## Trace

All terms are module constants or derived from state (`computeNav`, borrowing base, filed documents, applications). `get_lender_status` reads `COVENANT_THRESHOLDS` through `covenantResults(covenantInputsFromState(state, navCents))` (`finance.ts:1283-1292`), so the displayed covenant set is the same authority the Night check uses.

## Stage verdict

**Fully functional.** Terms are catalog/code-derived and state-exposed; no caller supplies a rate or deadline in the recorded path.
