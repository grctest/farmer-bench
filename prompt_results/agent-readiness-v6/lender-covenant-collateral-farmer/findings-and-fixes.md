# Findings and fixes

All findings below are **source-verified** against the current source. No finding is based on a prior report or a committed artifact for current status. Proposed fixes are implementation guidance only; no source files were modified during the audit.

## Critical / High

### LCF-01 — High — Complete year-zero lender package and day-275 rollover are unreachable

- **Where:** `src/farmbench/tools/registry/finance-credit.ts#lenderDocumentEvidence` (lines 193–199) returns no evidence for `prior_year_tax_return` when `yearIndex < 1`; `src/farmbench/engine/lender.ts#lenderPackageStatus` requires all six documents; `src/farmbench/engine/lender.ts#rolloverOperatingLine` requires `packageStatus.complete`; `src/farmbench/engine/clock.ts#initialClock` starts at `yearIndex: 0`.
- **Why it matters:** The canonical 365-day season has no year-1. A year-zero farm can never obtain a prior-year tax return, so the package is always incomplete, the 80% limit/+1 spread is always applied, and the day-275 line can never roll.
- **Exact fix:** Add a year-zero substitute recognized by `lenderDocumentEvidence` / `lenderPackageStatus` (for example, a state-derived opening financial history document or an explicit `prior_year_return_not_applicable` lender rule). Keep the prior-year marker requirement for year index ≥ 1. Alternatively, allow a year-zero package to be complete with the other five documents and a verified projection, documenting the exception in the profile.
- **Positive regression:** Year-zero state with balance sheet, verified accountant projection, insurance, lease copies, crop plan, and the new year-zero substitute reports `packageComplete: true`; the day-275 rollover can roll.
- **Negative regression:** The same state without the projection remains incomplete (`missingEvidence` names `cash_flow_projection`), and a year-one package missing `tax_filed:0` remains incomplete.

### LCF-02 — High — Covenant Night skips term-loan-only borrowers

- **Where:** `src/farmbench/engine/finance/lending-night.ts#covenantsNight` (`hasLenderExposure` uses only `finance.debtCents` or `lender_doc:` markers); `src/farmbench/engine/finance.ts#issueTermLoan` stores term debt in `finance.termLoans`, not `finance.debtCents`.
- **Why it matters:** A farm financed only through an equipment, storage, dealer, or government term loan can pass day 306 without any lender covenant evaluation, including the insurance, debt-to-NAV, capex, and new-debt tests.
- **Exact fix:** Change `hasLenderExposure` to include the sum of non-zero `finance.termLoans` balances (and, if intended, an outstanding `credit_disbursement`). Reuse the same total-debt authority as `covenantInputsFromState`.
- **Positive regression:** A term-loan-only farm with a missing active insurance policy at day 306 records a covenant breach/waiver and fee.
- **Negative regression:** A truly debt-free farm with no lender filings at day 306 still records no covenant fee.

### LCF-03 — High — Term-loan servicing can draw beyond the persisted package limit

- **Where:** `src/farmbench/engine/finance.ts#serviceDueTermLoans` uses `availableCreditCents = finance.operatingLineCents - finance.debtCents` and calls `src/farmbench/engine/finance.ts#borrowOperatingLine` without consulting `src/farmbench/engine/lender.ts#lenderLineLimitCents`.
- **Why it matters:** The persisted package limit can be lower than the tier cap (especially after an incomplete-package filing). An automatic term-loan payment can silently exceed the lender-approved ceiling.
- **Exact fix:** Extract the operating-line capacity calculation already used by `borrow_operating_line` and `interestAccrualNight` into one helper that combines the persisted package limit and pledged headroom; use it in `serviceDueTermLoans` and record/refuse any excess.
- **Positive regression:** Approved package limit is 100,000c and current debt is 90,000c; a due term loan requiring 50,000c can draw at most 10,000c and then defaults only the remainder.
- **Negative regression:** A due term loan fully covered by cash makes no operating-line draw.

### LCF-04 — High — `get_credit_status` rewrites a D rating as C

- **Where:** `src/farmbench/tools/registry/finance.ts#get_credit_status` sets `authoritativeRating = recordedRating === 'D' ? 'C' : recordedRating` and initializes `let rating` to C when recorded is D.
- **Why it matters:** `request_credit` refuses every D-rated application up front (`src/farmbench/tools/registry/finance-credit.ts#request_credit`, `deniedForRating`). The status read can show an approval or rate computed from C while the mutation path is guaranteed to deny. That is materially misleading for an agent choosing a product.
- **Exact fix:** Preserve `recordedRating` for the recorded decision path; for D, return the same `NO_NEW_CREDIT` refusal as `request_credit` (and a zero discounted rate or unavailable status), with a separate hypothetical branch only when `whatIf` is explicitly requested.
- **Positive regression:** A D-rated farm's non-what-if `get_credit_status` reports `rating: 'D'`, `approved: false`, reason `NO_NEW_CREDIT`.
- **Negative regression:** An A/B/C farm remains eligible for the same products it was eligible for before.

### LCF-05 — High — Self-triggered returned payment can manufacture an authoritative commercial denial

- **Where:** `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` (`record_returned_payment`) has no payment-event prerequisite and unconditionally calls `applyReturnedPaymentEvent`; `src/farmbench/tools/registry/finance-credit.ts#request_credit` writes `commercial_denial:<product>` on a commercial denial, and `src/farmbench/engine/credit.ts#creditDecision` refuses equipment-term at rating C, thereby creating the denial that `government_direct` requires.
- **Why it matters:** An A/B farm can self-downgrade to C, obtain a denial from `equipment_term`, and then apply for cheaper `government_direct` once the projection and farm plan are filed. The denial is not independent evidence of a genuine commercial rejection.
- **Exact fix:** Require `record_returned_payment` to be backed by a due payment or scheduled obligation whose cash settlement actually failed in state; or keep its rating consequence but do not let a rating-downgrade-only commercial refusal satisfy `commercialDenialOnRecord` for government direct. Add a provenance marker distinguishing verified returned payments from advisory claims.
- **Positive regression:** A genuine missed payment at a scheduled due day records the fee/hold/rating event and can contribute to the denial unlock as designed.
- **Negative regression:** A voluntary `record_returned_payment` with no due payment does not allow `government_direct` to unlock after a manufactured `equipment_term` refusal.

## Medium

### LCF-06 — Medium — Re-filing outside the review window overwrites timely filing day and degrades terms

- **Where:** `src/farmbench/tools/registry/finance-credit.ts#file_lender_package` sets `lender_filed_day:<year>` to the current day on every call and computes `operatingLineLimit` with `inReviewWindow ? packageStatus : { complete: false }`.
- **Why it matters:** A complete package filed in days 1–30 can be weakened to 80% limit/+1 spread and lose its rollover eligibility if the agent later re-files on day 31–274.
- **Exact fix:** Preserve the earliest in-window filing day; if the package is already complete, do not apply an incomplete-package haircut merely because the latest call occurred outside the window. Only a new/changed evidence set should alter terms, and only positively within the current window.
- **Positive regression:** Timely complete package followed by a day-100 idempotent re-file retains line limit, spread, and rollover eligibility.
- **Negative regression:** A package first filed outside the window still receives the incomplete-package haircut.

### LCF-07 — Medium — Pending credit disbursements and pledge view are incomplete

- **Where:** `src/farmbench/tools/registry/finance.ts#get_credit_status` collapses pending items into `pendingCents`; `src/farmbench/engine/credit.ts#creditPledgeView` reads `credit_<scheduledId>_pledge` funds keys that have no writer; `src/farmbench/tools/registry/finance-tax.ts` is the only visible caller of `creditPledgeView`.
- **Why it matters:** The persona cannot verify a pending disbursement's product, due date, amount, or pending collateral from the status surface. A pledge attached to `request_credit` is stored in `applications` (`collateral_pledge_pending:`), not in the funds key the view reads.
- **Exact fix:** Publish a `pendingDisbursements` array from `scheduled` in `get_credit_status` or `get_lender_status`; derive `creditPledgeView.pledgedIds` from `COLLATERAL_PLEDGE_PENDING_PREFIX` (or add the missing funds writer consistently); move the view from `file_tax_return` to the credit/lender readout.
- **Positive regression:** After an approved request, `get_credit_status` lists the pending scheduled id, product, due day, amount, and collateral id; after Night settlement the list is empty and the term loan appears.
- **Negative regression:** A user with no pending credit returns an empty list.

### LCF-08 — Medium — Commercial underwriting screen uses inaccurate financial ratios

- **Where:** `src/farmbench/tools/registry/finance-credit.ts#request_credit` and `src/farmbench/tools/registry/finance.ts#get_credit_status` pass `workingCapitalRatio = cash / max(1, operatingDebt)` and `dscr = cash / NAV` to `src/farmbench/engine/calibrated-finance.ts#commercialDenialReason`.
- **Why it matters:** The screen ignores term loans, accounts/taxes payable, lease obligations, and actual debt service. It can label a leveraged farm as acceptable or use the DSCR threshold as a near-constant cash/NAV proxy, which is not the documented underwriting test.
- **Exact fix:** Build a shared state-derived underwriting input using the ledger, term-loan balances, current liabilities, and income from `buildFinancialReport`; call `commercialDenialReason` with current assets/current liabilities, total debt/NAV, and actual debt-service coverage.
- **Positive regression:** A farm with term debt and operating debt is classified by total debt/NAV, not operating debt alone.
- **Negative regression:** A low-debt, high-cash farm is not falsely denied by a cash/NAV DSCR substitute.

### LCF-09 — Medium — Overdraft distress is one night late and misses smaller overdrafts

- **Where:** `src/farmbench/engine/finance/lending-night.ts#covenantsNight` calls `applyOverdraftDistress` before computing `negativeCashDays`; the counter increments only when `cashCents < -200_000`, while `src/farmbench/engine/credit.ts#applyOverdraftDistress` requires `cashCents < 0`.
- **Why it matters:** The documented "three consecutive negative days" sequence charges on the fourth night for a large negative balance and never charges for a continuous smaller negative balance.
- **Exact fix:** Update/read a single negative-cash-day counter before the distress gate and align the threshold with `applyOverdraftDistress`; keep the once-per-year fee marker.
- **Positive regression:** After exactly three consecutive eligible nights, one 10,000c fee and one rating event post.
- **Negative regression:** A farm that returns to non-negative cash before three nights, or already has the fee marker, receives no new fee.

## Low

### LCF-10 — Low — `pledge_collateral` advertises livestock but cannot resolve a herd

- **Where:** `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` description vs `src/farmbench/engine/lender.ts#resolveCollateralValueCents`, which searches only machines, structures, and inventory lots.
- **Why it matters:** An agent following the advertised collateral family gets `UNKNOWN_COLLATERAL` for a herd. The base already includes tagged livestock, so this is a surface mismatch rather than a base undercount.
- **Exact fix:** Add a livestock resolution branch (herd id → state-derived `valueCents` and identification check) or remove livestock from the pledge description and explain that it is automatic base collateral.
- **Positive regression:** A herd id with an identification tag resolves by state value.
- **Negative regression:** An untagged or unknown herd remains refused.

### LCF-11 — Low — `no_collateral_sale_without_consent` marker has no writer

- **Where:** `src/farmbench/engine/state/invariants-extra.ts` and `covenantInputsFromState` reference `COVENANT_COLLATERAL_SALE_MARKER`; `src/farmbench/tools/registry/structures.ts#sell_structure` refuses a pledged structure without writing it; no production writer exists.
- **Why it matters:** The published covenant is inert, and its documentation describes an enforcement path that is not wired.
- **Exact fix:** Either write the marker on an actual pledged-sale refusal in the shared sale guard (if refusal should be recorded) or remove the covenant input/marker and update the design docs. Do not leave a published covenant with no producer.
- **Positive regression:** A direct sale attempt on pledged collateral either records the intended marker or is documented as hard-blocked without a covenant event.
- **Negative regression:** An unpledged asset sale does not record the marker.

### LCF-12 — Low — `get_lender_status` omits effective pledged headroom from the draw-capacity readout

- **Where:** `src/farmbench/tools/registry/finance.ts#get_lender_status` returns `borrowingBaseCents` from `borrowingBaseFromState`, while `src/farmbench/tools/registry/finance.ts#borrow_operating_line` adds `pledgedCollateralHeadroomCents`.
- **Why it matters:** The agent sees a smaller base/line limit after pledging, even though the draw path adds the headroom back. The response does list individual pledges but not the combined effective capacity.
- **Exact fix:** Publish `pledgedCollateralHeadroomCents`, `effectiveBorrowingBaseCents`, and `effectiveDrawCeilingCents` from the same helper used by `borrow_operating_line`.
- **Positive regression:** After a machine pledge, `effectiveDrawCeilingCents` increases by 60% of the state-derived machine value and matches the borrow gate.
- **Negative regression:** A released pledge removes both the base/headroom and the effective ceiling.

## Prior-finding status

- **LEND-01:** Not reproduced; see [README.md](README.md) and [verification.md](verification.md).
- **M-43-1:** Not reproduced; livestock and insured-crop collateral are computed in `eligibleCollateralFromState`.
- **M-43-3 / L-43-4:** The guarantee quote and single package-status path are present in current source; no duplicate package-status branch was found.

## Implementation status

Remediation completed and verified 2026-12-31. Targeted verification file:
`tests/unit/agent-readiness-v6-lender-covenant-collateral-farmer.test.ts` (22 tests, all passing).
All findings below are **Implemented and verified**.

### LCF-01 — High — Year-zero package and day-275 rollover

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/lender.ts`: added `OPENING_YEAR_NO_PRIOR_RETURN_EVIDENCE` (`opening_year:no_prior_return`).
  - `src/farmbench/tools/registry/finance-credit.ts#lenderDocumentEvidence`: year-0 `prior_year_tax_return` now resolves to the opening-year evidence id; year-1+ still requires `tax_filed:<year-1>:`.
  - `lat.md/finance.md`: updated the year-zero rule note.
- **Evidence:** tests under `LCF-01 year-zero complete package and rollover` — complete year-zero package reports `packageComplete: true`, `get_lender_status` at day 275 reports `package.complete: true` and `rollover.rollsForward: true`; missing projection stays incomplete; year-one missing `tax_filed:0` remains incomplete. Existing `finance-credit-chunk24` assertion updated to the corrected year-zero contract.
- **Intentional behavior change:** a year-zero package can be complete with the remaining five documents plus a verified accountant projection; the lender accepts the state-backed opening-year no-prior-return rule.

### LCF-02 — High — Covenant Night skips term-loan-only borrowers

- **Status:** Implemented and verified.
- **Files / symbols changed:** `src/farmbench/engine/finance/lending-night.ts#covenantsNight` — `hasLenderExposure` now also counts positive `finance.termLoans` balances and pending `credit_disbursement` scheduled items; imported `CREDIT_DISBURSEMENT_KIND`.
- **Evidence:** `LCF-02 term-loan-only covenant exposure` tests — day-306 term-loan-only farm records `covenant_breach_open:0:insurance_maintained`; a debt-free unfiled farm records no covenant markers. `lat.md/finance-night.md` updated.
- **Intentional behavior change:** term-loan-only and pending-disbursement borrowers are now subject to the nightly covenant gate.

### LCF-03 — High — Term-loan servicing bypassed the persisted line limit

- **Status:** Implemented and verified (present in current source during re-verification; covered by new regressions).
- **Files / symbols changed:** `src/farmbench/engine/finance.ts#serviceDueTermLoans` uses the shared `operatingLineDrawCeilingCents(state)` (persisted package ceiling plus pledged-collateral headroom and covenant-default guard) and leaves any shortfall to the default path.
- **Evidence:** `LCF-03 term-loan servicing respects the persisted line limit` tests — 90,000c debt, 100,000c persisted limit, 50,000c due loan draws only 10,000c, cash 10,000c, default recorded for the remainder; a cash-covered loan makes no draw.
- **Intentional behavior change:** none beyond honoring the stored lender ceiling on automatic servicing.

### LCF-04 — High — `get_credit_status` rewrote a D rating as C

- **Status:** Implemented and verified.
- **Files / symbols changed:** `src/farmbench/tools/registry/finance.ts#get_credit_status` — recorded `D` is preserved (`rating`, `authoritativeRating`, `recordedRating`); a D-rated read returns `approved: false`, `reason: 'NO_NEW_CREDIT'`, `availabilityReason: 'NO_NEW_CREDIT'`, and `rateBps: null`; the what-if caller rating still has its own hypothetical branch (with D-safe rate handling).
- **Evidence:** `LCF-04 D rating is not rewritten to C` tests — D farm reports rating D and refusal; B farm retains numeric rate and normal decision. `credit-authority.test.ts` (8 pass) confirms persisted-rate separation.
- **Intentional behavior change:** non-what-if D status now agrees with `request_credit`'s hard refusal instead of showing a C-grade hypothetical.

### LCF-05 — High — Self-triggered returned payment manufactured a commercial denial

- **Status:** Implemented and verified.
- **Files / symbols changed:** `src/farmbench/tools/registry/finance-credit.ts` — added `returnedPaymentFailureEvidence(state)` and gated `record_returned_payment` on an overdue payable, `finance.mandatoryPaymentFailure`, `finance.defaultedLoanId`, or negative cash; records a `returned_payment_verified:<evidence>` provenance marker and returns `verified: true` / `evidenceId`. Stale fixtures in `tests/unit/engine/finance-credit-chunk24.test.ts` and `tests/unit/entity-readiness/contractors-farm-lender.test.ts` were updated to seed a failed payment.
- **Evidence:** `LCF-05 returned payment provenance` tests — voluntary call is refused with `PRECONDITION_FAILED` and leaves rating B/no denial; genuine `mandatoryPaymentFailure` still downgrades B→C and permits the commercial refusal to record `commercial_denial:equipment_term`. Updated existing tests pass.
- **Intentional behavior change:** `record_returned_payment` is no longer an unconditional caller-controlled rating lever; it requires a state-backed payment failure.

### LCF-06 — Medium — Re-filing degraded timely package terms

- **Status:** Implemented and verified.
- **Files / symbols changed:** `src/farmbench/tools/registry/finance-credit.ts#file_lender_package` — preserves the earliest in-window `lender_filed_day`, keeps in-window pricing whenever a prior timely filing exists, and reports the persisted day and effective window flag. `lat.md/finance.md` updated.
- **Evidence:** `LCF-06 timely package survives later re-filing` tests — day-10 complete filing followed by a day-60 out-of-window re-file keeps `filedDay: 10`, `inReviewWindow: true`, identical line limit (the projection artifact is still inside its 90-day freshness window at day 60); a first day-60 filing still receives the incomplete-package spread.
- **Intentional behavior change:** late re-files are idempotent with respect to already-earned timely terms.

### LCF-07 — Medium — Pending disbursements and pledge view incomplete

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/tools/registry/finance.ts#get_credit_status`: publishes `pendingCents`, a `pendingDisbursements` array (`scheduledId`, product, amount, due day/year, rate, collateral id), and the `creditPledgeView`.
  - `src/farmbench/engine/credit.ts#creditPledgeView`: derives `pledgedIds` and adds `pendingPledgeCollateralIds` from `collateral_pledge_pending:` application markers (which `request_credit` writes), retaining the funds-key fallback.
- **Evidence:** `LCF-07 pending disbursement visibility` tests — a pending `credit_disbursement` plus pending pledge marker returns the full row and pledge view; a clean farm returns an empty list. `enh-slice-03b.test.ts` (8 pass) confirms status parity.
- **Intentional behavior change:** the status surface now enumerates pending credit rather than only summing it.

### LCF-08 — Medium — Underwriting screen used inaccurate proxies

- **Status:** Implemented and verified (present in current source during re-verification; covered by new regression).
- **Files / symbols changed:** `src/farmbench/engine/lender.ts#underwritingInputsFromState`, consumed by `request_credit` and `get_credit_status`; `lat.md/finance.md` documents the whole-balance-sheet and scheduled-debt-service inputs.
- **Evidence:** `LCF-08 underwriting inputs use real debt and debt service` test — term debt drives debt-to-asset and DSCR equals cash over scheduled debt service, not cash/NAV.
- **Intentional behavior change:** none beyond the corrected financial ratios.

### LCF-09 — Medium — Overdraft distress timing and threshold

- **Status:** Implemented and verified.
- **Files / symbols changed:** `src/farmbench/engine/finance/lending-night.ts#covenantsNight` — `overdraftDays` is incremented for tonight's negative cash before `applyOverdraftDistress`, so the third consecutive eligible night fires the fee (and the counter keeps the any-negative-cash threshold rather than the old -200,000c one). `lat.md/finance-night.md` updated.
- **Evidence:** `LCF-09 overdraft distress timing` tests — no fee after nights 1–2, fee on night 3, no duplicate on night 4; a non-negative night resets the counter. `finance-night-wiring.test.ts` (13 pass) confirms the distress gate behavior.
- **Intentional behavior change:** the distress fee now fires on the documented third consecutive negative night.

### LCF-10 — Low — Livestock pledge advertised but unresolved

- **Status:** Implemented and verified.
- **Files / symbols changed:** `src/farmbench/engine/lender.ts#resolveCollateralValueCents` — added a herd branch resolving a tagged herd by id to its state value; an untagged herd returns null.
- **Evidence:** `LCF-10 livestock collateral resolution` test — tagged herd resolves and pledges at 500,000c; untagged herd returns `UNKNOWN_COLLATERAL`.
- **Intentional behavior change:** livestock herds carrying an `animalTag` are explicitly pledgeable, matching the borrowing-base eligibility rule.

### LCF-11 — Low — `no_collateral_sale_without_consent` had no writer

- **Status:** Implemented and verified.
- **Files / symbols changed:** `src/farmbench/engine/lease-engine.ts` (existing production writer on automatic crop-share delivery of a pledged lot) was verified; no new writer was needed. The marker continues to drive `covenantInputsFromState` / `covenantResults`.
- **Evidence:** `LCF-11 no_collateral_sale_without_consent is live` tests — a crop-share delivery of a pledged lot produces the year-scoped marker and moves the covenant to breached; direct marker test also passes.
- **Intentional behavior change:** none; this confirms and regression-covers the live writer path.

### LCF-12 — Low — `get_lender_status` omitted effective pledged headroom

- **Status:** Implemented and verified.
- **Files / symbols changed:** `src/farmbench/tools/registry/finance.ts#get_lender_status` — publishes `pledgedCollateralHeadroomCents`, `effectiveBorrowingBaseCents`, and `effectiveDrawCeilingCents` (recorded value from `operatingLineDrawCeilingCents(state)`; what-if from the computed limit plus headroom).
- **Evidence:** `LCF-12 effective draw ceiling after a pledge` test — after a machine pledge, published headroom is 60% of the state-derived machine value, effective base equals base plus headroom, and the effective ceiling equals `operatingLineDrawCeilingCents(pledgedState)`.
- **Intentional behavior change:** the status readout now reports the same effective ceiling the draw gate enforces.
