# Emergency microloan - gameplay UX prompt

> Adapted from `prompts/plan-prompt/finance-10-emergency-microloan.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Cash is tight, a bill is due and the bank window is closed. A short-term emergency loan is a lifeline - but not a free one. You want to feel the relief of covering the gap and the responsibility of the due date, and you should never be tricked by a small-looking rate.

## Goals

- Make distress the trigger, not a menu item: the loan appears when the farm actually needs it.
- Show the full price in plain language: the flat charge per 10-day period, the annual equivalent and the due day.
- Keep the repayment deadline in front of the player, with one clear `Repay` action.
- Show that default is recorded and affects standing, not that the loan silently disappears.
- Prevent a second draw from stacking on an open loan and prevent a closed loan id from being reused.

## Where it appears

- **Guided Farm:** an `Emergency cash` card appears in the `Money desk` only when the farm is in distress or has an overdraft. It shows the cap, the price, the due day and a single `Draw` action. Repayment reminders appear in the `Inbox` and on the `Deadline wall`.
- **Manual:** `More tools` -> `Finance` -> `request_emergency_micro` and `repay` actions, with read-only cap, rate and period fields. `get_insolvency_status` is one click away.
- **AI cockpit:** a `Distress monitor` panel with cash, overdraft days, loan balance, due day and the model's draw/repay decisions, plus the interest lines each one produced.

## Core loop

1. The player sees `Cash is short: -$800. Emergency microloan available up to $5,000`.
2. They open the card and read: "You can borrow up to $5,000. The charge is X% every 10 days, about Y% a year. Repay by day 52."
3. They enter an amount, see the cash after the draw and the first charge date, and confirm.
4. Cash lands; the card becomes a `Loan` card with balance, due day and `Repay`.
5. On the due day they repay, see the interest receipt and the loan closes. If they miss it, the card explains the default and the standing effect.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Draw | Emergency cash card | Amount up to the cap | Posts cash once with a unique loan id and a due day |
| Repay | Loan card | Amount, cash source | Clears principal and accrued charge once |
| View terms | Loan card | None | Cap, period rate, annual equivalent, period length, due day |
| View insolvency status | Money desk | None | Read-only solvency reason and next step |
| Set reminder | Loan card | Days before due | Inbox and Deadline wall reminder |
| Simulate repayment | Repay sheet | Amount | Shows cash after repayment and the interest saved |
| Choose draw amount | Draw sheet | Whole dollars, $1 to the cap; default the cash gap, rounded up | Clamps to the cap and updates cash after and the first charge day |
| Choose repay source | Repay sheet | Cash account picker when more than one exists, default the operating account | Shows cash after and any other obligation due the same day |

## Screens and panels

- **Emergency cash card:** a calm, serious card - `Cash short`, the gap, the cap, the period rate and the annual equivalent in large type, plus `Draw`.
- **Loan card:** outstanding principal, accrued charge, due day countdown, `Repay` and `View terms`.
- **Draw sheet:** amount slider or input with `Cover the gap` shortcut, cash before and after, first charge, due day, and a one-sentence warning: "This is short-term money. The charge repeats every 10 days."
- **Repay sheet:** principal, accrued charge, total, cash after, and a confirm.
- **Default receipt:** what was missed, the standing penalty, the remaining debt, and how to recover.
- **Deadline wall item:** `Emergency loan due - 2 days - $X`.
- **Records > Loans:** a row per draw with open/closed state and ledger links.
- **Empty state:** "No emergency loan. This option appears only when cash is short."

## Feedback and consequences

- **Before drawing:** the cap, the period charge, the annual equivalent, the due day, and what happens on default. The player must see the annual equivalent, not only the 10-day number.
- **On draw:** cash increases once, the loan id appears in the receipt, and the journal names the charge schedule.
- **Every 10 days:** one interest line, not one per day; the card shows the next charge date.
- **Near due:** an Inbox reminder and an amber `Due soon` chip.
- **On repayment:** one receipt with principal, charge and total; the card closes with a `Paid` stamp.
- **On default:** a receipt with the standing effect and remaining debt; the player can still repay later and recover.
- **Eligibility:** a solvent farm sees no card, and if the action is attempted in Manual it returns a plain `Not eligible` with `View solvency status`.
- **In-dialog receipt:** the draw and repay sheets stay on screen after confirming - amount, cash before → after, first charge day or remaining balance, and the loan id in a disclosure - with `Repay` replacing `Draw` while the loan is open.
- **Deal visible before commitment:** the amount, the period charge, the annual equivalent, the due day, cash after and the default terms sit above the confirm button, and the confirm restates the amount (`Draw $1,200`).

## Progression and unlocks

- Appears after the first cash-flow squeeze or the `Cash management` objective.
- Tutorial 1: cover a gap. Tutorial 2: read the annual equivalent. Tutorial 3: repay on time.
- Later: the card can show a comparison with selling an asset or delaying a purchase, so the loan is a choice.
- Mastery badge: "Repaid an emergency loan on time" and "Avoided a loan by planning cash".

## Failure and recovery

- `Not eligible: your farm is solvent.` Links to `View solvency status`; no cash moves.
- `You already have an open emergency loan.` Shows the balance and due day; no second draw.
- `Insufficient cash to repay.` Shows the shortfall and offers `Sell an asset`, `Extend` if available, or `Partial repay`.
- `The due day has passed.` Explains the default, the standing hit and how to repay now; no crash.
- `This loan is already closed.` Read-only receipt; no double repayment.
- A rejected draw or repayment leaves cash and debt unchanged.

## Workers and automation

- An `accountant` role can warn in the Inbox before cash goes negative and suggest a cheaper alternative.
- A `bookkeeper` duty can reconcile the loan balance and flag interest that does not match the published period.
- Automation can remind and pre-fill a repayment, but never draws or repays without confirmation.
- The AI cockpit shows each draw and repayment with the interest lines and the standing result.

## Accessibility and comfort

- The annual equivalent is always shown next to the period rate, in the same size.
- The due date is a date and a countdown in words, not a colour.
- Keyboard path from card to draw to confirm; focus returns to the card.
- Numbers include currency, separators and a sign where relevant.
- Plain-language alternatives for `principal`, `accrued` and `solvency`, with a glossary tooltip.
- Reduced motion keeps the card state change instant.
- At 360 px the terms stack in one column with no horizontal scroll; the amount stepper, `Draw` and `Repay` keep 44 px targets.
- Axe reports no serious or critical violations with the draw sheet open; the button name matches its visible text and the amount input is labelled in dollars.

## Player mental model and learnability

- **Prerequisites:** the student knows cash can go negative and that borrowing must be repaid.
- **Likely misconception:** a 10-day charge is a 10-day interest rate. The charge repeats every 10 days; the card must show the annual equivalent at the same size as the period rate.
- **First success:** cover a small cash gap, read the annual equivalent, and repay on time.
- **Teaching order:** the distress trigger, the draw and its price, the 10-day charge lines, the due day, repayment or default.
- **Safe practice:** a scripted small overdraft in a tutorial lets the first draw be tiny.

## Usability risks

- **Stacking a second draw** - prevention: an open loan replaces the draw card with a loan card; recovery: "You already have an open emergency loan" shows balance and due day.
- **Missing the due day** - prevention: the countdown, Inbox reminder and Deadline wall item; recovery: the default receipt explains the standing hit and offers repayment.
- **Repaying twice** - prevention: a repaid loan id is closed; recovery: the read-only receipt is linked.
- **Reading the charge as cheap** - prevention: the annual equivalent sits beside the period rate; recovery: `View terms` repeats the schedule.
- **A missing rate or cap rendered as zero** - prevention: an absent engine figure shows `Not published` with a `?` note, never `$0`; recovery: `View terms` says which value is unavailable and the receipt keeps the last settled figure.
- **The draw sheet trapping focus** - prevention: Escape closes it with a discard guard and focus returns to the `Emergency cash` card; recovery: the typed amount survives in a draft, so nothing entered is lost.

## Emotional experience and pacing

- **Before:** cash pressure and the relief of an available lifeline.
- **During:** sober calculation of the charge and the due day.
- **After:** relief when repaid; responsibility when defaulted.
- **Peak and ending:** covering the gap is the peak; the repaid stamp is the ending.

## Juice and feedback moments

- **Draw** (level 2): cash covers the gap and the card becomes a loan card; reduced motion: instant card; sound: none.
- **First charge** (level 1): one interest line posts with the next charge date; reduced motion: same; sound: none.
- **Repay** (level 2): the loan card closes with a `Paid` stamp; reduced motion: instant stamp; sound: none.
- **Default** (level 1): the receipt shows the standing penalty in words; reduced motion: same; sound: none.

## Open questions

- Does the annual equivalent actually stop students treating a 10-day charge as cheap?
- Should the loan card also suggest selling an asset before the draw, or only after?
- How recoverable should a defaulted microloan feel without hiding its cost?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain why a 10-day charge is not the same as a 10-day interest rate.
- [ ] The annual equivalent and the due day are visible before the draw.
- [ ] A solvent farm cannot draw, and a second open loan cannot be stacked.
- [ ] Interest posts once per period, not once per day.
- [ ] A missed due day produces a specific, recoverable default outcome.
- [ ] The AI cockpit can replay the draw, charges and repayment.
- [ ] The draw amount is bounded to the cap, defaults to the cash gap, and is labelled in dollars.
- [ ] The period charge, annual equivalent, due day and cash after are on the confirm step, not only behind `View terms`.
- [ ] Draw and repay end in an in-dialog receipt naming the loan id; no result arrives only as a toast.
- [ ] Any missing rate, cap or balance reads `Not published`, never `$0`.
- [ ] A test names the behaviour: a second draw on an open loan is refused and the existing balance and due day are shown.

## Core dependencies (out of scope)

- Caps, period rate, period length and distress eligibility are engine-owned.
- The 10-day charge schedule and due-day settlement must be exposed as structured loan state.
- The annual-equivalent figure should be published by the engine so the UI does not compute a misleading number.
- Default and standing effects must be readable from reputation state.
- A second draw guard and unique loan ids are engine rules; the UI can only surface them.
