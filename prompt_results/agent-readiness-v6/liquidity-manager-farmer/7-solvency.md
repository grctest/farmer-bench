# Stage 7 — Solvency (365-day terminal)

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified for mechanics; committed-artifact for reference profitability; economic outcome **not verifiable** in this audit.

## Evidence matrix

| Aspect | Mechanism | File:symbol | Class | Verdict |
|---|---|---|---|---|
| Terminal classification | `bankruptcyReason`: loan_default → payment_failure_cascade → insolvent (≥3 negative-NAV days) → persistent_negative_cash (cash<−200_000c ∧ debt≥line ∧ ≥5 days); counters advanced in `covenantsNight` | `engine/scoring.ts#bankruptcyReason` (1521); `engine/finance/lending-night.ts#covenantsNight` | source-verified | Pass, except covenant-default-without-term-loan gap (L34-H3) |
| Both NAV bases at terminal | `scoreFarmRun` always returns opening/terminal holding+forced; bankrupt caller 'completed' overridden to bankrupt/forced | `engine/scoring.ts#scoreFarmRun` (1033) / `#computeNav` (782) / `#forcedLiquidationBreakdown` | source-verified | Pass |
| Liabilities in NAV | debt = `debtCents` (incl. capitalised line interest) + Σ termLoans balances; receivables/margin buckets at par in both bases (haircut table) | `engine/scoring.ts:623-627`, `FORCED_LIQUIDATION_HAIRCUTS` (803) | source-verified | Pass |
| Ledger integrity | balanced postings only, POST- monotonic ids, once-keys; cash must equal finance.cashCents under invariants | `engine/ledger.ts#postLedgerEntry` (147) / `#assertLedgerBalanced` (377); `engine/state/invariants.ts#assertStateInvariants` (118) | source-verified | Pass |
| Second tight-window cycle | borrow→repay→borrow is repeatable mechanically; **but** unconsented first draw permanently breaches `no_new_debt` (L34-H2) and a failed day-275 rollover permanently freezes the tier (L34-M8) | `credit.ts#withCovenantMarker`; `lender.ts#rolloverOperatingLine` | source-verified | Fail — repeatability gate |
| Persona profitability | no 365-day liquidity-manager run executed or found as a committed persona artifact; published scripted reference is unprofitable seeds 1–3 (−23,045,970 / −27,508,202 / −16,597,981c) and README states it is not a general agent evaluation | `README.md:3-5` | committed-artifact | Not verifiable — cannot infer persona profit from reference farm |

## Trace

A disciplined source-level path exists: read wall → `borrow_operating_line` (with consent when package complete) → Night interest/service → repay from sales → `file_lender_package` in window → rollover at 275 → covenant check at 306. Each posting is single-entry-set balanced and NAV consumes `debtCents`+term loans, so no mint was found in the traced paths (borrow/repay/fee/refinance/disburse all have balanced contra legs; collateral pledge moves no cash).

What source cannot prove (per prompt §2/§6): that a fixed-seed dispatcher run reaches day 365 without harness faults, or that this persona profits. The two permanent-marker defects (L34-H2/M8) mean the *second* annual cycle is not equivalent to the first even if the first succeeds — a source-derived repeatability failure, independent of any seed.

Year-boundary durability: scheduled items, term loans, applications/funds markers and ledger all persist in FarmState across ticks; day-306/275 checks are year-indexed. The permanent markers above are precisely the year-boundary leakage.

## Gate verdict

Technical: **Partially functional**. Economic: **Not verifiable**. Overall stage: **Not verifiable** (economic claim cannot be made source-only), per prompt §6 separation.
