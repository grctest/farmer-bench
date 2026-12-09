# Operating line of credit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-01-operating-line.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - drawing, repaying and inspecting credit are reachable as finance tools and deadlines appear in context, but there is no finance card, credit dashboard, covenant tracker or reputation panel.

## What the prompt asks for

- The line as a tool: what it is, what it costs, when it must be repaid or renewed.
- Pricing from prime plus standing, never from a number the player types.
- Deadlines, covenants and collateral visible before they bite.
- Reputation as an asset that changes terms.
- Every draw, payment and fee exact and reconcilable.
- A missed deadline or covenant breach recoverable, not a dead end.
- Finance card with balance, limit, available credit, rate, next payment, days to deadline, covenant status and a balance chart.
- Credit dashboard with prime (8.0%), standing tier, the rate build, collateral list and the emergency micro cap ($5,000).
- Draw dialog with integer dollars, fee preview, interest preview and cash-flow effect.
- Covenant tracker (threshold, current value, pass/watch/breach, check day 306).
- Reputation panel and inbox notices.
- An AI-cockpit trace of the credit decision inputs, draw, use of funds and repayment.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Finance card with balance/limit/rate/deadline | no | no | no | No finance card; Hud and Play badges show only cash, debt and NAV (`farm-summary.tsx`, `PlayScreen.tsx`) |
| Read-only terms from prime + standing | partial | partial | no | `get_credit_status`, `get_lender_status` are informational tools whose output lands in the inbox; `request_credit` sets terms server-side |
| Draw with fee/interest preview | partial | partial | no | `borrow_operating_line` raw form; `action-dialog.tsx` previews only dry-run tools, and this tool has no dry-run |
| Covenant tracker before breach | no | no | no | Covenants are not projected; `DeadlineList` shows context deadlines but no covenant thresholds |
| Reputation panel | no | no | no | `records.ts` skips `reputation` (`SKIP_KEYS`), so it does not even appear in Records |
| Repay / renew | partial | partial | no | `repay_operating_line` form; renewal is another credit request with no status |
| Emergency micro up to $5,000 | partial | partial | no | `request_emergency_micro` raw form; the cap is not shown |
| Ledger reconciliation | no | partial | no | `get_finance` / `get_balance_sheet` results appear as inbox text; no ledger view |

## Gaps

- No finance surface at all: cash/debt/NAV are the only numbers, and there is no place for limit, rate, next payment or deadline.
- The draw form does not show the rate, fee or next payment before "Do it"; there is no confirmation step beyond the dialog.
- Covenants, collateral and check day 306 are invisible until a notice arrives.
- Reputation is deliberately excluded from Records, so the player cannot see the asset that changes terms.
- Ledger entries are only inspectable through tool output, not a reconciled table.

## Proposed UX

- **Finance desk** opened from the Guided Farm header (a "Finance" button beside Shop/Records) and from Manual:
  - **Line card:** balance, limit, available credit, current rate, next payment, days to deadline with amber ≤7 / red ≤1, covenant status chip, and a small balance-over-season sparkline with a text summary.
  - **Terms panel (read-only):** prime rate, standing tier, the build "prime + spread × standing", fees, deadlines. No rate input is ever rendered.
  - **Draw dialog:** integer-dollar amount, available credit, fee and interest preview, next payment, and "what this does to your cash flow" (cash before/after, days of runway). Confirm summarizes.
  - **Covenant tracker:** each covenant with threshold, current value, status (pass / watch / breach) and check day 306.
  - **Reputation panel:** score, tier and the term multiplier it produces.
- **Inbox notices** for payment due, covenant warning, decision letter and default, each linking to the relevant card.
- **Reconciliation view:** a ledger table filtered to line draws, payments and fees, with running balance.

## Data and server needs

- Project credit state into `TurnContext.finance`: line limit, balance, available, rate, spread, standing tier/multiplier, fees, next payment day/amount, covenant thresholds and current values, check day, micro cap. `FinanceView` in `protocol.ts` currently carries only cash, debt, operating line cents and NAV.
- Stop excluding `reputation` from the player-facing records projection, or add a dedicated `reputation` view in `protocol.ts`; keep hidden scoring internals out.
- Add structured `details` to `TurnResultView` for draw amount, rate, fee and next payment.
- Provide a preview for `borrow_operating_line` (dry-run or an estimate response) so the draw dialog is not guessing.
- Keep the lender's terms authoritative and read-only; reject any caller-supplied rate.

## Accessibility

- Keyboard: amount field, confirm dialog, repayment; focus trapped in the draw dialog.
- Rate and balance have text plus chart summary; units $, %, days.
- Deadline status is icon plus text; the covenant table has captions and header cells.
- Reduced motion on charts.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can open, draw, repay and read the cost without JSON.
- [ ] Terms are read-only and derived from prime and standing.
- [ ] The draw preview shows rate, fee, next payment and deadline.
- [ ] Covenants, collateral and check day are visible before a breach.
- [ ] A missed deadline or breach is recoverable and remembered.
- [ ] Every cash movement posts exactly once.

## Core dependencies (out of scope)

- Credit pricing, standing factors and covenant evaluation live in the engine.
- Entity-specific seed evidence for interest is still thin; the UI must reconcile against the ledger, not assume.
- Refinancing duplicate-id protection is shared with term loans and is a core guard.
