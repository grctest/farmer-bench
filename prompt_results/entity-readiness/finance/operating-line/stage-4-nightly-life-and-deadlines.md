# Stage 4 — Nightly life and deadlines

Persona: seed `1` · ruleset `realism_v1` · standard opening · 365-day horizon. Runtime **not re-probed**.

## The nightly chain

The finance composer runs only in the `night` phase (`createFinanceSystem`, `finance-system.ts` `:138-142`) and always calls `interestAccrualNight` then `settlementSweepsNight` then `covenantsNight` (`:182-192`). Order is hash order: covenant/insolvency finalization deliberately observes the complete Night.

| Element | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Interest pass | Accrues line interest, term-loan interest, micro period charge; services due term loans; settles credit disbursements; sweeps negative cash into the line | `finance/lending-night.ts#interestAccrualNight` (`:63-103`) | source-verified |
| Negative-cash sweep | `available = max(0, line − debt)`; if `cash < 0 && available > 0`, `borrowOperatingLine(min(−cash, available))` | `lending-night.ts` (`:91-101`) | source-verified |
| Rollover day | `OPERATING_LINE_DUE_DAY = 275`; at day 275 the package + open breaches decide rollover | `lender.ts` (`:51`), `#rolloverOperatingLine` (`:1264-1299`) | source-verified |
| Rollover consequence | If refused: `operatingLineCents = min(line, debt)`, marker `line_frozen:<year>`, notice `OPERATING_LINE_FROZEN` (enabling tool `get_lender_status` via `NOTICE_TOOL_BY_CODE`) | `lender.ts` (`:1277-1298`), `observe-alerts.ts` (`:4456`) | source-verified |
| Covenant check day | `COVENANT_CHECK_DAY = 306`; breach markers are also recorded at day 275 so rollover can read them | `lender.ts#checkLenderCovenants` (`:1076-1256`), `finance-night.md` | source-verified |
| Cure window | `CURE_WINDOW_DAYS = 7`; cure-by marker `lender_cure_by:<year>:313`; default only after the day passes uncured | `lender.ts#covenantRemedy` (`:546-564`), `#checkLenderCovenants` (`:1215-1251`) | source-verified |
| Waiver pricing | 25,000¢ per breach, +1 point step-up, one waiver per year | `lender.ts#WAIVER_REQUEST_FEE_CENTS` (`:64`), `#BREACH_RATE_STEP_UP_PTS` (`:67`) | source-verified |
| Default consequence | `recordLoanDefaultConsequences` → rating one band down and lender reputation −25/−30; `covenant_default:<year>` marker. Deliberately does **not** set `defaultedLoanId` | `lender.ts` (`:1226-1250`), `credit.ts#recordLoanDefaultConsequences` (`:667-677`) | source-verified |
| Overdraft distress | Once per crop year after ≥3 consecutive negative-cash days with debt at line: 10,000¢ fee + rating event | `credit.ts#applyOverdraftDistress` (`:706-776`), `lender.ts#OVERDRAFT_DISTRESS_DAYS` (`:571` in `credit.ts`) | source-verified |
| Failure promotion | `mandatoryPaymentFailure` promoted when cash < −200,000 and debt ≥ line; `negativeCashDays`/`insolventDays` counters updated | `lending-night.ts#covenantsNight` (`:169-192`) | source-verified |
| Bankruptcy gate | `bankruptcyReason` = first of `loan_default`, `payment_failure_cascade`, `insolvent` (3 days), `persistent_negative_cash` (5 days below −200,000 at line) | `scoring.ts#bankruptcyReason` (`:1786-1806`) | source-verified |

## The rollover / freeze chain (source-verified)

1. `borrow_operating_line` without a granted consent writes `new_debt_without_consent:<year>` (`registry/finance.ts` `:464-467`) unless `lender_consent:new_debt` is already recorded.
2. `covenantInputsFromState` reads the marker for the current year (`lender.ts` `:1054-1058`).
3. At day 275, `checkLenderCovenants` writes `covenant_breach_open:<year>:no_new_debt` (`lender.ts` `:1081-1097`).
4. `rolloverOperatingLine` sees `openBreaches > 0` and freezes the line (`lender.ts` `:1271-1298`).
5. **Nothing raises `operatingLineCents` again**: the only post-scenario writer is the freeze itself (`:1286`). A later waiver clears the input marker and resets the step-up (`:1109-1127`) but cannot restore the limit.

## Evidence matrix

| Claim | Evidence | Basis |
|---|---|---|
| Interest runs every Night | `interestAccrualNight` called unconditionally in the night composer | source-verified |
| Missed rollover deadline is non-destructive to cash/assets | Freeze only changes `operatingLineCents` and markers; no posting | source-verified |
| Missed rollover deadline is recoverable | **No** — permanent capacity loss; no unfreeze path | source-verified |
| Covenant default is terminal | **No** — no `defaultedLoanId`, no bankruptcy reason by itself; the farm keeps operating | source-verified |
| Day-275 and day-306 checks are observable | Notices with enabling tools (`COVENANT_WAIVER`, `COVENANT_DEFAULT`, `OPERATING_LINE_FROZEN`) | source-verified |
| A second season runs the same chain | Yes — markers are year-scoped; the frozen limit persists | source-verified |

## Findings

- **OLC-02** (High) — silent covenant input from an ordinary draw → permanent freeze with no restore.
- **OLC-05** (Medium) — Night-initiated draws bypass the marker (and the package limit).
- **OLC-14** (Low) — lender standing only ratchets down.

## Stage verdict

**Partially functional.** The nightly interest/covenant machinery is real and ordered; the deadline consequence is one-way and the default is a marker with no enforcement on the facility.
