# Co-op capital call and default - gameplay UX prompt

> Adapted from `prompts/plan-prompt/finance-13-coop-capital-call-and-default.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are a member of the local co-op. Membership pays patronage and builds equity, but it also means the co-op can call on you when it needs capital. You want the call to feel like a real obligation with a fair choice - pay, defer a little, or face the consequence - and you want to understand exactly what each choice does to your equity, your standing and your debt.

## Goals

- Make co-op membership a relationship with benefits and obligations, not one number.
- Show the call clearly: amount, why it was issued, notice window, due day and remaining deferrals.
- Make deferral a bounded, visible choice, and default a documented consequence rather than a surprise.
- Prove the call settles once: one payment or one write-down, one id, no stacking.
- Keep the year boundary safe: a call near day 365 must not strand the player.

## Where it appears

- **Guided Farm:** a `Co-op` card under the `Money desk` or `Community` section. A call becomes a pinned `Capital call` action on day 30 with a 14-day notice. Payment, deferral and default outcomes appear in the `Inbox`, the `Journal` and on the `Deadline wall`.
- **Manual:** `More tools` -> `Community` / `Finance` -> co-op actions, with a read-only call detail, a `Pay` action and a `Defer` action. The member history shows patronage, equity and calls.
- **AI cockpit:** a `Co-op monitor` panel with membership, equity, call ids, deferral count, due day and the model's decisions, plus the ledger lines they produced.

## Core loop

1. On day 30 the player sees: `Co-op capital call: $1,200 due day 44. You have 3 deferrals left.`
2. They open the card and read why the call was issued, how the amount relates to their equity, and what happens if they pay, defer or default.
3. They choose `Pay` and preview the cash after payment, or `Defer` and see the new due day and remaining deferrals.
4. They confirm; the card updates and a receipt lands.
5. If they do nothing, the default card appears on the due day with the equity write-down, the standing hit and the debt record - and a path to repay.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View call | Co-op card | None | Amount, issue day, due day, deferrals left, default terms |
| Pay | Call card | Amount (default full), cash source | Posts one payment and closes the call |
| Defer | Call card | Reason from a short list | Extends the due day within the deferral cap |
| Default (implicit) | Pass the due day | None | Writes down equity, adds a debt key and docks standing once |
| Repay defaulted debt | Debt row | Amount | Reduces the outstanding call debt |
| View membership | Co-op card | None | Equity, patronage history, standing, past calls |
| Compare options | Call card | None | Side-by-side cash after pay, after defer, after default |

## Screens and panels

- **Co-op header:** membership since, equity value, patronage this year, standing band and `View history`.
- **Call card:** a formal-looking notice with `Capital call`, amount, `10% of your equity` explanation, issued day, due day countdown, `3 deferrals remaining`, and two buttons `Pay` and `Defer`.
- **Options sheet:** three columns - `Pay now`, `Defer`, `Default` - with cash after, new due day, equity after, standing after and debt added. Default is styled as a consequence, not a shortcut.
- **Payment sheet:** cash before and after, any other obligations due the same day, and a confirm.
- **Deferral sheet:** the new due day, deferrals left, and a warning if the new day falls near the year boundary.
- **Default receipt:** equity write-down, standing change, debt created, and the repayment options.
- **Co-op history:** a table of patronage, equity, calls and outcomes by year.
- **Empty state:** "You are not a co-op member yet. Membership brings patronage and equity, and sometimes a capital call."

## Feedback and consequences

- **Before paying or deferring:** the three-way comparison and the exact next due day. The player should never learn the default terms after the fact.
- **On payment:** cash decreases once, the call closes, and the receipt names the call id.
- **On deferral:** the due day moves, the deferral count decreases, and the card says `1 deferral used, 2 left`.
- **On default:** one write-down of equity, one standing hit and one debt key, all in one receipt. The co-op history records it.
- **Duplicate actions:** paying a closed call or deferring past the cap is refused with a specific message and no state change.
- **Year boundary:** a call near day 365 shows a `Settles in the new year` note and is never silently stranded.
- **No shadow path:** there is one call card and one pay action; a second, cheaper-looking call button must not exist.

## Progression and unlocks

- Unlocks when the player joins a co-op, or in the `Co-op member` scenario.
- Tutorial 1: read a call. Tutorial 2: pay one. Tutorial 3: compare deferral and default.
- Later: multiple co-ops, larger equity and a `Co-op advisor` suggestion that explains trade-offs.
- Mastery badge: "Paid every capital call on time for a season" and "Recovered from a default".

## Failure and recovery

- `You have used all deferrals.` The only options are `Pay` or `Default`; the card explains both before the due day.
- `This call is already paid.` Read-only receipt; no second payment.
- `A second call for this year was blocked.` Shows the existing call and id.
- `Not enough cash to pay.` Shows the shortfall and offers `Sell grain`, `Emergency microloan` or `Defer` if allowed.
- `You defaulted.` Receipt plus `Repay debt`, and a note that the standing effect is remembered.
- A rejected action leaves cash, equity and standing unchanged.

## Workers and automation

- A `co-op representative` NPC can explain a call and its options in a short conversation; their advice is advisory.
- An `accountant` role can warn in the Inbox when a call is due and compare it with other obligations.
- A `bookkeeper` duty reconciles the equity and ledger values and flags a mismatch.
- Automation can remind and pre-fill a payment; it cannot pay or defer without confirmation.
- The AI cockpit shows the model's call decision and the exact equity/ledger effect.

## Accessibility and comfort

- The comparison sheet is a real table with headers, readable at small sizes and in a narrow layout.
- `Pay`, `Defer` and `Default` each have a text description, not only colour.
- The due-day countdown is expressed in words ("due in 5 days").
- Keyboard path from card to options to confirm; focus returns to the call card.
- Money uses separators and units; `equity` and `write-down` have one-sentence tooltips.
- Reduced motion removes the card transition but keeps the state change.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what a capital call is and how it differs from a loan.
- [ ] The call amount, due day and remaining deferrals are visible at all times.
- [ ] Deferral is a real bounded action, with the count and new due day shown.
- [ ] Default shows the equity write-down, standing hit and debt in one receipt.
- [ ] Only one call exists per year and a call cannot be paid or deferred twice.
- [ ] A year-end call has a safe settlement path.
- [ ] The AI cockpit can follow the call from issue to settlement.

## Core dependencies (out of scope)
- The call percentage, deferral cap, write-down share and standing penalties are engine-owned.
- The day-30 issue and due-day settlement must run in the Night system; the UI cannot create a call.
- One authoritative call id per year is engine state; a shadow pay-now path would need to be removed in core.
- Deferral must be a real engine action with persisted count, or the UI can only show that it is unavailable.
- Year-boundary settlement behaviour is engine-owned; the UI can only warn.
