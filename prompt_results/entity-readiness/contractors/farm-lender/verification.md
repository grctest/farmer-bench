# Verification - farm lender

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/lender.ts`: `REVIEW_WINDOW_OPEN_DAY = 1` (38), `REVIEW_WINDOW_CLOSE_DAY = 30` (41), `OPERATING_LINE_DUE_DAY = 275` (44); day-275 rollover package logic (`operatingLineRollover` 881-911, `rolloverOperatingLine` 1126-1161).
- `src/farmbench/engine/info-network.ts`: `farm_lender` advice row (0.72, 0.15, 0c, 2 days, 0.5 h, no sale conflict) at 95-104.
- Credit/lien machinery (`src/farmbench/engine/credit.ts`, `lender.ts#lienSaleGuard`) was read in earlier passes.

## Not verified

- The exact operating-line draw/repay mechanics and covenant test details in this session.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified: the three review/rollover constants, the advice row, `lenderReviewWindowOpen` (which reopens at day 275), the six-document package and seven-covenant tables, `lienSaleGuard`, `guaranteePricingCents`, the credit-tool surface (`finance-credit.ts`) and the `get_lender_status`/`get_credit_status` readouts. Also re-checked the identity claim: `lenders.json` is no longer a stub - it names two counterparties and `get_lender_status` publishes the primary one (`namedLenderFromCatalog`, `catalog/finance.ts:102-106`; `finance.ts:1268, 1403-1419`).
Could not re-verify: actual draw/settlement behaviour across a season and any economic outcome - no dispatcher probe was authorized, so runtime is not re-probed (a fixed run would be seed 42, `realism_v1`, "standard diversified farm", 365 days).
Queries used: grep `lender_consent`, `new_debt_without_consent`, `COVENANT_NEW_DEBT_MARKER`, `lender_spread_step_up_pts`, `lender_line_spread`, `borrowOperatingLine`, `settleDueCreditDisbursements`, `namedLenderFromCatalog`, `lenders.json`, `get_lender_status`, `baseRateBps`; reads of lender.ts, credit.ts, finance-credit.ts, finance.ts (borrow/readout sections), lending-night.ts and lenders.json.
Evidence-class summary: all enhancement findings are **source-verified**; no runtime or committed-artifact evidence was added.
Findings: NEW-01 (High) permanent, year-unscoped covenant/consent markers force an uncurable breach and default; NEW-02 (Medium) Night's negative-cash sweep bypasses the persisted package limit; NEW-03 (Low) `get_lender_status` silently ignores `baseRateBps` outside `whatIf`.
Cross-report note: NEW-01 touches the same `programsState.applications` marker seam used by other finance reports; any fix must keep the `capex_cents` reset (`lending-night.ts:168-177`) and the `commercial_denial:` / `credit_rating:` readers working. No other assigned report proposes a conflicting change to these markers.
