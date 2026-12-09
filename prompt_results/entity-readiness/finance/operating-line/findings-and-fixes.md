# Operating line — findings and fixes

Severity legend: Critical = core-loop blocker / state corruption / harness crash / money mint. High = advertised capability dead, materially misleading, exploitable, major compliance gap. Medium = partial mechanic, hidden state, material friction. Low = schema/doc/helper drift.

**Counts: Critical 0 · High 0 · Medium 2 · Low 3.**
**Counts after enhancement: Critical 0 · High 0 · Medium 3 · Low 4.**

---

## OL-F1 (Medium) — `get_credit_status` omits the operating-line position and standing factor

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/finance.ts:1078-1256` (`get_credit_status` `invoke`).
- **Why it matters:** the prompt requires the instrument's terms to be exposed by `get_credit_status` with state-derived values. The tool publishes `primePct`, `rateBps`, `borrowingBaseCents` and `nextDue`, but not `operatingLineCents`, `debtCents`, or the lender standing score/band that actually scales the rate. An agent must guess to call `get_lender_status`. The values are state-derived (not caller-controlled), so this is observation friction, not a mint.
- **Re-verified (source-verified):** `get_credit_status` data at `finance.ts:1199-1253` still lacks the line position and standing; `get_lender_status` publishes `persistedLineLimitCents`, `standingBand` and per-loan detail at `finance.ts:1395-1494`.
- **Exact fix:** in the returned `data`, add `operatingLineCents: state.finance.operatingLineCents`, `outstandingDebtCents: state.finance.debtCents`, `availableLineCents: Math.max(0, operatingLineCents - debtCents)`, `lenderStandingScore: getReputationScore(state, LENDER_REPUTATION_KEY)` and `lenderStandingFactor: lenderStandingTermFactor(state)`. Keep caller-supplied rate/tenor args in `ignoredArgs`.
- **Regression scenarios:**
  - Positive: opening a farm with `operatingLineCents = 500000`, `debtCents = 120000` and calling `get_credit_status` returns 380000 available and a rate consistent with `creditRateBps('operating_line', rating, 8)`.
  - Negative: passing `baseRateBps`/`primePct` still lands in `ignoredArgs` and does not change `primePct` or `rateBps`.

## OL-F2 (Medium) — Operating-line accrued interest is double-booked across `debtCents` and the `accrued_interest` ledger account

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/finance.ts:367-410` (`accrueInterest`), `:319-364` (`repayOperatingLine`), `src/farmbench/engine/scoring.ts:618-622`.
- **Why it matters:** `accrueInterest` both increments `finance.debtCents` and posts a credit to the `accrued_interest` liability. NAV reads only `finance.debtCents + term loan balances`, never the ledger's `accrued_interest`. `repayOperatingLine` reduces `debtCents` by the cash payment but leaves `accrued_interest` untouched, so the journal liability and the NAV debt can diverge, and the line's principal/interest split is not reconcilable from state. This is a bookkeeping/NAV-consistency defect rather than an immediate mint.
- **Correction (enhancement pass, source-verified):** the totals do not diverge - after any repayment `debtCents === accountBalanceCents(ledger,'operating_loan') + accountBalanceCents(ledger,'accrued_interest')` still holds arithmetically (`finance.ts:319-364,367-410`). The real defect is the split: repayment is posted entirely against `operating_loan`, so that liability can go negative while `accrued_interest` stays positive, and `pay_off_lien` reads `operating_loan` (`finance-credit.ts:990`) as the payoff. The proposed invariant is therefore already true and would not catch the bug; assert non-negative per-account balances or a repayment allocation instead.
- **Exact fix:** treat `accrued_interest` as the single liability for interest and stop adding it to `debtCents`; or, on repayment, debit `accrued_interest` first (interest) then `operating_loan` (principal), and keep `debtCents` equal to the ledger's `operating_loan + accrued_interest` balance. Add an invariant that `finance.debtCents === accountBalanceCents(ledger,'operating_loan') + accountBalanceCents(ledger,'accrued_interest')`.
- **Regression scenarios:**
  - Positive: after one Night accrual and one repayment of the full outstanding, both `operating_loan` and `accrued_interest` are zero and `debtCents === 0`.
  - Negative: a partial repayment never leaves `debtCents` below the sum of the two ledger liabilities.

## OL-F3 (Low) — Line-rate standing factor duplicates `lenderStandingTermFactor`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/finance/lending-night.ts:85-98` vs `src/farmbench/engine/credit.ts:777-780`.
- **Why it matters:** the Night pass re-implements `(2 - reputationTermsMultiplier(score))` inline instead of calling the published helper. A future change to the helper would silently not reach the operating-line rate.
- **Re-verified (source-verified):** `lending-night.ts:85-98` still computes `standingFactor` inline (with a `DEFAULT_REPUTATION_SCORE` special case); `credit.ts:777-780` is the helper. At score 50 both yield 1.0 (`reputation.ts:115-117`), so today only the duplication is real.
- **Exact fix:** replace the inline computation with `lenderStandingTermFactor(state)`.
- **Regression scenarios:**
  - Positive: for any standing score, the Night line rate equals `Math.round((8 + spreadTotal * lenderStandingTermFactor(state)) * 100)`.
  - Negative: changing the helper's neutral case must change the line rate in the same tick.

## OL-F4 (Low) — No explicit line-opening action and no persisted line ceiling until a package is filed

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/finance.ts:329-433`; `src/farmbench/engine/lender.ts:416-424`.
- **Why it matters:** the prompt's "opening tool" does not exist; `operatingLineCents` comes from opening state and `lenderLineLimitCents` returns `null` until a package-derived funds key exists. The draw path then enforces only the opening tier cap. This is acceptable design but the lifecycle is not discoverable from a single tool.
- **Re-verified (source-verified):** `borrow_operating_line` (`finance.ts:329-433`) and `lenderLineLimitCents` (`lender.ts:416-424`) are unchanged in this respect.
- **Exact fix:** either document in `get_credit_status` that the line is opened at session creation and rolled on day 275, or add a read-only `operatingLine` block with `tierCapCents`, `persistedLineLimitCents`, `rolloverDay: 275`.
- **Regression scenarios:**
  - Positive: a fresh farm's status shows the tier cap and the day-275 rollover date.
  - Negative: a malformed persisted limit still imposes no cap (`lender.ts:420-423`) and is reported as `null`, not as zero.

## OL-F5 (Low) — Emergency micro-loan due date wraps the year without a horizon check

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/finance.ts:676-723` (`requestEmergencyMicro`).
- **Why it matters:** `dueDay = clock.day + 10` wraps to `yearIndex + 1` without consulting the run horizon; on a late draw the loan can mature past day 365 and never be serviced inside the horizon. It is capped and idempotent by sequence, so severity is low.
- **Re-verified (source-verified):** `finance.ts:691-722` still wraps `dueDay > 365` to the next year with no horizon check; the disbursement path does have one (`finance-credit.ts:358-386`), so the two credit instruments are inconsistent.
- **Exact fix:** reject (or clearly disclose) a draw whose `dueYearIndex*365 + dueDay` exceeds the run horizon, mirroring the horizon guard used for credit disbursement.
- **Regression scenarios:**
  - Positive: a draw on day 360 returns a due date in the next year and a notice disclosing it.
  - Negative: a draw request above 500000 is capped to 500000 and `cappedCents` is reported.

---

## New findings (enhancement pass)

## NEW-01 (Medium, source-verified) — `new_debt_without_consent` and `lender_consent:new_debt` markers are permanent, so the `no_new_debt` covenant re-breaches every year

- **File/symbol:** `src/farmbench/tools/registry/finance.ts:387-415` (`borrow_operating_line` consent branch), `src/farmbench/engine/credit.ts:937` (`COVENANT_NEW_DEBT_MARKER`), `src/farmbench/engine/lender.ts:953` (covenant input), `:981-987` (only `covenant_breach_open:` markers are year-filtered).
- **Why it matters:** any draw made without `consent:true` under satisfied conditions appends the un-year-stamped `new_debt_without_consent` marker. Nothing removes it: a later consented draw only adds `lender_consent:new_debt`, and the year boundary does not clear either key. From day 306 of every later year the `no_new_debt` covenant breaches again, charging another waiver fee and another rate step-up. Conversely, once `lender_consent:new_debt` exists, `consented` is true for every later draw even when the caller never asks for consent, so consent is also permanent. This is hidden cross-year state, not a one-season consequence.
- **Exact fix:** year-stamp both markers (`new_debt_without_consent:<year>`, `lender_consent:new_debt:<year>`), read only the current year in `covenantInputsFromState`, and drop the unconsented marker when the same-year consent is granted. Keep the breach/waiver keys as they are.
- **Regression scenarios:**
  - Positive: an unconsented draw in year 0 breaches `no_new_debt` at day 306 of year 0 only; a consented draw in year 1 does not breach.
  - Negative: two unconsented draws in the same year add one marker, one waiver fee and one step-up, and a consented draw does not clear another year's breach.

---

## NEW-02 (Low, source-verified) — `repay_operating_line` echoes the requested amount, not the clamped payment

- **File/symbol:** `src/farmbench/tools/registry/finance.ts:437-466` (handler), `src/farmbench/engine/finance.ts:319-364` (`repayOperatingLine` clamps to `min(amount, debt, cash)` and returns only state).
- **Why it matters:** with cash 100 and a request of 1,000, the engine repays 100 but the response reports `amountCents: 1000`. Since `get_credit_status` does not publish outstanding debt (OL-F1), the agent can believe a loan was repaid when it remains outstanding.
- **Exact fix:** return `{ state, paidCents }` from `repayOperatingLine` (or apply the same clamp in the handler) and publish `requestedCents`, `paidCents` and `outstandingDebtCents`.
- **Regression scenarios:**
  - Positive: request 1,000 with cash 100 → `paidCents:100` and outstanding debt reduced by exactly 100.
  - Negative: a fully funded repayment → `paidCents === requestedCents` and outstanding debt is zero.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| OL-F1 | Confirmed — `get_credit_status` still omits line position/standing (`finance.ts:1199-1253`) |
| OL-F2 | Corrected — defect is the principal/interest split, not a liability-total divergence; original invariant already holds |
| OL-F3 | Confirmed — inline standing factor duplicates `lenderStandingTermFactor` (`lending-night.ts:85-98`) |
| OL-F4 | Confirmed — no line-opening tool; persisted limit is null until a package is filed |
| OL-F5 | Confirmed — emergency micro due date wraps without a horizon check (`finance.ts:691-722`) |
| NEW-01 | Added — permanent no-new-debt/consent markers (Medium) |
| NEW-02 | Added — repayment response echoes the request, not the payment (Low) |
| — | Invalidated: none. Superseded: none. Needs-runtime: none. The inverted emergency-micro distress gate is EM-01 in `finance/emergency-microloan` and is deliberately not duplicated here. |

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-EM-01` - Distress gate un-inverted for emergency micro-credit. Source: `tools/registry/finance.ts; engine/credit.ts`. Test: `tests/unit/tools/enh-finance-integrity.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
