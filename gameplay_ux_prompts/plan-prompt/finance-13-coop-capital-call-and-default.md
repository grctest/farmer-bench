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
| Payment amount | Payment sheet | Whole dollars, $1 to the outstanding call; default the full call | Clamps to the balance and shows cash after |
| Deferral reason | Deferral sheet | Short reason list, one preselected | Records the reason on the call history with the new due day |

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
- **In-dialog receipt:** pay and defer keep the outcome on screen - call id in a disclosure, cash after, `Paid` or the new due day, equity after - with a link to the next obligation.
- **Deal visible before commitment:** the options sheet's three columns are the deal; the `Pay` and `Defer` confirms restate the chosen column's cash, due day, equity and standing figures.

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
- At 360 px the three-way comparison stacks as three labelled sections instead of a horizontally scrolling table; `Pay` and `Defer` keep 44 px targets.
- Axe reports no serious or critical violations on the call card and the options sheet; each confirm button's name includes its column (`Pay $1,200`).

## Player mental model and learnability

- **Prerequisites:** the student knows a co-op is a shared business and that membership can bring both patronage and obligations.
- **Likely misconception:** a capital call is optional or a loan. It is an equity obligation with a due day, and default writes down equity and docks standing; the call card must say so before day 44.
- **First success:** read one call, pay it, and see equity and cash update with a receipt.
- **Teaching order:** membership and equity, the call and its notice, pay versus defer, the default consequence, the year boundary.
- **Safe practice:** a small first call with enough cash and deferrals left to compare all three options.

## Usability risks

- **Ignoring the call until the due day** - prevention: the call is pinned from day 30 with a countdown and the remaining deferrals; recovery: the default receipt shows a repay path.
- **Deferring without noticing the new date** - prevention: the deferral sheet shows the new due day and the count left; recovery: the card updates and warns near the year boundary.
- **Paying twice** - prevention: a paid call id is closed; recovery: the read-only receipt is linked.
- **Reading default as a shortcut** - prevention: the options sheet styles Default as a consequence with equity after and standing after; recovery: the receipt lists the debt and the repayment options.
- **A missing equity or deferral count read as zero** - prevention: an absent figure shows `Not published` and the deferral count is always a word (`3 left`); recovery: `View membership` shows the last settled values.
- **The options sheet closing without a choice** - prevention: Escape returns to the call card and focus lands on `Pay`; recovery: nothing changes until a confirm, so reopening shows the same call.

## Emotional experience and pacing

- **Before:** member pride, then a jolt at the call.
- **During:** weighing pay, defer and default with real numbers.
- **After:** relief at paying; resolve after a default.
- **Peak and ending:** the three-way comparison is the peak; the receipt is the ending.

## Juice and feedback moments

- **Call arrives** (level 2): the formal notice pins with the amount and due day; reduced motion: static notice; sound: none.
- **Comparison sheet** (level 1): three columns show cash, due day, equity and standing after; reduced motion: same; sound: none.
- **Payment** (level 2): the call closes and the receipt stamps; reduced motion: instant; sound: none.
- **Default** (level 1): the write-down and standing change appear in one receipt; reduced motion: same; sound: none.

## Open questions

- Does the 10%-of-equity explanation make the call feel fair?
- Are three deferrals the right cap, or does the count itself teach the lesson?
- How close to day 365 should a call be before the year-boundary warning appears?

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
- [ ] The payment amount is bounded to the outstanding call, defaults to full, and shows cash after.
- [ ] The three-way comparison - pay, defer, default - is shown before any commitment with equity and standing after each.
- [ ] Pay and defer end in an in-dialog receipt; a default produces one receipt with the write-down, standing and debt.
- [ ] After a deferral the remaining count and the new due day are visible on the sheet and on the card.
- [ ] A test names the behaviour: paying a closed call is refused and the read-only receipt is shown.

## Core dependencies (out of scope)
- The call percentage, deferral cap, write-down share and standing penalties are engine-owned.
- The day-30 issue and due-day settlement must run in the Night system; the UI cannot create a call.
- One authoritative call id per year is engine state; a shadow pay-now path would need to be removed in core.
- Deferral must be a real engine action with persisted count, or the UI can only show that it is unavailable.
- Year-boundary settlement behaviour is engine-owned; the UI can only warn.
