# Solo do-it-yourself farmer (no employees) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/04-solo-diy-farmer.md`. Focus: the Guided Farm experience of running a whole farm on one pair of hands - owner hours, fatigue, paused orders and the no-hire rule.

## Player fantasy

You are the whole crew. Every pass, every animal check and every sale happens because you did it, and the farm's shape is the shape of your days. You want to feel the honest arithmetic of one person's time: what fits, what waits, what is worth being tired for - and you want the game to respect that choice instead of nudging you to hire.

## Goals

- **See your day before it starts**: hours available, fatigue band, rest debt, the payable wall and every order that wants you - in one card, with no crew view.
- **Spend hours like money**: choose which job gets the good hours you have and see what slips if you say no.
- **Finish what you start**: orders that survive a rest day, resume on named conditions, or cancel with an honest sunk cost.
- **Keep the body in the business**: rest before a mistake, not after, and feel the difference between tired and unsafe.
- **Sell something**: follow one lot from field to sale to cash without a hired hand.
- **Close the year honestly**: a solo ledger that separates "the farm supported itself" from "the farm survived because I worked fourteen-hour days".

## Where it appears

- **Guided Farm:** a Day desk on the farmstead map with an owner card, a work-order stack, a payable strip, a resume drawer, a rest planner and a year ledger; suggestion cards that respect the no-hire rule; journal and inbox lines for every pause and settlement.
- **Manual:** the labor and scheduler tool groups - owner status, action capacity, work orders, start/activate, resume conditions, end phase and day advance - with entity pickers instead of free-text ids; brief here.
- **AI cockpit:** an owner-day view listing the calls the model made, the hours each consumed, the orders it paused and every rejected call with its code; brief here.

## Core loop

1. **Notice** the owner card at day start: hours left, fatigue band, rest debt, cash, the next bill and the orders queued for you.
2. **Choose** the one job that fits the hours you actually have - or deliberately stop early.
3. **Confirm** a preview that names hours, fatigue after the job, cost, expected completion day and what slips if you take it.
4. **See** the day settle: journal lines, the order's new state, the hours bar, and any pause with its reason and resume tool.
5. **Plan** tomorrow - rest, resume or re-sequence - on the plan queue before you advance the day.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read your day | Day desk > Owner card | - | Hours, fatigue, rest debt, payable wall and queue in one view |
| Buy or lease a machine | Equipment desk or Day desk suggestion | Machine, financing | Adds a machine; the preview shows owner install and operating hours |
| Start a work order | Work-order stack > Start | Order, field or entity | Binds you as operator; refuses if the order needs more hours than you have left |
| Activate a paused order | Resume drawer > Activate | Order, resume conditions | Re-checks window, conditions and hours before it runs |
| Set resume conditions | Resume drawer > Conditions | Weather, cash, day, field state | The order waits until the condition is true, then asks - it never silently resumes |
| Advance one day | Day desk > End day | - | Runs the day cascade, posts the journal, recomputes fatigue and rest |
| Rest | Day desk > Rest | - | Clears rest debt over the day; queued orders keep their state |
| Sell a lot | Market desk or field action | Lot, outlet, quantity | Posts a sale ticket; no crew needed |
| Tend animals or spread manure | Holdings or field action | Pen or field, amount | Owner-hours chore inside the same budget |
| Close the year | Day desk > Year ledger | - | Solo P&L: revenue, costs, owner hours, days rested, NAV |
| Set resume conditions (detail) | Resume drawer > Conditions | Condition picker (weather, cash at least, day, field state) with bounded values and units; an optional hours override bounded 0-24 and defaulting to the order's remaining hours | The order waits and asks; the preview shows the earliest day it could resume and what it would cost |

## Screens and panels

- **Owner header (always visible):** hours used/max, fatigue band as words plus a meter, rest debt in days, cash and days to the next payable.
- **Day desk:** the work-order stack sorted by urgency, each card sized in hours with a "fits today / finishes tomorrow / won't fit this week" chip.
- **Solo-fit preview:** a dialog comparing the order's hours with what is left and showing the fatigue you would carry into tomorrow.
- **Payable strip:** the next three bills with due dates and cash runway in days; clicking opens the ledger.
- **Resume drawer:** every paused order with its reason, the conditions it waits on and one-click "set conditions" or "cancel".
- **Rest planner:** a week strip where you mark rest days and see the fatigue forecast as text.
- **Year ledger:** revenue by enterprise, costs, owner hours worked, days rested and final NAV, with the Solo badge in the header.
- **Empty state:** "Nothing queued. You are the crew - pick a job from a field, animal or machine card, or rest and advance the day."

## Feedback and consequences

- **Before commitment:** hours needed, hours left, fatigue after, cost, expected completion day and the jobs that will slip; every projection is labelled an estimate.
- **After commitment:** a journal line ("Worked 5 h on corn harvest; order 70% complete"), the hours bar, the fatigue delta and cash or inventory movement.
- **Warnings:** fatigue above the sustainable band, an order that cannot finish today, a bill due tomorrow, a paused order whose window closes, a machine waiting on repair.
- **Never hide:** why an order paused, how many hours it consumed, or the sunk cost of a cancelled order.
- **Never nag:** in a solo run the crew hint to hire appears only as an explained, dismissible note - never a button that undercuts the choice.
- **The deal is visible before commitment:** the solo-fit preview states hours left, hours needed, fatigue after the job, cash effect, expected completion day and the orders that will slip - all before Start is enabled.
- **In-dialog receipt:** starting, resuming or cancelling an order ends with a receipt in the dialog - hours consumed, the order's new state, sunk cost if cancelled, and "Back to the stack" - not just a journal line.

## Progression and unlocks

- **New player:** one field, one hand tool, the read-your-day -> work -> advance loop.
- **First week:** machine ownership, the resume drawer and the rest planner.
- **Mid season:** a second enterprise and multi-day orders that must be split across days.
- **Late season:** automation assets that each keep a manual fallback, and the year ledger comparing solo work with a hired reference.
- **Never unlocked by default:** hiring. The run carries a visible Solo badge, and hiring stays off unless the player changes the setting.

## Failure and recovery

- "Not enough hours left today: this pass needs 4 and you have 2. It will finish tomorrow." -> keep the order queued.
- "You are at 11 hours and your sustainable day is 8. Working on risks a mistake." -> rest, or accept the risk with the penalty shown.
- "This order has been paused 3 days and its window closed. Cancel it? $X of inputs are sunk." -> cancel or re-plan.
- "You have no cash for the seed order. Short by $4,200." -> sell a stored lot or reduce the order.
- "The machine is down and the order waits on it." -> repair from the machine card.
- Every rejection stays in the journal with a plain-language code and the next valid action, and the inputs you typed are preserved.

## Workers and automation

- The crew panel becomes an owner panel: one person, hours, fatigue, qualifications.
- Automation assets (irrigation timer, dryer controller) appear as owned machines with condition, power and last run - and every one has a manual alternative.
- A rest day is a standing decision, not an assignment: orders that can wait keep their place, and orders that cannot say so before you rest.
- If a hired hand is enabled mid-run, the owner panel shows the split of hours; in the default solo run it stays hidden.

## Accessibility and comfort

- Full keyboard path: Day desk -> order -> preview -> confirm, with focus trapped in the dialog and restored to the card.
- Fatigue, rest debt and payable pressure each carry an icon and words, never colour alone.
- Hours read as "3 h 30 m" with tabular figures; money always carries a currency unit.
- The week strip has a text summary ("5 work days, 2 rest days, fatigue low by Friday").
- Reduced motion turns off the day-advance sweep; the journal appears immediately.
- 8th-grade copy; "payable wall", "sunk cost" and "rest debt" are explained on first use.
- 360 px width is the reference phone: the work-order stack is one column, the hours bar and payable strip wrap, and the week strip scrolls inside itself rather than widening the page.
- Every touch target is at least 44 px, axe reports no serious or critical violations with the solo-fit preview open, and the accessible name of each control matches its visible text ("Rest", not "end_phase").

## Player mental model and learnability

- **Prerequisites:** the student knows a day has a limited number of hours and that a person gets tired; work takes time.
- **Likely misconception:** that running solo only means fewer workers, so the same plan just runs slower. In fact your hours gate every job, and a plan that ignores fatigue produces mistakes and missed windows.
- **First success:** finishing a full day of field work alone and seeing the field change and the hours bar empty.
- **Teaching order:** read your day, one short job, advance the day, rest and resume, split a multi-day order, then sell.
- **Safe practice:** practice mode with the starter field; the first order is short, and cancelling a queued order before activation refunds its unspent inputs.

## Usability risks

- **Owner hours are treated as a soft suggestion** - prevention: Start is disabled with "needs 4 h, you have 2" instead of letting the order stall; recovery: the preview offers "start tomorrow" or "split".
- **A paused order reads as a bug** - prevention: the card names the reason, conditions and resume tool; recovery: one click opens the resume drawer.
- **The payable wall is read as a monthly budget** - prevention: label it "bills due" with dates and cash runway; recovery: the ledger lists each obligation.
- **Trust risk - an hours estimate is mistaken for a measurement** - prevention: "estimated" tags on future-day hours, settled hours after the day; recovery: the journal records actual hours per order.
- **A rest day silently drops a time-critical order** - prevention: the rest dialog lists the orders whose window closes before you return; recovery: resume or re-sequence from the drawer after resting.
- **The fatigue meter shows empty when the engine has no reading** - prevention: "not measured" instead of an empty bar; recovery: the journal's last fatigue entry explains the state.

## Emotional experience and pacing

- **Before:** quiet resolve - today is yours to plan and nobody else will do it.
- **During:** a rhythm of work and triage, with a real cost when you push past tired.
- **After:** tired satisfaction when the list is done, and honesty when it is not.
- **Peak and ending:** the peak is the first harvest you bring in alone; the ending is the year ledger - put hours worked beside profit and let the player decide what that means. Remove guilt about resting and any pressure to hire.

## Juice and feedback moments

- **Order completes** (level 2): the order card folds into a journal line and the field tile updates; reduced motion: tile and line appear at once; sound: one soft tool thud, opt-in.
- **Day closes** (level 1): the hours bar settles and the fatigue band moves one step with a text reason; reduced motion: final values only; sound: none.
- **Year ledger** (level 3): revenue and hours count to their final values, then NAV settles; reduced motion: final table; sound: a quiet page turn, opt-in.
- **Rest day** (level 1): the rest chip fills and tomorrow's fatigue forecast drops; reduced motion: static chip; sound: none.

## Open questions

- Is one owner enough at peak season, or does the game need a designed "you cannot do everything" moment before the player feels it?
- Should fatigue be a hard gate or a soft risk with a mistake penalty - and does the answer differ for students?
- Does the no-hire rule need a visible run modifier, or is the Solo badge enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Owner hours, fatigue and rest debt are visible before the player commits to a job.
- [ ] A solo run never presents hiring as a required step; any crew hint is explained and dismissible.
- [ ] A paused order shows its reason, its conditions and a one-click resume path.
- [ ] A cancelled order shows its sunk cost in plain language.
- [ ] Advancing a day never silently skips queued work; skipped work is listed with a reason.
- [ ] The year ledger separates cash profit from owner hours worked.
- [ ] Any hours figure the engine does not publish shows "unavailable", never a guess.
- [ ] No raw tool name, JSON or id appears on the Day desk; orders, fields and machines are pickers labelled by task, crop and condition.
- [ ] Every hours, cash and rest figure is bounded, unit-labelled and defaulted where safe; future-day hours are marked as estimates and actual hours appear afterward.
- [ ] The solo-fit preview shows the full deal - hours, fatigue after, cost, completion day, slipped jobs - before Start, and the action ends in an in-dialog receipt.
- [ ] With the preview open: axe is clean for serious/critical violations, the keyboard completes the flow, and 360 px has no horizontal overflow.
- [ ] A test names the no-hire rule: a solo run never renders a hire button, and any crew hint is dismissible and explained.

## Core dependencies (out of scope)

- The four-phase clock, day advance and horizon locks are engine rules; the UI shows phase and days remaining.
- Owner work-hour bands, fatigue accrual and rest recovery are engine rules; the UI displays the resulting status.
- Scheduler capacity, work-order binding, carry-over and auto-resume decisions are engine authority; the UI explains them and never recomputes them.
- Night settlement, the ledger and NAV are engine authority; the UI shows posted values.
- Whether a no-hire year is profitable is an economic question the UI reports honestly; it never promises a margin.
