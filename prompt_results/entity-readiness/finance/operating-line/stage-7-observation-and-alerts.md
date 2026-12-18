# Stage 7 — Observation and alerts

Persona: seed `1` · ruleset `realism_v1` · standard opening · 365-day horizon. Runtime **not re-probed**.

## What is disclosed

| Surface | Fields relevant to the line | Exact source symbol | Evidence |
|---|---|---|---|
| `buildObservation().finance` | `cashCents`, `debtCents`, `operatingLineCents`, `navCents`, optional `emergencyLoan` (cap, period rate, annual equivalent, distress reason, open loans, default receipt) | `observe.ts` (`:4391-4402`), `credit.ts#emergencyMicroCreditObservation` (`:211-261`) | source-verified |
| `buildObservation().lender` | present only when pledged collateral, open breaches or a defaulted loan exists: pledged ids, payoff/release ids, pledged lots, receipted grain, advance cents, `enforcementActive`, `nextCovenantCheckDay`, enabling/payoff tools | `observe.ts#lenderObservation` (`:3954-3999`) | source-verified |
| `buildObservation().cashFlow` | 14-day payable wall from `upcomingObligationItems`; `critical` when payables > cash; high-severity alert `cash_flow:payable_wall` with `project_cash_flow` | `observe-views.ts` (`:5285-5321`) | source-verified |
| `get_credit_status` | prime, credit decision, `operatingLine {tierCap, persistedLineLimit, rolloverDay}`, `availableLineCents`, standing score/factor, `nextDue`, `enablingTool: 'request_credit'` | `registry/finance.ts` (`:1410-1493`) | source-verified |
| `get_lender_status` | borrowing base, covenant results and inputs, package, `lineLimit`, persisted limit/spread, rollover decision, standing band, recorded rate, pledged collateral, `enforcementActive`, `nextCovenantCheckDay` | `registry/finance.ts` (`:1657-1771`) | source-verified |
| `get_upcoming_obligations` | payable wall + named deadlines: `line_due`, `covenant_check`, per-loan due, option/futures/contract deadlines, FSA deadlines | `registry/finance.ts` (`:1131-1191`), `#upcomingNamedDeadlines` (`:251-321`) | source-verified |
| `project_cash_flow` | payables-only projection, shortfall, critical flag | `registry/finance.ts` (`:1197-1256`) | source-verified |
| Notices | `OPERATING_LINE_FROZEN`, `COVENANT_WAIVER`, `COVENANT_DEFAULT`, `OVERDRAFT_DISTRESS`, `LIEN_RELEASED` map to `get_lender_status` | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` (`:4406-4458`) | source-verified |
| Standing read | `get_standing`/advisor: `poor` when cash < −200,000 or debt > line, `watch` on any debt | `advisories.ts#standingRating` (`:38-51`) | source-verified |

## What is not disclosed

- No surface publishes the **effective operating-line rate** (prime + spread + step-up + package spread, all × standing factor). `get_credit_status.rateBps` is the equipment/direct product rate; `get_lender_status.recorded.rateBps` omits three components.
- No operating-line-specific alert exists for "debt at line limit", "line frozen", or "review window open"; the only finance alert is the generic payable wall.
- `line_due` and `covenant_check` named deadlines are emitted **only when `state.finance.termLoans.length > 0`** (`registry/finance.ts` `:273-280`), so a farm carrying line debt but no term loans sees neither deadline. The current unit test supplies a term loan to observe them (`tests/unit/final-finance-schema-deadlines.test.ts` `:103-178`, committed, not run here).
- `get_credit_status.enablingTool` is `'request_credit'` (`:1476`), but `request_credit` refuses `operating_line` (`finance-credit.ts` `:183-195`).
- `availableLineCents` ignores the persisted package limit and pledged headroom, both of which `borrow_operating_line` honours.

## Evidence matrix

| Claim | Evidence | Basis |
|---|---|---|
| Position and ceiling are visible | `finance.debtCents`, `finance.operatingLineCents` in every observation | source-verified |
| Terms are visible | Partially (prime, standing factor, persisted spread) but no effective rate | source-verified |
| Next deadline is visible | Partially (`rolloverDay` in `get_credit_status`; named deadline only with term loans) | source-verified |
| Collateral status is visible | Only when pledged/breached/default: `lenderObservation` | source-verified |
| Next enabling tool is correct | Not for the line: `request_credit` cannot open it | source-verified |
| A hidden covenant breach is impossible | No — breach is visible only through `get_lender_status`/lender slice, not observation | source-verified |

## Findings

- **OLC-03** (Medium) — rate not published.
- **OLC-11** (Low) — deadlines hidden without term loans.
- **OLC-12** (Low) — wrong enabling tool.
- **OLC-17** (Low) — cash-flow readout is credit-blind.

## Stage verdict

**Partially functional.** Position and ceiling are always visible and notices carry enabling tools, but terms, deadlines and the next action are incomplete or wrong for the line.
