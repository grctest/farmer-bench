# Emergency microloan - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-10-emergency-microloan.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Needs core work** - the engine already caps, gates, charges and matures the emergency micro-loan, but there is no repay action and no player-facing surface: no emergency card, no annual equivalent, no reminder, no default receipt and no second-draw guard.

## What the prompt asks for

- Make distress the trigger, not a menu item: the loan appears only when cash is short, overdrawn or otherwise distressed.
- Show the full price in plain language before drawing: flat charge per 10-day period, annual equivalent, and the due day.
- Keep the repayment deadline in front of the player with one clear `Repay` action.
- Show that default is recorded and affects standing - the loan must not silently disappear.
- Prevent a second draw on an open loan and prevent a closed loan id from being reused.
- Guided Farm: an `Emergency cash` card in the Money desk with cap, price, due day and one `Draw`; reminders in Inbox and on the Deadline wall.
- Manual: `request_emergency_micro`, a `repay` action with read-only cap/rate/period, and `get_insolvency_status` one click away.
- AI cockpit: a Distress monitor with cash, overdraft days, loan balance, due day, the model's draw/repay decisions and the interest lines they produced.
- Screens: emergency card, loan card, draw sheet, repay sheet, default receipt, Deadline wall item, Records > Loans row, and an empty state.
- Feedback: one interest line every 10 days (not per day), an amber `Due soon` chip, one repayment receipt with a `Paid` stamp, and a specific default outcome.
- Progression: unlock after the first cash-flow squeeze, with tutorials for covering a gap, reading the annual equivalent and repaying on time.
- Accessibility: annual equivalent always beside the period rate at the same size; due date as a date plus a word countdown, never colour alone.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Distress-triggered `Emergency cash` card | no | no | no | `finance-desk.tsx:538-724` renders Credit line, Borrowing base and Co-op capital only; `action-catalog.ts` has no finance action (nearest are insurance at `action-catalog.ts:908-926`); the draw tool exists at `registry/finance.ts:517` |
| Cap, period rate and annual equivalent before drawing | no | partial | no | the tool computes `annualEquivalentPct` after the call (`registry/finance.ts:587-600`) from `credit.ts:129-135`; no desk or form reads it |
| Due day and repayment reminders in front | partial | partial | no | term loans surface as `term_loan:due` deadlines (`observe-alerts.ts:616-623`), in the Obligations panel (`finance-desk.tsx:1020-1045`) and the finance calendar (`finance-desk.tsx:1073-1087`) |
| One `Repay` action | no | no | no | no repay tool exists; maturity auto-services the loan from cash or the operating line (`finance.ts:640-735`), and `refinance_loan` only rolls the balance (`registry/finance.ts:618-750`) |
| Default recorded with a standing effect shown | partial | partial | no | `serviceDueTermLoans` records the default (`finance.ts:648-712`) via `recordLoanDefaultConsequences` (`credit.ts:540-550`); the player sees only a generic notice/deadline |
| One interest line per 10 days | yes | partial | partial | `accrueEmergencyMicroInterest` charges once per period (`finance.ts:571-638`); ledger lines reach the journal generically |
| Second-draw guard and closed-id reuse guard | no | no | no | ids are sequenced uniquely (`finance.ts:761-787`) but `request_emergency_micro` has no open-loan check (`registry/finance.ts:523-616`) |
| Draw sheet with `Cover the gap`, cash after and first charge | no | no | no | only catalog actions get the `ActionDialog` preview flow (`action-dialog.tsx:133-151`); no catalog entry exists |
| Repay sheet with interest saved | no | no | no | no repay tool to back it |
| Deadline wall item and `Due soon` chip | partial | partial | no | deadlines render as plain lines (`journal-panel.tsx:364-388`, `office-dialog.tsx:633-650`); calendar markers are a colour dot only (`game-ui.tsx:505-558`) |
| Records > Loans with open/closed state and ledger links | partial | partial | partial | Loans table shows id, kind, principal, rate, payment, due, remaining (`finance-desk.tsx:1089-1169`); generic records come from `records.ts`, with no state or link |
| Distress monitor and replay in the cockpit | no | no | partial | `AIScreen.tsx:167-213` shows log/timeline text; decision trace is only on the run detail page (`RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The Money desk never shows the emergency loan as an entity: a micro draw becomes a term loan in `state.finance.termLoans` (`finance.ts:740-806`) but the desk has no card, no distress reason and no `Draw` verb.
- The distress gate already produces named reasons (`credit.ts:142-170`) yet nothing reads them; in Manual the player only learns `NOT_ELIGIBLE / NO_DISTRESS` after a failed dispatch (`registry/finance.ts:554-566`).
- The 8% per 10-day charge and its ~292% annual equivalent are published in the tool result (`registry/finance.ts:587-600`) and nowhere in the UI; the Money desk shows a loan `Rate` column that will read 0% because the micro loan carries `annualInterestBps: 0` (`finance.ts:775-782`).
- There is no voluntary repayment: the only exits are maturity auto-payment or `refinance_loan`, which adds a fee and a year (`registry/finance.ts:618-750`). A player who receives cash cannot clear a 292% loan early.
- No second-draw guard: each call issues a new `EMERG-MICRO-*` loan with its own due day (`finance.ts:761-787`), so a player can stack several open emergency loans.
- Default consequences exist in the engine (`finance.ts:648-712`, `credit.ts:540-550`) but the UI shows no receipt with the standing hit, the remaining debt or a repay path.
- `explainCode` has no copy for `NOT_ELIGIBLE`, `MICRO_LOAN_CROSS_YEAR`, `NO_OUTSTANDING_CALL` or `DEFERRAL_CAP_REACHED`, so it falls back to humanized raw codes (`language.ts:47-57`).
- The glossary covers `Operating line` and `Patronage` (`glossary.ts:232-238`, `glossary.ts:340-345`) but not `principal`, `accrued`, `solvency` or `annual equivalent`.
- The finance calendar marker ("loan payment · capital call") is encoded only as a coloured dot (`game-ui.tsx:505-558`); a student cannot tell what is due on a day without hovering nothing.
- Guided Farm `More tools` lists only curated catalog actions (`GameScreen.tsx:1066-1068`, `tool-index-dialog.tsx:40-46`), so the emergency draw is unreachable there even as a raw tool.

## Proposed UX

- **Money desk > `Emergency cash` card** (only when `emergencyMicroDistressReason` is non-null): a calm, serious card with a `Cash short` header, the gap (`Cash is short: -$800`), `Borrow up to $5,000`, the period charge and the annual equivalent in the same large type (`8% every 10 days · about 292% a year`), `Repay by day 52`, and one primary `Draw` plus a quiet `See why` link to the distress reason.
- **Draw sheet:** amount input with a `Cover the gap` shortcut, `Cash before → after`, `First charge: day 42 ($X)`, `Due: day 52`, and one warning sentence - "This is short-term money. The charge repeats every 10 days." - then a confirm that restates the settled numbers.
- **Loan card** replaces the draw card while a loan is open: outstanding principal, accrued charge, next charge date, due-day countdown in words, `Repay`, `View terms` and `Set reminder`; a `Due soon` amber chip inside 3 days.
- **Repay sheet:** principal, accrued charge, total, cash after, `Interest saved` versus carrying to maturity, and a confirm; offer `Partial repay` only if the engine supports it.
- **Default receipt:** what was missed, the standing change in words, the remaining debt and `Repay now` / `Talk to the lender`; never a silent disappearance.
- **Records > Loans:** one row per draw with open/closed state, annual equivalent, due day and a ledger link; closed rows open a read-only receipt.
- **Deadline wall item:** `Emergency loan due · 2 days · $5,400` with an `Open loan` link, and one Inbox reminder at 7 days and one at 1 day, deduplicated.
- **Empty state:** "No emergency loan. This option appears only when cash is short."
- **Manual:** a curated form over `request_emergency_micro` with read-only cap, period rate, annual equivalent and period days; `get_insolvency_status` in a side panel; a `Repay` tool beside it.
- **AI cockpit:** a Distress monitor panel fed by the observation: cash, negative-cash days, defaulted loan id, each micro loan with due day, the model's draw/repay calls, and the interest ledger lines each produced.

## Data and server needs

- Project an emergency-loan slice into the finance desk view: open loans (`id`, `balanceCents`, `dueYearIndex`, `dueDay`, `microInterestChargedThroughDay`), `distressReason`, `capCents`, `periodRatePct`, `periodDays` and a published `annualEquivalentPct` from `credit.ts` (never computed in the UI).
- Surface `get_insolvency_status` (`registry/finance.ts:1657-1700`) and `get_upcoming_obligations` (`registry/finance.ts:1005-1070`) in a bounded desk projection rather than a raw tool call.
- Add a `repay_term_loan` core tool (cash source, amount, loan id) and a second-draw guard in `requestEmergencyMicro` (`finance.ts:740`).
- Carry the loan id and product into the `term_loan_due` deadline so the wall can say "Emergency loan" instead of a generic kind (`observe-alerts.ts:616-623`).
- Add catalog actions `emergency-draw`, `emergency-repay` and `insolvency-status` with property keys the ActionDialog can prefill.
- Expose the interest ledger lines and default event per loan id in the run transcript for the cockpit replay.

## Accessibility

- Announce the period rate and annual equivalent together in one label, so a screen reader never hears "8%" without "about 292% a year".
- Due day is a date-like day number plus a word countdown (`in 6 days`) and an icon, never a colour-only amber chip.
- Keyboard path card → draw sheet → confirm → loan card, with focus trapped in the sheet and returned to the card on close; `Escape` cancels without moving cash.
- Money uses currency signs, separators and a sign where relevant; `principal`, `accrued` and `solvency` get glossary tooltips.
- Reduced motion keeps the card state change instant; no count-up gates the settled cash value.

## Player mental model and learnability

- **Prerequisites:** the student knows cash can go negative and that borrowing must be repaid.
- **Likely misconception:** a 10-day charge is a 10-day interest rate. The card must say the charge repeats every 10 days and show the annual equivalent at the same size as the period rate.
- **First success:** cover a small scripted cash gap, read the annual equivalent, and repay on time with a `Paid` stamp.
- **Teaching order:** the distress trigger, the draw and its price, the 10-day charge lines, the due day, then repayment or default.
- **Safe practice:** a tutorial overdraft of a few hundred dollars, with the first draw tiny and the repay button already funded.

## Usability risks

- **Stacking a second draw** - prevention: an open loan replaces the draw card with the loan card and the engine refuses a second draw; recovery: the refusal names the balance and due day.
- **Missing the due day** - prevention: countdown, Inbox reminder, Deadline wall item and `Due soon` chip; recovery: the default receipt explains the standing hit and offers repayment.
- **Repaying twice** - prevention: a closed loan id is read-only; recovery: the receipt is linked from the closed row.
- **Trust risk: reading the charge as cheap** - prevention: annual equivalent beside the period rate and a one-line comparison; recovery: `View terms` repeats the schedule.

## Emotional experience and pacing

- **Before:** cash pressure, then relief that a lifeline exists.
- **During:** sober calculation of the charge and the due day, with the amount sheet calm and quiet.
- **After:** relief when repaid; responsibility, not shame, when defaulted.
- **Peak and ending:** covering the gap is the peak; the repaid stamp is the ending.

## Juice and feedback moments

- **Draw** (level 2): the card becomes a loan card and cash rolls to its settled value; reduced motion: instant card; sound: none.
- **First charge** (level 1): one interest line posts with the next charge date; reduced motion: same; sound: none.
- **Repay** (level 2): the loan card closes with a `Paid` stamp; reduced motion: instant stamp; sound: none.
- **Default** (level 1): the receipt prints the standing penalty in words; reduced motion: same; sound: none.

## Open questions

- Does the annual equivalent actually stop students treating a 10-day charge as cheap, or does it need a side-by-side dollar example?
- Should the loan card suggest selling an asset before the draw, or only after a failed repayment?
- How recoverable should a defaulted microloan feel without hiding its cost?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why a 10-day charge is not a 10-day interest rate.
- [ ] The annual equivalent and the due day are visible before the draw.
- [ ] A solvent farm cannot draw, and a second open loan cannot be stacked.
- [ ] Interest posts once per period, not once per day.
- [ ] A missed due day produces a specific, recoverable default outcome.
- [ ] The AI cockpit can replay the draw, charges and repayment.

## Core dependencies (out of scope)

- Caps, period rate, period length and distress eligibility are engine-owned (`credit.ts:94-170`).
- The 10-day charge schedule and due-day settlement must be exposed as structured loan state (`finance.ts:571-806`).
- The annual-equivalent figure should be published by the engine so the UI never computes a misleading number.
- Default and standing effects must be readable from reputation state (`credit.ts:540-550`).
- A second-draw guard and voluntary repayment are engine rules; the UI can only surface them.
