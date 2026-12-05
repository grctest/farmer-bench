# Findings and fixes — liquidity-manager farmer (34)

Severity rubric per prompt §6. Prior IDs (V34-01/02/03) are historical leads only; statuses below are re-derived from current source. Seed/ruleset/scenario: not re-probed. Horizon 365d. All findings source-verified.

## High

### L34-H1 — Overdue payables vanish from the payable wall, projection and alerts
- **Where:** `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` — inner `push` returns when `ordinal < start` (line 80); overdue branches for term loans (145-147), lease rent (204), property tax (223,235), mandatory failure (239-250) are unreachable same-year; recorded obligations with past dueDay are re-dated +1 year (122-135). Consumers: `get_upcoming_obligations`, `project_cash_flow`, observation `cashFlow` (`observe-views.ts:3583`).
- **Impact:** the persona's core signal (Stage 1/2/6) omits the most urgent items; `overdueCents` undercounts; shortfall and high alert can both miss an overdue-only wall.
- **Fix:** in `upcomingObligationItems.push`, clamp overdue ordinals to `start` instead of dropping (keep `overdue:true`, sort first), include them in `totalCents`/`overdueCents`; for `state.obligations` use current-year ordinal with `overdue = dueDay < day` rather than rolling to next year. Do not special-case paid items here — settled items are already removed from their source collections by Night passes.
- **Regression (+):** state with term loan due yesterday (balance>0) → `get_upcoming_obligations(horizonDays=1)` contains it first with `overdue:true`, total/overdueCents include it; `project_cash_flow` shortfall reflects it.
- **Regression (−):** state with all payables settled/removed → wall empty, `overdueCents=0`, no phantom overdue rows after Night settlement removes the scheduled item.

### L34-H2 — Permanent covenant breach marker and permanent lender consent (opposite asymmetries)
- **Where:** `src/farmbench/engine/credit.ts#COVENANT_NEW_DEBT_MARKER` (937) + `#withCovenantMarker` (943, never removed — grep: definition + read in `lender.ts#covenantInputsFromState:953` only); `src/farmbench/tools/registry/finance.ts#borrow_operating_line` consentKey `'lender_consent:new_debt'` (380) not year-stamped, `consented = applications.includes(consentKey)`.
- **Impact:** one unconsented draw ⇒ `no_new_debt` breaches every subsequent year at day 306 (waiver fee + spread step-up annually, no cure path); one consented draw ⇒ consent forever, annual package condition never re-bites. Second-cycle repeatability fails.
- **Fix:** year-stamp both markers (`new_debt_without_consent:<yearIndex>`, `lender_consent:new_debt:<yearIndex>`); `covenantInputsFromState` checks current-year marker; `checkLenderCovenants` cure/zero-breach path and a consented draw clear the current-year breach marker; backfill interpretation: legacy unstamped marker counts only for its draw year if known else current year once.
- **Regression (+):** unconsented draw in year 0 → breach priced at year-0 day 306; consented draw / cure in year 1 → year-1 covenantResults `no_new_debt.breached=false`, no waiver fee posting in year 1 Night.
- **Regression (−):** unconsented draw in year 1 (no consent that year) still breaches year-1 `no_new_debt` even though consent existed in year 0.

### L34-H3 — Uncured covenant default is toothless without a term loan (and arbitrary with one)
- **Where:** `src/farmbench/engine/lender.ts#checkLenderCovenants` default branch (1080-1112): `defaultedLoanId` set only from `termLoans[0]`; `src/farmbench/engine/scoring.ts#bankruptcyReason` fires `loan_default` only when `defaultedLoanId !== undefined`.
- **Impact:** line-only farm past cure-by day keeps borrowing (handler caps by line+collateral only); message says "line in default" but nothing enforces it. With term loans, an arbitrary first loan (possibly years from due) becomes the defaulted loan.
- **Fix:** set a dedicated `finance.covenantDefaultedYearIndex` (or `defaultedLoanId:'operating_line'` sentinel handled in `bankruptcyReason` + `rolloverOperatingLine` + borrow handler); `bankruptcyReason` returns `covenant_default` when sentinel present and uncured; borrow handler refuses new draws while sentinel active; remove termLoans[0] selection.
- **Regression (+):** line-only state, breach uncured past cureByDay → next Night sets sentinel, `bankruptcyReason='covenant_default'`, `borrow_operating_line` refused with enablingTool `get_lender_status`.
- **Regression (−):** breach cured before cureByDay (ratios back inside thresholds) → no sentinel, no default marker retained, borrowing still allowed.

## Medium

### L34-M1 — What-if shape divergence between get_lender_status and get_credit_status (ex-V34-02)
- **Where:** `finance.ts#get_lender_status` — whatIf replaces top-level `borrowingBaseCents`/`covenantBreached` (via legacy `lender.ts#covenantBreached` debt/ebitda) while `covenants[]` still shows recorded `covenantResults`; `ignoredRateArgs` explicitly excludes `baseRateBps` (1267-1269) so non-whatIf baseRateBps is silently dropped. `get_credit_status` instead elevates whatIf into decision fields plus a nested `hypothetical`.
- **Fix:** unify contract: top-level always `recorded`; whatIf only under `hypothetical{}`; compute hypothetical breaches with `covenantResults(covenantInputsFromState-like inputs)` not `covenantBreached`; include `baseRateBps` in ignoredArgs when not whatIf. Update both handlers + descriptions.
- **Regression (+):** `get_lender_status{whatIf:true, debtCents:…}` → top-level recorded unchanged, `hypothetical.covenantBreached` equals `hypothetical.covenants` breaches; `basis:'hypothetical'` only inside hypothetical.
- **Regression (−):** no-whatIf calls with rating/prime/baseRateBps → all echoed in `ignoredArgs`, recorded fields identical to clean call.

### L34-M2 — Payables-only projection is disclosed but still incomplete as a treasury forecast (ex-V34-03)
- **Where:** `finance.ts#project_cash_flow` (basis/disclosure verified) + `obligations-night.ts#PAYABLE_SCHEDULED_KINDS` excludes `credit_disbursement` inflows; no receivables, scheduled income, auto-draw or future accrual modelling; observation slice same limitation.
- **Fix:** keep `basis:'payables_only'` for the headline balance but add explicit sections: `scheduledDisbursements` (pending credit items in horizon), `receivablesCents` (ledger receivables balance, labelled not scheduled), `autoDrawHeadroomCents` (line−debt); alert text names the missing legs. Alternatively rename headline to `projectedPayablesBalanceCents`.
- **Regression (+):** pending approved disbursement inside horizon → projection shows it as separate inflow section and a `netAfterKnownDisbursementsCents` ≠ misleading headline conflated with forecast.
- **Regression (−):** no disbursements/receivables → new sections zero/absent, legacy `basis`/`shortfallCents` unchanged.

### L34-M3 — get_credit_status advisory diverges from request_credit (D→C, missing denial screen)
- **Where:** `finance.ts#get_credit_status` maps recorded D→C for decision/rate (1085,1108) and never computes `commercialDenialScreen`; `finance-credit.ts#request_credit` denies D (`deniedForRating`) and screens via `commercialDenialReason`. `credit.ts#creditDecision` gov-direct screen check only fires when screen `=== null` explicitly passed.
- **Fix:** extract shared prerequisite builder used by both handlers (rating raw incl. D, screen from same cash/NAV proxies, filings); `get_credit_status` returns denied decision for D and `NO_COMMERCIAL_DENIAL` parity for government_direct.
- **Regression (+):** D-rated state → `get_credit_status` approved:false reason NO_NEW_CREDIT matching `request_credit` CREDIT_DENIED.
- **Regression (−):** A/B/C clean state → both approve same product/amount/rateBps/lag.

### L34-M4 — repay_operating_line silently caps and reports requested amount as repaid
- **Where:** `engine/finance.ts#repayOperatingLine` (payment=min(requested,debt,max(0,cash)), no-op if 0) + `finance.ts#repay_operating_line` returns `data:{amountCents: requested}` unconditionally on OK.
- **Fix:** return actual `paymentCents`, `shortfallCents`, `remainingDebtCents`; when requested>payment due cash/debt bounds, use code `VALIDATION_ERROR`/`INSUFFICIENT_FUNDS` (or OK-partial only if tool-codes status permits) — never echo requested as paid.
- **Regression (+):** debt 100, cash 40, repay 100 → data paymentCents 40, remainingDebt 60, cash 0, ledger single 40 posting.
- **Regression (−):** cash 0 → rejection (not OK), state hash unchanged, no ledger posting.

### L34-M5 — refinance_loan double-charges refinanced emergency micro loans; no consent/underwriting
- **Where:** `finance.ts#refinance_loan` (no EMERG-MICRO exclusion; replacement id keeps prefix) vs `engine/finance.ts#accrueEmergencyMicroInterest` (prefix match) + `#accrueTermLoanInterest` (annual bps on same loan); no covenant marker/consent check unlike borrow path.
- **Fix:** reject loans whose id starts with `EMERGENCY_MICRO_LOAN_PREFIX` (and require loan due within current/next year? keep simple: product-prefix exclusion) with enablingTool `request_emergency_micro`; add unconsented-refinance covenant marker consistent with borrow path (year-stamped per L34-H2 fix).
- **Regression (+):** refinanced equipment term loan → single annual accrual leg, balance+fee, due+1yr.
- **Regression (−):** EMERG-MICRO loan refinance → rejection, original loan/balance unchanged, no ledger posting.

### L34-M6 — Storage-facility down payment is never enforced or collected
- **Where:** `engine/credit.ts#creditDecision` storage branch checks only `newStorage`; `finance-credit.ts#request_credit` passes constant downPaymentPct and returns `requiredDownPaymentCents` informationally; `settleDueCreditDisbursements` issues full amount with no down-payment posting.
- **Fix:** prerequisite builder passes actual cash-backed down payment (0 until posted); at request require `cashCents >= requiredDownPaymentCents` else `INSUFFICIENT_FUNDS`→`borrow_operating_line`; at disbursement post down-payment debit (cash→prepaid/equipment equity account per chart) once via marker keyed by scheduled id.
- **Regression (+):** cash ≥15% → approval, disbursement posts loan cash and down-payment cash-out exactly once, NAV nets correctly.
- **Regression (−):** cash <15% → CREDIT_DENIED/INSUFFICIENT_FUNDS, nothing scheduled.

### L34-M7 — Cross-year credit disbursement blocked at request while advisory advertises it
- **Where:** `finance-credit.ts#request_credit` `LEAD_TIME_EXCEEDS_HORIZON` when disbursement passes current-year day 365 (358-386) vs `creditSettlementDay` crossYear + `get_credit_status.nextApplication*`; `settleDueCreditDisbursements` exact-day match only.
- **Fix:** allow scheduling with `dueYearIndex = disbursement.yearIndex` (schema already supports), keep advisory parity; make settlement catch-up (`dueAbsolute <= todayAbsolute`) instead of exact equality for robustness. If product decision is in-year-only, remove cross-year fields from advisory instead.
- **Regression (+):** request on day 360 with 30d lag → scheduled next-year, Night on disbursement day issues loan + notice.
- **Regression (−):** disbursement beyond 365-day attempt horizon when session horizon set → still refused `LEAD_TIME_EXCEEDS_HORIZON` with nextApplicationDay.

### L34-M8 — Day-275 rollover freeze permanently shrinks the operating line
- **Where:** `lender.ts#rolloverOperatingLine` mutates `finance.operatingLineCents = min(line,debt)`; grep shows no restore assignment; borrow caps (`finance.ts` handler + `engine/finance.ts#borrowOperatingLine`) and Night auto-draw key off the mutated tier; next-year `file_lender_package` funds limit cannot raise it (collateral headroom aside).
- **Fix:** store freeze in funds (`line_frozen:<year>:cents` = frozen tier) and derive effective tier per year: `effectiveLineCents(state,year) = frozen<year> ?? scenario tier`; clear on complete-package filing in review window. Keep scenario tier immutable.
- **Regression (+):** failed rollover year 0 (frozen), complete package year 1 in window → effective tier restored, borrow up to restored line+headroom succeeds.
- **Regression (−):** failed rollover year 0, incomplete package year 1 → tier stays frozen, draws above frozen+headroom refused.

## Low

### L34-L1 — Accrued-interest ledger accounts drift from principal on repayment
- **Where:** `engine/finance.ts#accrueInterest` credits `accrued_interest`; `#repayOperatingLine` debits entire payment to `operating_loan`; `pay_off_lien` pays ledger operating balance only.
- **Fix:** split repayment legs interest-first (debit accrued_interest up to its balance, remainder operating_loan) and return leg amounts; assert both accounts ≥0 in invariants extra if chart requires.
- **Regression (+):** principal 100, accrued 10, repay 15 → accrued_interest 0, operating_loan 95, debtCents 95.
- **Regression (−):** repay ≤ accrued → operating_loan balance unchanged.

### L34-L2 — Discoverability/document drift
- **Where:** `file_lender_package` MISSING_DOCUMENT payload lacks `enablingTool` (accountant consultation via `manage_consultation`); lender notices lack enablingTool; prompt §1/lat docs name `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` which do not exist in `lat.md/` directory listing (source-verified by directory read); `get_lender_status` description omits its whatIf surface.
- **Fix:** add `enablingTool:'manage_consultation'` to MISSING_DOCUMENT + covenant notices (`get_lender_status`); mention whatIf in description; remove/replace stale lat.md filenames in prompt template (outside this audit's write scope — reported only).
- **Regression (+):** name-only cash_flow_projection filing → MISSING_DOCUMENT with enablingTool manage_consultation.
- **Regression (−):** verified artifact filing still OK, no enablingTool regression.

## Resolved / historical (re-derived, not findings)

- **V34-01 (historical): substantially fixed.** `get_credit_status` without whatIf ignores+echoes caller rating/product/amount/filings and prices from authoritative state; `request_credit` ignores caller rating/prime/tenor. Residual advisory divergence tracked as L34-M3, not a caller-override mint.
- **V34-02 → L34-M1, V34-03 → L34-M2** (still open, narrowed by disclosure/shape fixes above).
- No Critical found: no money-mint, duplicate-registration, or core-loop dead tool was source-verified. Registry duplicate names throw at construction; lien guards have live callers across sale outlets.
