# Stage 1 — Identity and terms — collateral and lien

Verdict: **Functional**. Lender covenant constants, thresholds and guarantee fee are single-sourced in the lender domain and published by `get_lender_status`. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `LENDER_COVENANTS`, `COVENANT_THRESHOLDS` | source-verified | `engine/lender.ts` | present |
| `COVENANT_CHECK_DAY = 306` | source-verified | `lender.ts` | present |
| `GUARANTEE_FEE_BPS = 150` | source-verified | `lender.ts` / `credit.ts` | present |
| Canonical alias schemas | source-verified | fallback JSON tools map | **LIEN-01 NOW-FIXED** |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_lender_status`, `pledge_collateral`, `release_lien` |
| Exact schema | canonical tools admit `loanId`/`loan_id`, `rating`, `primePct`, `guaranteePct`, `downPaymentPct`, `consent` and RMA deadline labels via fallback JSON |
| Registration / availability | finance domain, `phase:'M/A/E'` for pledge/release, `'*'` for status |
| Handler | resolves collateral value from state assets |
| Engine mutation | pledge/release markers in applications |
| Scheduler/Night caller | pending-pledge settlement in Night |
| Persisted state / invariants | `COLLATERAL_PLEDGE_PREFIX`, `LIEN_RELEASE_PREFIX`, `LIEN_PAYOFF_PREFIX` |
| Observation / alert | pledgedCollateral rows with lien flags |
| Ledger / NAV settlement | borrowing-base headroom, no cash mint |
| Exact source symbols | `LENDER_COVENANTS`, `COVENANT_THRESHOLDS` |
| Evidence class | source-verified |

## Findings raised here
**LIEN-01 resolved**: `input-schema-fallbacks.ts:226-254` spreads the committed JSON tool map, which now carries the canonical pledge/release/lender aliases.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. LIEN-02 whatIf `rateBps`; LIEN-04 alias tool names lack fallback keys; LIEN-03 sale-outlet note informational. Post-remediation context: LIEN-01 — canonical `pledge_collateral`/`release_lien`/`get_lender_status` schemas admit their handler aliases. Current authoritative symbols: `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
