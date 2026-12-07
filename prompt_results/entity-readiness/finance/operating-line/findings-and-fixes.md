# Operating line — findings and fixes

Severity legend: Critical = core-loop blocker / state corruption / harness crash / money mint. High = advertised capability dead, materially misleading, exploitable, major compliance gap. Medium = partial mechanic, hidden state, material friction. Low = schema/doc/helper drift.

**Counts: Critical 0 · High 0 · Medium 2 · Low 3.**

---

## OL-F1 (Medium) — `get_credit_status` omits the operating-line position and standing factor

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/finance.ts:1078-1256` (`get_credit_status` `invoke`).
- **Why it matters:** the prompt requires the instrument's terms to be exposed by `get_credit_status` with state-derived values. The tool publishes `primePct`, `rateBps`, `borrowingBaseCents` and `nextDue`, but not `operatingLineCents`, `debtCents`, or the lender standing score/band that actually scales the rate. An agent must guess to call `get_lender_status`. The values are state-derived (not caller-controlled), so this is observation friction, not a mint.
- **Exact fix:** in the returned `data`, add `operatingLineCents: state.finance.operatingLineCents`, `outstandingDebtCents: state.finance.debtCents`, `availableLineCents: Math.max(0, operatingLineCents - debtCents)`, `lenderStandingScore: getReputationScore(state, LENDER_REPUTATION_KEY)` and `lenderStandingFactor: lenderStandingTermFactor(state)`. Keep caller-supplied rate/tenor args in `ignoredArgs`.
- **Regression scenarios:**
  - Positive: opening a farm with `operatingLineCents = 500000`, `debtCents = 120000` and calling `get_credit_status` returns 380000 available and a rate consistent with `creditRateBps('operating_line', rating, 8)`.
  - Negative: passing `baseRateBps`/`primePct` still lands in `ignoredArgs` and does not change `primePct` or `rateBps`.

## OL-F2 (Medium) — Operating-line accrued interest is double-booked across `debtCents` and the `accrued_interest` ledger account

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/finance.ts:367-410` (`accrueInterest`), `:319-364` (`repayOperatingLine`), `src/farmbench/engine/scoring.ts:618-622`.
- **Why it matters:** `accrueInterest` both increments `finance.debtCents` and posts a credit to the `accrued_interest` liability. NAV reads only `finance.debtCents + term loan balances`, never the ledger's `accrued_interest`. `repayOperatingLine` reduces `debtCents` by the cash payment but leaves `accrued_interest` untouched, so the journal liability and the NAV debt can diverge, and the line's principal/interest split is not reconcilable from state. This is a bookkeeping/NAV-consistency defect rather than an immediate mint.
- **Exact fix:** treat `accrued_interest` as the single liability for interest and stop adding it to `debtCents`; or, on repayment, debit `accrued_interest` first (interest) then `operating_loan` (principal), and keep `debtCents` equal to the ledger's `operating_loan + accrued_interest` balance. Add an invariant that `finance.debtCents === accountBalanceCents(ledger,'operating_loan') + accountBalanceCents(ledger,'accrued_interest')`.
- **Regression scenarios:**
  - Positive: after one Night accrual and one repayment of the full outstanding, both `operating_loan` and `accrued_interest` are zero and `debtCents === 0`.
  - Negative: a partial repayment never leaves `debtCents` below the sum of the two ledger liabilities.

## OL-F3 (Low) — Line-rate standing factor duplicates `lenderStandingTermFactor`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/finance/lending-night.ts:85-98` vs `src/farmbench/engine/credit.ts:777-780`.
- **Why it matters:** the Night pass re-implements `(2 - reputationTermsMultiplier(score))` inline instead of calling the published helper. A future change to the helper would silently not reach the operating-line rate.
- **Exact fix:** replace the inline computation with `lenderStandingTermFactor(state)`.
- **Regression scenarios:**
  - Positive: for any standing score, the Night line rate equals `Math.round((8 + spreadTotal * lenderStandingTermFactor(state)) * 100)`.
  - Negative: changing the helper's neutral case must change the line rate in the same tick.

## OL-F4 (Low) — No explicit line-opening action and no persisted line ceiling until a package is filed

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/finance.ts:329-433`; `src/farmbench/engine/lender.ts:416-424`.
- **Why it matters:** the prompt's "opening tool" does not exist; `operatingLineCents` comes from opening state and `lenderLineLimitCents` returns `null` until a package-derived funds key exists. The draw path then enforces only the opening tier cap. This is acceptable design but the lifecycle is not discoverable from a single tool.
- **Exact fix:** either document in `get_credit_status` that the line is opened at session creation and rolled on day 275, or add a read-only `operatingLine` block with `tierCapCents`, `persistedLineLimitCents`, `rolloverDay: 275`.
- **Regression scenarios:**
  - Positive: a fresh farm's status shows the tier cap and the day-275 rollover date.
  - Negative: a malformed persisted limit still imposes no cap (`lender.ts:420-423`) and is reported as `null`, not as zero.

## OL-F5 (Low) — Emergency micro-loan due date wraps the year without a horizon check

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/finance.ts:676-723` (`requestEmergencyMicro`).
- **Why it matters:** `dueDay = clock.day + 10` wraps to `yearIndex + 1` without consulting the run horizon; on a late draw the loan can mature past day 365 and never be serviced inside the horizon. It is capped and idempotent by sequence, so severity is low.
- **Exact fix:** reject (or clearly disclose) a draw whose `dueYearIndex*365 + dueDay` exceeds the run horizon, mirroring the horizon guard used for credit disbursement.
- **Regression scenarios:**
  - Positive: a draw on day 360 returns a due date in the next year and a notice disclosing it.
  - Negative: a draw request above 500000 is capped to 500000 and `cappedCents` is reported.
