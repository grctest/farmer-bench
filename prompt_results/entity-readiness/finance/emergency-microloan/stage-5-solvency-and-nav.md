# Stage 5 — Solvency and NAV

## Scope

Cash, debt and interest reconcile with the ledger and NAV, and a second season cannot reuse a closed loan id.

## End-to-end trace

| Element | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Public tool | `request_emergency_micro` (draw), `repay_term_loan` (repay), `get_insolvency_status` (solvency read) | `src/farmbench/tools/registry/finance.ts` lines 590, 697, 1862 | source-verified |
| Engine mutation | Draw: `issueTermLoan` posts cash debit / `term_loan` credit. Accrual: `accrueEmergencyMicroInterest` posts `interest` debit / `term_loan` credit. Repay: `repayTermLoan` posts `term_loan` debit / `cash` credit | `src/farmbench/engine/finance.ts` lines 515–542, 654–675, 954–975 | source-verified |
| Night caller | `interestAccrualNight` calls accrual before servicing, then `settlementSweepsNight` and `covenantsNight` close the Night | `src/farmbench/engine/finance/lending-night.ts` lines 108–114; `src/farmbench/engine/finance-system.ts` lines 180–184 | source-verified |
| Ledger invariant | `accountBalanceCents(ledger, 'term_loan')` must equal the sum of `termLoans[].balanceCents`; the `term_loan` account is credited on issuance/accrual and debited on repayment | `src/farmbench/engine/state/invariants.ts` lines 1339–1344; `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| NAV debt bucket | `computeDetailedNav` sets `debt = state.finance.debtCents + termLoanDebt`, where `termLoanDebt` sums all non-mortgage term loan balances (micro included). `navLiabilityTotalCents` subtracts `debt + obligations` | `src/farmbench/engine/scoring.ts` lines 934–939, 1522–1524 | source-verified |
| Solvency / bankruptcy | `bankruptcyReason` returns `loan_default` first when `defaultedLoanId` is set; `forcedLiquidationNav` applies the haircuts. `get_insolvency_status` is read-only and neutral while solvent | `src/farmbench/engine/scoring.ts` lines 1910–1929; `src/farmbench/tools/registry/finance.ts` lines 1862–1915 | source-verified |
| Observation | `finance.emergencyLoan` carries cap, rate, period, distress state and each open loan's principal/balance/charge/due; `Observation.cashFlow` and `get_upcoming_obligations` include the loan | `src/farmbench/engine/observe.ts` lines 4052–4053, 5952, 6063; `src/farmbench/engine/finance/obligations-night.ts` lines 170–181 | source-verified |
| Second-season id safety | The id contains `yearIndex` and a persisted sequence; the reuse loop checks current loans and `term_loan_repaid:<id>` keys | `src/farmbench/engine/finance.ts` lines 816–837 | source-verified |

### Reconciliation walk-through

- **Draw (100,000c):** `cash` +100,000 (debit), `term_loan` +100,000 (credit). `finance.cashCents` rises by 100,000; `termLoanDebt` rises by 100,000; `navLiabilityTotalCents` rises by 100,000. Net NAV is unchanged at the instant of draw (cash + debt cancel).
- **Period charge (8,000c):** `interest` expense +8,000 (debit), `term_loan` +8,000 (credit). `balanceCents` becomes 108,000; NAV falls by 8,000.
- **Repayment (108,000c):** `term_loan` -108,000 (debit), `cash` -108,000 (credit). `balanceCents` is removed from `termLoans`; both `cash` and `debt` fall 108,000; net NAV is unchanged by the settlement itself.
- **Default:** no posting; the unpaid balance stays in `termLoanDebt` and `defaultedLoanId` drives `loan_default`; `get_insolvency_status` reports the forced basis.

### Source-verified caveats

- **EM-07 (Medium):** `annualInterestBps` is stored as `0` for the micro row, so `accruedLiabilitiesCents` (`src/farmbench/engine/scoring.ts` lines 1737–1743, `balance * annualInterestBps / 10_000`) returns zero for an open micro loan even though a period charge is pending. The loan balance still reconciles, but the accrued-liability view understates the next charge. Fix and regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md#em-07).
- **EM-05 (High):** a refinanced micro loan keeps the prefix and is still included in `termLoanDebt`; the periodic accrual schedule is broken and the loan is carried a year instead of ten days. See [findings-and-fixes.md](findings-and-fixes.md#em-05).
- **EM-09 (Medium):** after `loan_default`, the dispatcher blocks the recovery tool; NAV/forced-basis reads remain available, but the agent cannot cure the default. See [findings-and-fixes.md](findings-and-fixes.md#em-09).

### Duplicate-id analysis

- `emergency_micro_seq` is stored in `programsState.funds` (a persisted seam) and increments before each draw.
- A stale sequence cannot reuse a closed id: `funds[termLoanRepaidKey(loanId)]` is checked, and the loop bumps the sequence up to 1,000 times.
- Because the id includes `yearIndex`, a second crop year naturally produces a distinct id; the sequence check still protects against reused keys.

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass (source-verified) | Draw/repay tools plus read-only solvency view |
| Reachable | Pass (source-verified) | State-derived draw gate; no caller-forged cash |
| Executed | Pass (source-verified) | Balanced ledger postings on draw, accrual and repayment |
| Effective | Pass (source-verified) | The cap and flat period charge change cash/debt; see EM-05/EM-06 for economics |
| Observable / recoverable | Partial | Balance/due/charge visible; public recovery after default blocked (EM-09) |
| Settled / durable | Pass (source-verified) | Ledger term_loan equals loan balances; id survives across seasons |
| Repeatable / economical | Partial | Second draw after repayment works; refinance path (EM-05) breaks the rate |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Draw/accrual/repay posts are balanced and mirrored in `termLoans` | source-verified | `src/farmbench/engine/finance.ts:483-542,654-675,901-997`; `src/farmbench/engine/state/invariants.ts:1339-1344` |
| NAV subtracts `debt` (including term loans) | source-verified | `src/farmbench/engine/scoring.ts:934-939,1522-1524` |
| `defaultedLoanId` gates bankruptcy as `loan_default` | source-verified | `src/farmbench/engine/scoring.ts:1910-1929` |
| Closed ids are barred from reuse | source-verified | `src/farmbench/engine/finance.ts:816-837` |
| Observation exposes the loan and due day | source-verified | `src/farmbench/engine/observe.ts:5952,6063` |
| Existing unit test asserts revenue/NAV reconciliation around the loan (not re-run) | committed-artifact | `tests/unit/engine/emergency-micro-loan.test.ts` |

## Stage verdict

**Source-verified pass with EM-07 caveat.** Cash, debt and interest reconcile through a single balanced ledger and the NAV debt bucket; closed ids cannot be reused. The annual-rate field understates pending accrual (EM-07), and the econ caveats in EM-05/EM-06 carry here. Runtime not re-probed.

