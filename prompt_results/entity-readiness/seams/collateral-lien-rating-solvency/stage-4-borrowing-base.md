# Stage 4: Borrowing base

Verdict: **Partial** · Evidence class: **source-verified** (no runtime probe)

Claim under test: the rating and pledge together size new credit; a downgrade cannot be ignored by a later draw.

## Evidence matrix

| Gate | Result | Evidence (exact symbol / line) |
|---|---|---|
| Exposed | Pass | `request_credit` (`tools/registry/finance-credit.ts:174`), `borrow_operating_line` (`tools/registry/finance.ts:367`), `repay_operating_line`, `get_credit_status`, `file_lender_package`. |
| Reachable | Pass | Approved product / existing line + a real pledged asset (`pledge_collateral`) produce headroom. |
| Executed | Pass (pledge half) | Draws post cash/operating_loan through `finance.ts#borrowOperatingLine:274-312`; headroom from `pledgedCollateralHeadroomCents(deriveCollateralFunds(state))` (`:282-284`). |
| Effective | **Partial** | Pledge sizes the draw; **the rating does not** (F-02). Band terms do not distinguish `D` from `A`/`B` (F-03). |
| Observable / recoverable | Pass | Handler returns `limitCents`, `collateralHeadroomCents`, `consentGranted`; `get_lender_status` publishes `standingBand` and line limit. |
| Settled / durable | Pass | `file_lender_package` persists `lender_line_limit:<year>:cents` and spread (`finance-credit.ts:710-712`); draws post balanced ledger entries. |
| Repeatable / economical | Pass | Headroom re-derived per draw; released collateral drops out; rating marker single-valued. |

## Complete trace

- **Public tools / handlers:**
  - `request_credit` (`finance-credit.ts:174-...`) computes `creditProductAvailable(product, ratingRaw, prerequisites)` (`:311-315`) and denies `D` (`:316-318`), else `creditDecision` (`:330-335`). This half of the seam respects the rating.
  - `borrow_operating_line` (`tools/registry/finance.ts:367-484`) checks the persisted line limit (`lenderLineLimitCents`, `:388`) plus pledge headroom (`:389-397`) and the operating-line cap (`:416-431`), then calls `borrowOperatingLine` (`:434`).
- **Mutation (pledge sizing):** `engine/finance.ts#borrowOperatingLine:274-312` — `debtCents + amount <= operatingLineCents + pledgedCollateralHeadroomCents(deriveCollateralFunds(state))`; balanced `cash` debit / `operating_loan` credit (`:291-304`).
- **Mutation (band sizing):** `tools/registry/finance-credit.ts#file_lender_package:690-702` builds `band = lenderStandingBand({... rating: creditRatingFromApplications(applications)})` and calls `operatingLineLimit(tierCap, borrowingBase, packageStatus, band)` (`engine/lender.ts:384-409`), persisting the limit/spread. `LENDER_BAND_TERMS` (`lender.ts:366-376`) makes `STRONG`/`STABLE`/`WATCH` identical and only `RESTRICTED` tighter.
- **Night caller:** `engine/finance/lending-night.ts#...:96` calls `borrowOperatingLine` on rollover; `:77` applies `lenderStandingTermFactor` (reputation, not rating) to term pricing.
- **Observation:** `get_credit_status` names `request_credit` as loan opener; `borrow_operating_line` result discloses `limitCents`, `collateralHeadroomCents`, `consentRequested/consentGranted`.
- **Ledger effect:** every successful draw is a balanced posting; no cash mint.
- **Invariants / gaps:**
  - `creditProductAvailable` (`credit.ts:779-810`) is the only rating gate, and it applies to `request_credit` products — **not** to `borrowOperatingLine` (F-02). In the tool handler the `rating !== 'D'` test at `finance.ts:443` only decides whether optional `consent:true` is granted; without it the draw succeeds and merely stamps `COVENANT_NEW_DEBT_MARKER` (`:467`).
  - `lenderStandingBand` (`lender.ts:1305-1317`) maps `D → STABLE`; `LENDER_BAND_TERMS.STABLE === LENDER_BAND_TERMS.STRONG`, so a non-covenant-breach `D` keeps full limit and zero spread (F-03).
  - `lenderStandingTermFactor` (`credit.ts:902`) scales term-loan interest by **reputation**, so a *loan-default* `D` does raise future term-loan rates via `recordLoanDefaultConsequences` → `recordDefaultReputation`, but an overdraft-only `D` does not.

Findings: **F-02 (Medium)**, **F-03 (Medium)** — see [findings-and-fixes.md](findings-and-fixes.md). Runtime behavior was not re-probed.
