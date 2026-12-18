# Stage 4 - Servicing

Trace repayment of the operating line and term loans, refinancing, Night interest accrual, automatic line
draws and overdraft distress. Verify that principal, interest, cash and debt reconcile once, that due dates
cross years correctly, and that an insufficient-cash deferral or failure is observable and recoverable.

## Metadata

| Item | Value |
| --- | --- |
| `rulesetId` | `realism_v1` |
| Opening scenario | `standard` |
| Horizon | 365 days / 1,460 ticks |
| Seed | None - source-only audit |

## Tools and Night passes in this stage

| Item | Tool / action | Exported schema (key args) | Registration | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Operating-line repayment | `repay_operating_line` (`repay`) | Exported: `action`, `lineId`, `verb`, `dry_run`. **No `amountCents`.** | `finance.ts` order 21, phase M/A/E | `finance.ts` 486-526 | `repayOperatingLine` (`finance.ts` 320-386): interest first, then principal; cash credit; lowers `debtCents` | None (agent-initiated) | `finance.debtCents`, `operating_loan`, `accrued_interest` | Result reports `requestedCents`, `paidCents`, `outstandingDebtCents` | Cash falls by the clamped payment; liabilities fall by the same amount | `src/farmbench/tools/registry/finance.ts#repay_operating_line`, `src/farmbench/engine/finance.ts#repayOperatingLine` | source-verified |
| Term-loan repayment | `repay_term_loan` | `loanId`/`loan_id`, `amountCents`/`amount`, `dry_run` | `finance.ts` order 21.6, M/A/E | `finance.ts` 633-732 | `repayTermLoan` (`finance.ts` 854-952) | None | Loan list and `term_loan` ledger move together; repaid marker `term_loan_repaid:<id>`; default can clear only on full close | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`; `ALREADY_CLOSED` for a repaid id | Cash and term-loan liability fall by the same payable | `src/farmbench/engine/finance.ts#repayTermLoan` | source-verified |
| Refinance | `refinance_loan` (`refinance`) | `loan_id` (plus common keys) | `finance.ts` order 22, M/A/E | `finance.ts` 736-870 | Replaces the loan with `<id>-refi-<n>`, balance + 1% fee, rate +100 bps, due one year later | None | `refinance_seq` in funds; term-loan list and ledger increase by the fee together | Refuses defaulted, already-refinanced and stale terms | Interest expense + term-loan liability for the fee; no cash | `src/farmbench/tools/registry/finance.ts#refinance_loan` | source-verified |
| Line interest | Night pass | n/a | `interestAccrualNight` (`lending-night.ts` 63-103) | `accrueInterest` (`finance.ts` 389-432) | Interest expense debit / `accrued_interest` credit; raises `debtCents` | Yes, every Night | `debtCents` = operating principal + accrued interest maintained by its writers | No notice (only the debt figure moves) | Compounds into the line; reduces NAV | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` | source-verified |
| Term interest | Night pass | n/a | `accrueTermLoanInterest` (`finance.ts` 513-569) | Capitalizes `balance * bps / (10000*365)` into each loan and the `term_loan` ledger | Yes | Loan balances and ledger agree (`invariants.ts` 1262-1270) | None | Reduces NAV by capitalized interest | `src/farmbench/engine/finance.ts#accrueTermLoanInterest` | source-verified |
| Micro interest | Night pass | n/a | `accrueEmergencyMicroInterest` (`finance.ts` 572-638) | Flat 8% per 10-day period, stamped by `microInterestChargedThroughDay` | Yes | Term loan + ledger agree | `emergencyMicroCreditObservation` | Reduces NAV | `src/farmbench/engine/finance.ts#accrueEmergencyMicroInterest` | source-verified |
| Term servicing | Night pass | n/a | `serviceDueTermLoans` (`finance.ts` 641-732) | Auto-draws the operating line, pays the whole loan, or records a default | Yes | One default event per loan id (`term_loan_default_settled:<id>`); `defaultedLoanId` must remain in the loan list (`invariants.ts` 1291-1298) | `defaultedLoanId` appears in `get_credit_status`, `get_lender_status` and the lender observation slice | Cash and term-loan fall together; a default applies a rating event and lender reputation hit | `src/farmbench/engine/finance.ts#serviceDueTermLoans` | source-verified |
| Overdraft distress | Night pass | n/a | `applyOverdraftDistress` (`credit.ts` 706-776) | Cash below zero with debt at the line for 3+ days posts a 10,000c fine and a rating event once per year | Yes | `distress_fee:<year>` marker | `OVERDRAFT_DISTRESS` notice -> `get_lender_status` | Fines expense + cash reduction; rating downgrade | `src/farmbench/engine/credit.ts#applyOverdraftDistress` | source-verified |

## Trace

- **Reconciliation (source-derived).** `borrowOperatingLine` adds `amount` to `debtCents` and posts cash
  debit / `operating_loan` credit. `accrueInterest` adds `interest` to `debtCents` and posts interest debit /
  `accrued_interest` credit. `repayOperatingLine` caps at `min(request, debt, cash)`, clears
  `accrued_interest` first, then `operating_loan`, and lowers `debtCents` by the payment. Each posting is
  balanced and every writer keeps `debtCents = operating_loan + accrued_interest`; the ledger cash identity is
  re-checked on every state boundary (`invariants.ts` 242-273).
- **Cross-year due dates.** `requestEmergencyMicro` sets `dueDay = clock.day + 10` and moves the year when it
  exceeds 365 (`finance.ts` 764-767); `creditYearAndDay`/`creditAbsoluteDay` handle term-loan maturity
  (`credit.ts` 939-950, 1025-1057); `serviceDueTermLoans` compares year then day
  (`finance.ts` 652-658). The payable wall uses absolute ordinals (`obligations-night.ts` 71-98).
- **Automatic draws.** `interestAccrualNight` covers negative cash up to `operatingLineCents - debtCents`, and
  `serviceDueTermLoans` draws to service a due loan. Neither writes a `no_new_debt` marker, because they call
  the engine directly, not the tool.
- **Insufficient cash.** `repay_term_loan` refuses before any mutation with `INSUFFICIENT_FUNDS` and names
  `borrow_operating_line`. `repay_operating_line` instead clamps and returns `OK` (LM-21). A due term loan that
  cash plus line cannot cover records a default (LM-11).
- **Once-only.** Every posting path is guarded by the loan id / repaid key; a retried repayment cannot post
  twice (`termLoanRepaidKey`, `hasLedgerOnceKey`).

## Findings

**LM-01 (Critical) - `repay_operating_line` cannot be expressed through its exported schema.**
The entry (`finance.ts` 486-526) declares no `inputSchema`, so `TOOL_REGISTRY` generates one through
`fallbackInputSchema` (`registry.ts` 434-465). `mutationToolArgKeys` keeps only keys whose words appear in the
description/name/action (`registry.ts` 391-413); the description is "Repay operating line principal.", so
`amountCents` is dropped. The committed provider schema (`docs/reference/tools/finance-2.json`) contains only
`action`, `lineId`, `verb`, `dry_run`. The handler reads `amountCents` (`finance.ts` 496) and ignores `lineId`.
A schema-conforming call therefore reaches the engine with amount 0, which throws
`ToolInputError('repayment amount must be a positive safe integer')` and returns `INVALID_AMOUNT`; a call that
carries `amountCents` is outside the advertised closed schema (dispatch's broad finance schema happens to
accept it, but the provider never sees it). Servicing of the operating line through the public surface is
blocked. Fix: add `repay_operating_line: [['amountCents', 'amount']]` to `REQUIRED_TOOL_ARGS` in
`tools/registry.ts` (and read `amount`/echo it), or add a dedicated `inputSchema`; drop the unread `lineId`.
Regression: (positive) a dispatcher call to `repay_operating_line {amountCents: 100000}` reduces debt and cash;
(negative) `{amountCents: 0}` returns `INVALID_AMOUNT` without state change.

**LM-11 (Medium) - a term-loan default is terminal but not directly observable, and cannot be recovered.**
`serviceDueTermLoans` sets `defaultedLoanId`, applies a rating event and a reputation hit, but emits no notice
(`finance.ts` 682-700). `bankruptcyReason` then returns `loan_default` (`scoring.ts` 1786-1806), and
`isTerminatedCallBlocked` blocks every mutation except `reflect` and read-only tools (`invoke-guards.ts` 17-23),
including `repay_term_loan` - so the `clearedDefault` path in `repayTermLoan` (`finance.ts` 886-916) is
unreachable after the event. The agent sees the state only through `get_credit_status.defaultedLoanId`, the
lender observation slice or a read of `get_insolvency_status`. Fix: emit a high-severity
`TERM_LOAN_DEFAULT` notice with `enablingTool: get_insolvency_status` (or keep a pre-default warning) at the
moment of default, and either allow a funded cure or document the terminal rule in the tool description.
Regression: (positive) a balloon the farm cannot cover produces one notice and `get_insolvency_status.reason =
loan_default`; (negative) a balloon covered by cash or a line draw produces none.

**LM-21 (Low) - operating-line repayment silently clamps and reports `OK`.**
`repayOperatingLine` pays `min(amount, debt, cash)` (`finance.ts` 329-334) and the tool returns `OK` with
`requestedCents` and `paidCents` (494-523). A short repayment looks like a success code. Fix: return
`PARTIAL_FILL` (a registered accepted status) or `INSUFFICIENT_FUNDS` with the shortfall when
`paidCents < requestedCents`. Regression: (positive) a partial repayment reports the shortfall; (negative) a
fully funded repayment stays `OK`.

**LM-11b (Low) - the emergency-micro response reports a crop-day where the loan stores an absolute day.**
`request_emergency_micro` returns `chargedThroughDay: state.clock.day` (`finance.ts` 611) while the loan stores
`microInterestChargedThroughDay = yearIndex * 365 + day` (799) and `emergencyMicroLoanNextChargeDay` reads the
absolute value (`credit.ts` 157-170). The label is ambiguous across a year boundary. Fix: publish
`chargedThroughYearIndex` and `chargedThroughDay` from the same absolute coordinate. Regression: (positive) a
draw on day 360 reports the next charge in the next year consistently in the tool and the observation;
(negative) a same-period retry is not charged twice.
