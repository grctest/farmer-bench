# Emergency microloan - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-10-emergency-microloan.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The emergency draw and insolvency tools exist in Manual mode, but there is no distress-triggered card, no annual-equivalent disclosure and no loan card with a due-day countdown.

## What the prompt asks for

- An `Emergency cash` card that appears only when cash is short or overdrawn, showing the gap, cap, period charge, annual equivalent, due day and one `Draw` action.
- A draw sheet with `Cover the gap`, cash before/after, first charge date, due day and the warning that the charge repeats every 10 days.
- A `Loan` card after the draw: principal, accrued charge, due-day countdown, `Repay`, `View terms`.
- An annual equivalent always shown next to the period rate, at the same size.
- One interest line every 10 days, not one per day; an amber `Due soon` chip near the due day.
- A repayment receipt and a `Paid` stamp; a default receipt with standing effect and remaining debt, still repayable later.
- Guards: no draw on a solvent farm, no second open loan, no reuse of a closed loan id.
- `Records > Loans` with open/closed rows and ledger links; an AI cockpit `Distress monitor` with draw/repay decisions and interest lines.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Distress-triggered card with gap/cap | no | no | no | No Money desk; engine distress check is only inside `request_emergency_micro` |
| Annual equivalent + due day before draw | no | partial | no | Tool description mentions the 8% period charge; schema form shows no computed annual equivalent |
| Draw sheet with `Cover the gap` | no | partial | no | `ActionDialog`/`SchemaForm` render the amount field; no gap shortcut or cash-after panel |
| Loan card / due-day countdown / `Repay` | no | no | no | No loan card; the only repay tool in the registry is `repay_operating_line` |
| Due-soon reminder / default receipt | partial | partial | no | Loan due deadlines exist (`finance.ts:267`) and show in `DeadlineList`; default effects are engine Notices |
| Solvent / second-draw / closed-id guards | no | partial | no | Engine returns plain error codes shown through `explainCode` |
| Records > Loans | no | partial | no | `RecordsDialog` lists loan ids, copy only |
| AI distress monitor | no | no | partial | `AIScreen` logs; `RunDetail` transcript only |

## Gaps

- `GameScreen` has no emergency cash or loan card; `action-catalog.ts` has no loan verbs, so the draw is buried in `More chores`.
- `ActionDialog` does not show the annual equivalent, the gap shortcut, the first charge date or the due day before `Do it`.
- `TurnContext.finance` has cash/debt/operating line/NAV but no loan list, accrued charge, due day or distress reason.
- There is no post-draw surface that keeps the due day in front of the player beyond a generic deadline chip.
- Repayment is not a first-class guided action; term loans are handled by the Night pass, so the student cannot see the choice.

## Proposed UX

- **Emergency cash card** (Money desk, only when distressed): a calm serious card `Cash short: -$800`, `Borrow up to $5,000`, `Charge 8% every 10 days · about 292% a year`, `Repay by day 52`, primary `Draw`.
- **Draw sheet**: amount input with `Cover the gap` shortcut, cash before/after, first charge date, due day, and one-sentence warning. Confirm disabled on a solvent farm with `Not eligible - view solvency status`.
- **Loan card** after draw: outstanding principal, accrued charge, `Due in 12 days`, `Repay`, `View terms`.
- **Repay sheet**: principal, accrued charge, total, cash after, and a `Simulate` toggle that shows interest saved.
- **Default receipt** in the journal: what was missed, standing penalty, remaining debt, `Repay now` and `How to recover`.
- **Records > Loans** row per draw: open/closed, principal, due day, ledger link.
- **Primary flow**: (1) card appears when short; (2) read the period charge and annual equivalent; (3) draw an amount with the gap shortcut; (4) cash lands and the card becomes a loan; (5) repay before the due day; (6) read the receipt and the closed stamp.

## Data and server needs

- Add a `loans` projection to `TurnContext`: id, product, principal, accrued charge, period rate, period days, annual equivalent (published by the engine), due day/year, status, standing effect and `enablingTool`.
- Add a distress object: reason, cash gap, cap and solvency flag.
- Expose a repayment verb and preview (interest saved) or document that repayment is engine-automatic; the UI cannot promise a button the engine lacks.
- Include interest-posting lines from the ledger in the session records so the card can show the next charge date.
- Redaction: keep rate, equivalent and cap; hide internal underwriting draw.

## Accessibility

- The annual equivalent is always adjacent to the period rate, same size.
- The due date is a date plus a word countdown, not colour.
- Keyboard path card → draw → confirm with focus return; all amounts use separators and signs.
- `principal`, `accrued` and `solvency` have one-sentence glossary tooltips.
- `prefers-reduced-motion` keeps the card state change instant.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain why a 10-day charge is not the same as a 10-day interest rate.
- [ ] The annual equivalent and due day are visible before the draw.
- [ ] A solvent farm cannot draw, and a second open loan cannot be stacked.
- [ ] Interest posts once per period, not once per day.
- [ ] A missed due day produces a specific, recoverable default outcome.
- [ ] The AI cockpit can replay the draw, charges and repayment.

## Core dependencies (out of scope)

- Caps, period rate, period length and distress eligibility are engine-owned.
- The 10-day charge schedule and due-day settlement must be exposed as structured loan state.
- The annual-equivalent figure should be published by the engine so the UI does not compute a misleading number.
- Default and standing effects must be readable from reputation state.
- A second-draw guard and unique loan ids are engine rules; the UI can only surface them.
