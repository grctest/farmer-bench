# Stage 4 — Filings — tax-aware farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Night settlement | Evidence class |
|---|---|---|---|---|
| `pay_estimated_tax`, `file_tax_return` | `tools/registry/finance-tax.ts:78,136` | `engine/tax.ts#postUnderpaymentPenalty/#estimatedTaxDue/#TAX_FILING_THRESHOLD_CENTS` | `engine/finance/tax-audit-night.ts#taxAuditNight:55-73` | source-verified |

## Complete trace

Day-300 window, once-per-crop-year guard, measured income, prepayment application/refund, unsupported-deduction assessment and cash sufficiency are wired. The gap is TAX-02: Night audit checks only `filed.incomeCents < measuredCents * 0.7`, ignoring inflated deductions and basis. `postUnderpaymentPenalty` and `taxAuditNight` are separate settlement paths.

## Findings touching this stage

- **TAX-02 (Medium) — Night audit ignores inflated deductions and basis.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — TAX-02 remains open in current source. Current relevant symbols: `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`, `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass`. Historical stage analysis above is retained; no runtime probe was run.
