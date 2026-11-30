# Stage 7 — Settlement, NAV and failure modes — warehouse receipt

Verdict: **Functional for generic collateral**. After release a sale posts cash once, the lot leaves inventory once, and `computeNav` counts inventory once; rejection paths are specific and non-destructive. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Single cash posting | source-verified | `postLedgerEntry` | present |
| Lot leaves inventory once | source-verified | sale handler lot removal | present |
| NAV counts inventory once | source-verified | `scoring.ts#computeNav:540-541,660` | present |
| Insufficient cash / ineligible lot / duplicate pledge / blocked sale | source-verified | specific codes in finance-credit and sale handlers | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `sell_spot`, `pledge_collateral`, `pay_off_lien`, `release_lien` |
| Exact schema | no caller settlement amount |
| Registration / availability | markets/finance domains |
| Handler | validates then posts once |
| Engine mutation | lot removal + balanced ledger |
| Scheduler/Night caller | synchronous sale |
| Persisted state / invariants | ledger, lot status |
| Observation / alert | settlement ticket, notices |
| Ledger / NAV settlement | one posting; inventory bucket once |
| Exact source symbols | `postLedgerEntry`, `computeNav`, `lienSaleGuard` |
| Evidence class | source-verified |

## Findings raised here
None beyond WR-01/02 (the "receipt" being settled is an un-receipted lot in current source).

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. WR-03 (guard omits enablingTool / crop-key fallback) and WR-04 (no receipt observation view) remain Low/Medium. Post-remediation context: WR-01 — `lender.ts#eligibleCollateralFromState` derives receipted grain from live receipts. Current authoritative symbols: `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#resolveCollateralValueCents`, `src/farmbench/engine/lender.ts#pledgedSaleAllowed`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
