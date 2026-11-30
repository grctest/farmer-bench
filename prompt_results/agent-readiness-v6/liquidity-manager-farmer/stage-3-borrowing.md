# Stage 3 — Borrowing

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `finance.ts#borrow_operating_line:265`, `#request_emergency_micro`; `finance-credit.ts#request_credit` | one entry each, M/A/E | source-verified |
| Reachable | state-derived rating/rates/caps; `dry_run` admitted | no caller rating effect | source-verified |
| Executed | `engine/finance.ts#borrowOperatingLine/#issueTermLoan` | live ledger postings | source-verified |
| Effective | `engine/credit.ts#creditDecision` uses recorded filings | state-derived underwriting | source-verified |
| Observable | denial reasons, `ignoredArgs`, enabling tools | actionable | source-verified |
| Settled | cash/debt scheduled disbursement once | source-verified |
| Repeatable | cap and covenant rechecked | source-verified |

## Complete trace

Mutating paths ignore caller rating/prime; `EMERGENCY_MICRO_LOAN_CAP_CENTS`, `CALIBRATED_LENDERS` and `commercialDenialReason` are state/catalog-derived. `get_credit_status` what-if is read-only and now explicitly gated (V34-01). No source-verified finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
