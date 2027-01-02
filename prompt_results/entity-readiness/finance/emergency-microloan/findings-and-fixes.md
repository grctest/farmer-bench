# Findings and fixes

Re-derived from current source on 2026-12-29 for `prompts/plan-prompt/finance-10-emergency-microloan.md`.

Evidence classes are marked per finding. All findings below are **source-verified**; none was runtime-probed. Severity follows the effect on the instrument's published terms and the agent's operational loop.

## Summary

| ID | Severity | Finding | Primary source |
|---|---|---|---|
| EM-05 | High | `refinance_loan` converts an emergency micro-loan into a one-year loan and breaks its 10-day period schedule | `src/farmbench/tools/registry/finance.ts` (`refinance_loan`), `src/farmbench/engine/credit.ts#emergencyMicroLoanNextChargeDay` |
| EM-06 | Medium | First 8% period charge is avoidable by repaying before the due-day Night | `src/farmbench/engine/finance.ts#accrueEmergencyMicroInterest` |
| EM-07 | Medium | Loan row stores `annualInterestBps: 0`; accrued-liability paths understate the pending period charge | `src/farmbench/engine/finance.ts#requestEmergencyMicro`, `src/farmbench/engine/scoring.ts#accruedLiabilitiesCents` |
| EM-08 | Medium | `creditRatePct('emergency_micro')` returns 2.92 instead of 292, so what-if rate reads are 100x low | `src/farmbench/engine/credit.ts#creditRatePct` |
| EM-09 | Medium | After `loan_default`, the dispatcher blocks the disclosed `repay_term_loan` recovery path | `src/farmbench/runner/dispatcher.ts` (`invokeTool`), `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` |
| EM-10 | Low | Emergency terms are hidden from observation on a solvent, loan-free farm | `src/farmbench/engine/credit.ts#emergencyMicroCreditObservation` |
| EM-11 | Low | Loan default is recorded with the reputation message "forward contract defaulted" | `src/farmbench/engine/reputation.ts#recordDefaultReputation` |
| EM-12 | Low | Draw response duplicates the per-period rounding expression instead of using the helper | `src/farmbench/tools/registry/finance.ts` (`request_emergency_micro`) |

## Detailed findings

<a id="em-05"></a>
### EM-05 — High — Refinancing an emergency micro-loan converts it into a year-long low-rate loan

**Evidence (source-verified):** The `refinance_loan` handler accepts any id found in `state.finance.termLoans` (`src/farmbench/tools/registry/finance.ts`, first `find` in the `refinance_loan` entry, around lines 811–817) and has no `EMERG-MICRO-` check. The replacement id is `${loan.id}-refi-${sequence}`, which still starts with `EMERG-MICRO-`; the replacement loses `microInterestChargedThroughDay` and `principalCents`, gets `dueYearIndex = loan.dueYearIndex + 1`, and `annualInterestBps = loan.annualInterestBps + REFINANCE_RATE_STEP_UP_BPS` (100 bps).

**Consequence (source-derived arithmetic):** `accrueEmergencyMicroInterest` still selects the replacement (prefix match), but its fallback `chargedThrough` is `dueYearIndex * 365 + dueDay - 10`; with no `microInterestChargedThroughDay` the charge is deferred to the year-long deadline instead of firing every 10 days. Meanwhile `accrueTermLoanInterest` charges the 100 bps annual rate daily. A draw on day 1 followed by a day-1 refinance therefore costs about 1% annual interest plus a boundary charge, not the advertised 8% per 10 days (about 292% a year). It also keeps `openEmergencyMicroLoan` blocked for a year.

**Exact fix:**
- In `src/farmbench/tools/registry/finance.ts` (`refinance_loan`), refuse an emergency micro-loan before constructing the replacement:
  - if `loan.id.startsWith(EMERGENCY_MICRO_LOAN_PREFIX)` return `code: 'VALIDATION_ERROR'` with `{ loanId, reason: 'EMERGENCY_MICRO_NOT_REFINANCEABLE', enablingTool: 'repay_term_loan' }` (or register a dedicated code).
- Alternatively, if refinancing is intended, create a replacement with a non-micro prefix (`CREDIT-REFI-...`), carry the annual equivalent correctly, and exclude it from `accrueTermLoanInterest`; the first option is simpler and matches the short-term instrument's design.

**Regression scenarios:**
- **Positive:** refinance an ordinary equipment term loan — request still succeeds, replacement id has the `-refi-` shape and is due one year later.
- **Negative:** attempt `refinance_loan` on an open `EMERG-MICRO-` loan — returns the refusal, `state` is unchanged, and the 10-day loan balance/due date remain intact.

<a id="em-06"></a>
### EM-06 — Medium — The first 8% period charge is avoidable by repaying before the due-day Night

**Evidence (source-verified):** `accrueEmergencyMicroInterest` only charges when `absoluteDay >= chargedThrough + 10` (`src/farmbench/engine/finance.ts` lines 640–650). `requestEmergencyMicro` sets `microInterestChargedThroughDay` to the draw day and `dueDay = clock.day + 10` (same file, lines 811, 846). Therefore the first charge posts on the due-day Night. `repayTermLoan` charges no period fee and clears the balance for exactly `balanceCents` (line 901 onward). An agent that calls `repay_term_loan` on any day in the first ten days — including the due day before the Night — pays 100% of principal and no 8% charge. The 8% is collected only if the borrower lets the Night service the loan.

**Consequence:** The advertised period charge is not actually realized on the instrument's normal one-period life; a rational agent can use the emergency facility interest-free for up to ten days. This weakens the "flat 8% per 10 days" economics and the distress cost that justifies the cap.

**Exact fix (choose one; prefer 1):**
1. In `src/farmbench/engine/finance.ts#requestEmergencyMicro`, capitalize the first period charge at issuance: set `balanceCents: drawnCents + emergencyMicroLoanInterestCents(drawnCents, 1)`, `principalCents: drawnCents`, and keep `microInterestChargedThroughDay` at the draw day so the next charge is day + 10. (The cap still binds on `drawnCents`; the loan owes principal + 8% immediately, matching the published rate.)
2. Or in `src/farmbench/engine/finance.ts#repayTermLoan`, when closing an `EMERG-MICRO-` loan before its first period boundary, collect one period charge based on `microInterestChargedThroughDay`.

**Regression scenarios:**
- **Positive:** draw 100,000c on day 1 and repay on day 9 — repayment requires 108,000c; the ledger receives `term_loan` 108,000 / `cash` 108,000; the draw response's `interestChargedPerPeriodCents` matches the charge.
- **Negative:** an ordinary equipment loan (not `EMERG-MICRO-`) is unaffected; repaying at day 1 remains principal-only for that product.

<a id="em-07"></a>
### EM-07 — Medium — `annualInterestBps` is 0 on the micro row and accrued-liability reads understate the pending charge

**Evidence (source-verified):** `requestEmergencyMicro` calls `issueTermLoan` with `annualInterestBps: 0` (`src/farmbench/engine/finance.ts` line 844). `accruedLiabilitiesCents` sums `round(loan.balanceCents * loan.annualInterestBps / 10_000)` (`src/farmbench/engine/scoring.ts` lines 1737–1743), so an open micro-loan contributes 0 accrued liability. `get_credit_status` and `get_lender_status` also publish `termLoans[].annualInterestBps` directly (`src/farmbench/tools/registry/finance.ts` lines 1534 and 1823), so the disclosure says 0% even though the published annual equivalent is 29,200 bps.

**Consequence:** The row is intentionally 0 to stop `accrueTermLoanInterest` from adding a daily 292% accrual on top of the flat period charge. But as a side effect every reader that trusts `annualInterestBps` under-reports interest at the loan row and in accrued liabilities (terminal settlement subtracts `accruedLiabilitiesCents`). The draw handler already notes `annualInterestBpsPosted: 0`; this is the known remaining caveat.

**Exact fix:**
- Keep the micro loan out of the daily accrual explicitly: in `src/farmbench/engine/finance.ts#accrueTermLoanInterest`, skip loans whose id starts with `EMERGENCY_MICRO_LOAN_PREFIX` (query the predicate rather than relying on a zero rate).
- In `src/farmbench/engine/scoring.ts#accruedLiabilitiesCents`, for `EMERG-MICRO-` loans add `emergencyMicroLoanInterestCents(loan.balanceCents, 1)` while `absDay < chargedThrough + 10`, otherwise 0 (use `emergencyMicroLoanNextChargeDay`).
- In `requestEmergencyMicro`, set `annualInterestBps: EMERGENCY_MICRO_ANNUAL_EQUIVALENT_BPS` for disclosure, and update `get_credit_status`/`get_lender_status` to publish the micro-specific `periodRatePct`/`periodDays` alongside (or instead of) the annual field. Do not change the published 8% rate itself.

**Regression scenarios:**
- **Positive:** draw 100,000c on day 1 — NAV breakdown's `accruedLiabilitiesCents` includes the pending 8,000c period charge, and `get_credit_status.termLoans[0].annualInterestBps` is 29,200.
- **Negative:** a second Night inside the same 10-day period does not add a second accrual; the ledger remains balanced (term_loan ledger equals loan balances).

<a id="em-08"></a>
### EM-08 — Medium — `creditRatePct('emergency_micro')` is 100x too low

**Evidence (source-verified):** `creditRatePct` returns `EMERGENCY_MICRO_PERIOD_PCT * 36.5` (`src/farmbench/engine/credit.ts` lines 382–384), i.e. `2.92`, in a function whose other branches return percentages. The published annual equivalent is `EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT = Math.round(0.08 * 36.5 * 100) = 292` (lines 135–146). `creditRateBps` multiplies `creditRatePct` by 100 (`src/farmbench/engine/credit.ts` lines 910–916), so a what-if read returns `292 bps` instead of `29,200 bps`.

**Reachability:** `get_credit_status` (what-if with `product: 'emergency_micro'`) and `get_lender_status` what-if use `creditRateBps`. The direct micro draw does not use this helper (it uses the period rate), so the draw itself is unaffected; the disclosure is inconsistent.

**Exact fix:** In `src/farmbench/engine/credit.ts#creditRatePct`, return `EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT` for `emergency_micro` (or make `creditRateBps` special-case the micro product and return `EMERGENCY_MICRO_ANNUAL_EQUIVALENT_BPS` directly). Do not change the provisional 8% level.

**Regression scenarios:**
- **Positive:** `get_credit_status({ whatIf: true, product: 'emergency_micro' })` reports `rateBps: 29200`, matching `EMERGENCY_MICRO_ANNUAL_EQUIVALENT_BPS` and the draw response's `annualEquivalentBps`.
- **Negative:** what-if rates for operating line, equipment and government direct remain unchanged.

<a id="em-09"></a>
### EM-09 — Medium — The disclosed repayment tool is blocked after a missed deadline

**Evidence (source-verified):** When a due loan cannot be serviced, `serviceDueTermLoans` sets `state.finance.defaultedLoanId` (`src/farmbench/engine/finance.ts` lines 717–742), and `bankruptcyReason` returns `'loan_default'` (`src/farmbench/engine/scoring.ts` lines 1910–1913). `invokeTool` then rejects any call for which `isTerminatedCallBlocked(tool)` is true with `code: 'BANKRUPT'` (`src/farmbench/runner/dispatcher.ts` lines 1325–1335; `src/farmbench/runner/invoke-guards.ts` lines 17–24). `repay_term_loan` has no `readOnly` flag and its name does not start with `get_`, so it is blocked. At the engine level, `repayTermLoan` *does* clear `defaultedLoanId` when it closes the loan (`src/farmbench/engine/finance.ts` lines 927–997), but the public agent can no longer reach it. The `defaultReceipt.enablingTool` is `get_insolvency_status` (a read), and the pre-default remindernames `repay_term_loan`.

**Consequence:** The "observable and recoverable" gate is only satisfied before the default. After the missed deadline, the instrument goes straight to a terminal bankruptcy in which the farm cannot repay and continue. This is consistent with the generic loan-default terminal contract, but it breaks the microloan loop's recoverability promise and makes the reminder's enabling tool stale after the fact.

**Exact fix (choose one and record it):**
- **Prefer:** allow `repay_term_loan` (and only that tool) to run against a `loan_default` session when the defaulted loan is an `EMERG-MICRO-` loan and `cashCents >= balanceCents`; add it to the `isTerminatedCallBlocked` exemption in `src/farmbench/runner/invoke-guards.ts` or add a dispatcher check keyed by `terminalReason === 'loan_default'`. If the repayment is `OK` and clears the default, return a notice that the default is cured.
- Or add a short cure window (e.g., one day) in `serviceDueTermLoans` between the missed deadline and the bankruptcy flip, during which `repay_term_loan` remains callable.
- If the terminal default is intentional, update the reminder/default-receipt wording so it does not point at an unusable `repay_term_loan` after default.

**Regression scenarios:**
- **Positive:** miss a micro due date with cash equal to the balance; `get_insolvency_status` reports `loan_default`; calling `repay_term_loan` then returns `OK`, clears the default, and `bankruptcyReason` returns `null`.
- **Negative:** after `loan_default`, unrelated mutations (e.g., `plant_field`) remain rejected with `BANKRUPT`, keeping the terminal contract for non-cure tools.

<a id="em-10"></a>
### EM-10 — Low — Emergency terms are not visible to a solvent, loan-free farm

**Evidence (source-verified):** `emergencyMicroCreditObservation` returns `undefined` when `distressReason === null && loans.length === 0` (`src/farmbench/engine/credit.ts` lines 220–226). `buildObservation` therefore omits `finance.emergencyLoan` on a healthy farm. `get_credit_status` publishes only a single authoritative product (equipment/government), not the micro terms, and the terms otherwise appear only in the tool description.

**Consequence:** An agent planning the season must rely on the tool description or already be in distress to learn the cap, rate, period and deadline. The "observable" gate is satisfied after draw, not beforehand.

**Exact fix:** Add a small, read-only `emergencyMicroTerms` block to `get_credit_status` (capCents, periodRatePct, periodDays, annualEquivalentBps, distressGating: true) without altering the default observation shape (which is hash-sensitive). Keep `emergencyMicroCreditObservation` as-is.

**Regression scenarios:**
- **Positive:** a healthy farm calling `get_credit_status` sees the emergency terms without changing state.
- **Negative:** the default observation/hash for an unrelated run is unchanged (no new observation field on solvent, loan-free farms).

<a id="em-11"></a>
### EM-11 — Low — Loan default is logged as a forward-contract default

**Evidence (source-verified):** `serviceDueTermLoans` calls `recordLoanDefaultConsequences` → `recordDefaultReputation`, whose description string is `'forward contract defaulted'` (`src/farmbench/engine/reputation.ts` lines 262–274). The effect (25 or 30-point lender reputation hit) is correct, but the reason is wrong for a loan.

**Exact fix:** Add an optional `reason` parameter to `recordDefaultReputation` (default `'forward contract defaulted'`), and pass `'loan defaulted'` from `recordLoanDefaultConsequences` in `src/farmbench/engine/credit.ts` (or add a thin `recordLoanDefaultReputation` wrapper).

**Regression scenarios:**
- **Positive:** a missed micro deadline produces a reputation record with the loan-default reason.
- **Negative:** existing forward-contract default callers still record their original reason.

<a id="em-12"></a>
### EM-12 — Low — Draw response duplicates the period-charge rounding

**Evidence (source-verified):** the `request_emergency_micro` handler computes `interestChargedPerPeriodCents: Math.round(drawn.drawnCents * EMERGENCY_MICRO_PERIOD_PCT)` (`src/farmbench/tools/registry/finance.ts` lines 675–678), while the engine accrual uses `emergencyMicroLoanInterestCents(balanceCents, 1)` (`src/farmbench/engine/finance.ts` line 648). These agree today, but the response is not produced by the single authority.

**Exact fix:** In `src/farmbench/tools/registry/finance.ts`, import and call `emergencyMicroLoanInterestCents(drawn.drawnCents, 1)` for `interestChargedPerPeriodCents`.

**Regression scenarios:**
- **Positive:** the draw response's per-period cents equals the amount posted by the first Night accrual for the same principal.
- **Negative:** rounding behavior for odd principals remains identical to the engine helper.

## Resolved historical findings

These earlier audit IDs were re-checked against the current tree and are **resolved** (historical IDs; status source-verified on 2026-12-29).

- **EM-01 (resolved):** the draw handler now calls `emergencyMicroDistressReason` and returns `NOT_ELIGIBLE` with `enablingTool: 'get_insolvency_status'` for a solvent farm (`src/farmbench/tools/registry/finance.ts` lines 644–657).
- **EM-02 (resolved):** the draw response publishes `periodRatePct`, `periodDays`, `annualEquivalentPct`/`annualEquivalentBps`, and `interestChargedPerPeriodCents` (`src/farmbench/tools/registry/finance.ts` lines 663–679).
- **EM-04 (resolved):** the draw id includes a persisted sequence and refuses ids of repaid loans (`src/farmbench/engine/finance.ts` lines 816–837).

## Verified as correct (no finding)

- Cap `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000c` is single-sourced and clamped in both the handler and engine.
- `emergency_micro` is excluded from `REQUESTABLE_CREDIT_PRODUCTS`, so `request_credit` cannot mint a parallel microloan.
- The 10-day flat period is enforced once per period by `microInterestChargedThroughDay`, not per tick and not from a caller rate.
- `accrueEmergencyMicroInterest` uses only the engine rate, and the Night pass is the only caller; a defaulted loan is skipped.
- The due date rolls across the crop-year boundary and emits a cross-year notice; the finance Night compares year and day.
- Observation exposes balance, due day, next-charge day/amount, defaults, and the enabling read tool; alerts/notices and the payable wall include the loan.
- Repayment posts once, clears the loan and stamps `term_loan_repaid:<id>`; a second repayment returns `ALREADY_CLOSED`.
- Ledger `term_loan` equals the sum of term loan balances; NAV includes the micro debt in the debt bucket.
- The stale-sequence unit test covers prevented id reuse.


## Implementation status (2026-01-01)

Every finding from this audit pass is now implemented and verified by a targeted test that exercises the previously broken path. The published terms are unchanged: the flat 8% per ten-day period, the 500,000c cap, the distress gate and the ten-day due date. No guard, schema or threshold was weakened.

| ID | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| EM-05 | High | Implemented and verified | `src/farmbench/tools/registry/finance.ts` — `refinance_loan` handler refuses an `EMERG-MICRO-` id before building the replacement (`VALIDATION_ERROR` / `reason: 'EMERGENCY_MICRO_NOT_REFINANCEABLE'`, `enablingTool: 'repay_term_loan'`, state unchanged) | `tests/unit/engine/emergency-micro-loan.test.ts` → "EM-05 refinance_loan refuses an emergency micro loan" (refusal plus positive ordinary-equipment refinance) |
| EM-06 | Medium | Implemented and verified | `src/farmbench/engine/finance.ts` — new `emergencyMicroPeriodChargeCents`, exported `termLoanPayoffCents` and `settleEmergencyMicroPeriodCharge`; `repayTermLoan` capitalizes the pending flat charge before principal; `src/farmbench/tools/registry/finance.ts` — `repay_term_loan` payoff/shortfall uses `termLoanPayoffCents` | `tests/unit/engine/emergency-micro-loan.test.ts` → "EM-06 repaying inside the ten-day window settles the flat period charge" (100,000c draw repaid on day 9 pays 108,000c) plus updated full/partial/insufficient tests; Night accrual test in `finance-night-wiring.test.ts` still passes |
| EM-07 | Medium | Implemented and verified | `src/farmbench/engine/finance.ts` — `requestEmergencyMicro` stores `annualInterestBps: EMERGENCY_MICRO_ANNUAL_EQUIVALENT_BPS`; `accrueTermLoanInterest` skips `EMERG-MICRO-` ids; `issueTermLoan` no longer standing-scales the micro disclosure rate; `src/farmbench/engine/scoring.ts#accruedLiabilitiesCents` adds the pending flat charge until the next charge boundary; `src/farmbench/tools/registry/finance.ts` — `get_credit_status`/`get_lender_status` publish `periodRatePct`/`periodDays` on micro rows | `tests/unit/engine/emergency-micro-loan.test.ts` → "EM-07 the row discloses the annual equivalent and a pending period charge"; updated `tests/unit/engine/finance-night-wiring.test.ts` and `tests/unit/engine/enh-slice-03b.test.ts` expectations (29,200 bps row, accrual skipped) |
| EM-08 | Medium | Implemented and verified | `src/farmbench/engine/credit.ts#creditRatePct` returns `EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT` for `emergency_micro` | `tests/unit/engine/emergency-micro-loan.test.ts` → "EM-08 creditRatePct reports the 292% annual equivalent, not 2.92%" (`creditRatePct` 292, `creditRateBps` 29,200, what-if `hypothetical.rateBps` 29,200) |
| EM-09 | Medium | Implemented and verified | `src/farmbench/runner/invoke-guards.ts#isTerminatedLoanDefaultCure`; `src/farmbench/runner/dispatcher.ts` terminal gate uses it so `repay_term_loan` can cure a `loan_default` on a defaulted emergency micro-loan when cash covers the payoff; other mutations stay blocked | `tests/unit/engine/emergency-micro-loan.test.ts` → "EM-09 a defaulted micro loan is curable through repay_term_loan" (default → `plant_field` still blocked → `repay_term_loan` OK, `clearedDefault: true`, `defaultedLoanId` cleared) |
| EM-10 | Low | Implemented and verified | `src/farmbench/tools/registry/finance.ts` — `get_credit_status` publishes an `emergencyMicroTerms` block (cap, period rate/days, annual equivalent, distress gating, enabling tool); the default observation shape is untouched | `tests/unit/engine/emergency-micro-loan.test.ts` → "EM-10 a solvent, loan-free farm reads the emergency terms" |
| EM-11 | Low | Implemented and verified | `src/farmbench/engine/credit.ts#recordLoanDefaultConsequences` passes `'loan defaulted'` to `recordDefaultReputation`, whose existing optional `reason` parameter (working tree) preserves the forward-contract default text for other callers | `tests/unit/engine/emergency-micro-loan.test.ts` → "EM-11 a loan default records a loan-default reputation reason" |
| EM-12 | Low | Implemented and verified | `src/farmbench/tools/registry/finance.ts` — `request_emergency_micro` computes `interestChargedPerPeriodCents` from `emergencyMicroLoanInterestCents(drawn.drawnCents, 1)`; `annualInterestBpsPosted` reports the stored 29,200 bps | `tests/unit/engine/emergency-micro-loan.test.ts` → "EM-12 the draw response publishes the engine per-period charge" (123,457c draw → 9,877c) |

### Intentional behaviour changes

- **Repaying an open emergency micro-loan inside its first ten-day period now costs one flat 8% charge.** The charge is capitalized into the balance before principal is paid (`termLoanPayoffCents`), and the loan's `microInterestChargedThroughDay` is set to the due day so a second payment in the same period does not re-charge. A loan held to its due day is unchanged: the Night accrual posts the same single charge.
- **The persisted micro loan row now carries `annualInterestBps: 29_200`** (the disclosed annual equivalent) instead of `0`. The daily annual-rate accrual explicitly skips micro ids, so this is disclosure only. `get_credit_status`/`get_lender_status` term-loan rows also publish `periodRatePct` and `periodDays` for micro loans.
- **`refinance_loan` refuses an emergency micro-loan** instead of converting it into a one-year annual-rate loan.
- **A defaulted emergency micro-loan is curable** through `repay_term_loan` while `bankruptcyReason` is `loan_default` and cash covers the payoff. All other mutations remain blocked with `BANKRUPT`.
- **`creditRatePct('emergency_micro')` / `creditRateBps` now report 292% / 29,200 bps** rather than 2.92% / 292 bps.

### Reference artifacts

No golden or reference artifact was regenerated. `docs/reference/tools/finance.json` is a tool-schema reference and is unchanged because no input schema changed. Any reference-year output that draws an emergency micro-loan would see `termLoans[].annualInterestBps` move from `0` to `29200`; such an artifact was not regenerated here, so a future `reference:year` run may need to refresh it, but the state semantics (cash, debt, ledger) are unchanged at draw.

### Verification commands run

- `bun test tests/unit/engine/emergency-micro-loan.test.ts` → 16 pass, 0 fail.
- `bun test tests/unit/engine/finance-night-wiring.test.ts` → 12 pass, 1 fail (pre-existing, unrelated covenant-waiver professional-fee count; the emergency micro tests pass).
- `bun test tests/unit/engine/enh-slice-03b.test.ts` → 8 pass, 0 fail.
- `bun test tests/unit/tools/enh-finance-integrity.test.ts tests/unit/admin-fixes-finance.test.ts` → 12 pass, 0 fail.
- `bun test tests/unit/engine/credit-insurance-specialty-contracts.test.ts` → 16 pass, 0 fail.
- `bun test tests/unit/tools/bankruptcy-terminal-freeze.test.ts` → 3 pass, 0 fail.
- `bunx biome check <touched files>` → 0 errors (pre-existing warnings only).
- Scoped `tsc --noEmit` over the touched source/test files → exit 0.
- `lat check` → 328 pre-existing leading-paragraph-length errors across unrelated sections; no new error was introduced by the edited lat.md sections.
