# Seasonal-hiring farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/87-seasonal-hiring-farmer.md`. Focus: the Guided Farm experience of timing a peak-season crew over a 365-day clock - hiring into depth, riding onboarding ramps, protecting morale, and settling payroll before it is late.

## Player fantasy

You read the season like a pressure chart. You know the planting and harvest peaks before they arrive, you hire just ahead of them, and the crew walks in ready instead of on day one of a ramp. You want to feel like a good boss and a sharp operator at the same time - never shorthanded, never bloated, never late on pay - and to understand exactly why a hire paid off or a resignation happened.

## Goals

- **Read the labour market before you spend**: pool depth, each candidate's skill, reliability and wage ask, surge pricing during a peak, current crew slots, fatigue, morale and payroll due state - all visible before the first hire.
- **Hire into depth, not into panic**: hire ahead of a peak, see the onboarding ramp as days remaining with a completion date and a first productive day, and compare a cheap low-skill hire against a pricier ready-now one.
- **Keep the crew you hired**: fatigue, hours, pay lateness, housing and injuries feed a morale band and a resignation-risk band, each with a plain reason, so retention is a decision and not a surprise.
- **Pay on time, every time**: payroll settles before its deadline, wages and covered-hand workers' comp premiums post as separate lines, a partial payment stays visible with its remainder, and nothing is charged twice.
- **Cover the emergency honestly**: an on-call reserve with a bond shows what it covers, what an uncovered night loses, and what the bond costs to keep.
- **Learn the shape of the season**: a season recap that compares a thin crew with a timely crew and says what the timing was worth.

## Where it appears

- **Guided Farm:** a People desk with a **Season strip** (peak bands for planting and harvest, today's marker, crew headcount against demand), a **Hire market** drawer of candidate cards, **Ramp cards** per new hire, a **Crew morale** panel, a **Payroll** card with a deadline ring, an **Emergency cover** card, suggestion cards, journal and inbox.
- **Manual:** the labour tool group - `hire_worker`, `set_worker_schedule`, `pay_payroll`, `set_labour_reserve`, `resolve_night_emergency` - as schema-driven forms with candidate and worker pickers instead of free-text ids. Brief here.
- **AI cockpit:** a labour job view listing each hire, schedule, reserve and payroll call, the state deltas, and any rejected call with its code. Brief here.

## Core loop

1. **Notice** the Season strip: the next peak band, crew headcount against peak demand, ramp days remaining on recent hires, and the payroll deadline countdown.
2. **Choose** one move: hire a candidate, schedule or rest an existing worker, set the on-call reserve, or pay payroll.
3. **Confirm** after a preview that names the wage, any surge multiplier, the ramp length and first productive day, the comp premium, and your cash afterwards.
4. **See** the result: a journal line in plain language, the crew row updating, the cash delta, and an inbox entry with a link back to the worker.
5. **Plan** the next beat - mark the next hire date or the payroll date on the plan queue, or leave a standing duty for the peak week.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the hire market | People desk > Hire market | Week/phase (automatic) | Candidate cards with role, skill, reliability, wage ask, certifications, shift, and a surge badge in peak weeks |
| Hire a worker | Hire market > candidate card | Candidate, shift, start date | Debits hiring cost and the first wage accrual, adds the worker with a ramp chip |
| Schedule a worker | Crew row > Schedule | Worker, hours, standing duty | Sets the week's hours and duties; the capacity bar updates with the reason for any reserve hours |
| Rest a worker | Crew row > Rest | Worker, day | Lowers fatigue, may reduce capacity that day |
| Set on-call reserve | Emergency cover card | On-call head count, bond | Reserves named workers and posts the bond; the card shows covered and uncovered loss |
| Resolve an emergency | Emergency card > Resolve | Emergency kind, workers | Charges hours and wage, draws on the bond, posts the loss or the cover |
| Pay payroll | Payroll card | Amount (full or partial) | Settles owed wages and comp premiums before the deadline, or preserves the remainder |
| Review performance | Crew row > Performance | Worker | Skill, reliability, fatigue, morale band, resignation-risk band, and the reasons behind each |

- **Hire preview controls:** candidate is a card picker listing skill, reliability and wage; shift is a select; start date is a day picker defaulted to tomorrow and bounded inside the hiring window; the wage is read-only with the surge multiplier applied as a separate line, and the estimated first-week cost updates as the shift changes.
- **Payroll controls:** the amount is a bounded number defaulted to the full balance with a stepper; "pay part" shows the remainder live; wages and comp premium are separate labelled lines that cannot be edited individually.
- **Reserve controls:** on-call head count is a bounded stepper capped by the crew, and the bond is a bounded dollar field with the cost and coverage updating together.

## Screens and panels

- **Season strip (always visible on the People desk):** four phase bands with peak markers for planting and harvest, a today marker, a headcount line against expected demand, and the payroll deadline as a small ring at the end.
- **Candidate card:** name, role, skill as a labeled band with a number, reliability band, wage ask per day, certifications, shift preference, and a surge tag on the price when the week is peak.
- **Ramp card:** "Onboarding - 8 of 14 days. Fully capable on Mar 22." with a progress bar and a link to the task planner that is using the ramp.
- **Crew morale panel:** one row per worker with fatigue hours, this week's hours, pay status, housing, injury state, a morale band chip and a resignation-risk band chip; expanding a row lists the contributing reasons.
- **Payroll card:** amount owed, cash on hand, days to deadline, the comp premium separated from wages, a partial-payment field, and one primary "Pay" button.
- **Emergency cover card:** on-call head count, bond balance, the published emergency kinds with their hours and wage, and the covered versus uncovered loss range.
- **Season recap:** crew size over time, hires and quits, payroll and premiums paid, penalties avoided or paid, and a plain comparison of the thin versus timely path.
- **Empty state:** "No crew yet. Hiring opens with your first worker; a 60-day ramp starts on day one."

## Feedback and consequences

- **Before commitment:** the hire preview shows wage per day, surge multiplier when active, estimated first-week cost, ramp length and first productive day; the payroll preview shows wages, comp premium, total and cash afterwards; the reserve preview shows the bond and what it does and does not cover.
- **After commitment:** journal lines such as "Hired Maya Ruiz - skill 2, 14-day ramp, $38/day plus 1.2x peak premium"; "Payroll paid: $2,140 wages, $190 comp premium"; inbox entries link back to the worker or the payroll obligation.
- **Warnings:** payroll due in two days and short by an amount; a worker at high resignation risk with the top reason; fatigue above the rest threshold; a peak starting in five days with crew below demand.
- **Never hide:** a surge multiplier, the comp premium inside a payroll total, the covered versus uncovered part of an emergency loss, or the fact that a ramp means reduced output rather than absence.

- **In-dialog receipt:** a hire, payroll payment or reserve change ends with a receipt: the worker and ramp date, or wages, premium and remainder, or the bond and what it covers - with `Do another`; the crew row and deadline ring update on the same screen.
- **Deal before commitment:** the hire preview and payroll preview each hold the current state (headcount vs demand, cash on hand, days to deadline) next to the new choice, and the deal - wage with surge, first-week cost, ramp completion day, cash after - in one block before confirm.

## Progression and unlocks

- **New player:** the owner alone, then one seasonal hire with a visible ramp; payroll is a single weekly obligation.
- **Mid game:** scheduling and standing duties, on-call reserve, morale and resignation reasons, a foreman who can keep the queue moving.
- **Later:** multiple crews with different shifts, peak-season specialties, contract work, and a year-over-year hiring plan that the recap can compare.

## Failure and recovery

- "Payroll is due in 1 day and you have $1,800 of $2,410. Pay part now or sell something first." -> a partial-payment action and a link to holdings.
- "This hire costs 1.4x the base wage - it is peak week. Wait two days or hire now." -> both options with the price difference.
- "Maya has resigned. $420 in accrued wages is still payable this week." -> the payroll card keeps the obligation.
- "No on-call worker was available. The emergency went uncovered; loss $650 was posted." -> the card explains what a reserve would have changed.
- "The ramp shows 6 days remaining and completes on Apr 2." -> no dead remaining-days readout without a completion path.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Standing duties appear as rows the player can assign: cutting, care, hauling; the crew panel shows who is assigned, hours used, and what was skipped and why.
- A foreman, once promoted, can keep routine scheduling moving; the desk shows what the foreman decided and what it escalated to the player.
- The Night pass is where pay ageing, quit rolls and injury timing happen; the player sees the morning after as a notice with a cause, never as silent numbers.

## Accessibility and comfort

- Full keyboard path: People desk -> Season strip -> Hire market -> candidate card -> preview dialog -> confirm; focus is trapped in dialogs and restored on close.
- No color-only status: peak, surge, fatigue, morale and resignation risk each carry an icon and a word.
- Units and tabular figures everywhere: "$38/day", "8 of 14 ramp days", "$2,410 due in 3 days".
- The Season strip and morale history have text summaries and a table toggle.
- Reduced motion stops the strip and count-up animation; the settled numbers appear immediately.
- 8th-grade copy; "ramp", "surge", "premium", "bond" and "resignation risk" are explained on first use.
- 360 px: the Season strip, candidate cards and payroll card stack to one column with no horizontal overflow, the strip's phase bands wrapping rather than scrolling sideways; 44 px targets on Hire, Pay and the stepper; axe has no serious/critical violations on the People desk and with the hire preview open; each band chip's accessible name includes the word it shows ("morale: steady", not a colour).

## Player mental model and learnability

- **Prerequisites:** work takes people and time; workers are paid whether or not the work is finished; a new worker is not instantly as productive as an experienced one.
- **Likely misconception:** that a hire is productive on day one, and that more workers always means more output. The ramp card and the capacity bar must show "hired" and "ready" as different states, and the crew row must show why capacity is capped by fatigue or skill.
- **First success:** hire one worker before a small peak and watch the ramp complete into a scheduled shift that the queue actually uses.
- **Teaching order:** payroll as a weekly fact, then hiring and the ramp, then scheduling and rest, then morale and resignation reasons, then the emergency reserve, then year-over-year planning.
- **Safe practice:** practice mode with a forgiving payroll; hiring has a full preview and can be cancelled before confirm; the reserve can be unset before an emergency night.

## Usability risks

- **Peak surge pricing is discovered after hiring** - prevention: the surge multiplier and its expiry are on the candidate card and in the preview; recovery: a "wait until off-peak" comparison in the same dialog.
- **The ramp is read as sick leave** - prevention: the ramp card says "works at reduced capacity until Mar 22", not "unavailable"; recovery: the task planner shows the reduced output it is planning with.
- **A payroll penalty appears without a cause** - prevention: the payroll card shows the deadline, the shortfall and the penalty rule before the night runs; recovery: a receipt line that separates wages, premium and penalty.
- **A wage estimate is trusted as the settled payroll** - prevention: estimates are visually distinct and labeled "estimate", with the settled total only on the receipt; recovery: the receipt reconciles to the ledger line.
- **A candidate shown as available cannot actually be hired** (no slot, no cash) - prevention: the card shows the slot and cash check and disables Hire with the reason in text; recovery: the reason links to the fix (free a slot, sell a lot).
- **"No resignation date" is read as "no risk"** - prevention: the risk band and reasons stay visible when no date is published; recovery: the performance panel lists what raises the band.
- **The payroll ring reads full when the amount is overdue** - prevention: overdue is a separate worded state, not just a redder ring; recovery: the card shows the penalty rule and a partial-payment path.

## Emotional experience and pacing

- **Before:** responsible ownership - these are people, and the season is about to get busy.
- **During:** watchful attention, with a satisfying sense of anticipation as the peak band approaches and the crew fills.
- **After:** relief when payroll posts clean and the peak is covered; a small sting when someone resigns, softened by a clear reason.
- **Peak and ending:** the peak is the first fully-staffed peak day that clears its queue; the ending is the season recap that shows what good timing was worth. Remove grind and guilt: no repeated unchanging chore should be needed more than it teaches, and no penalty should arrive without a warning and a reason.

## Juice and feedback moments

- **Hire confirmed** (level 2): the candidate card folds into the crew row and a ramp chip appears with its first day count; reduced motion: the row updates with a static chip; sound: a short welcoming note, opt-in.
- **Payroll settled** (level 3 at a milestone, level 2 otherwise): each pay line settles in order and the deadline ring empties to a calm check; reduced motion: final lines and a static check; sound: a soft ledger click, opt-in.
- **Peak covered** (level 3): the peak band on the Season strip fills with crew chips and the coverage bar settles full; reduced motion: final bar and count; sound: a warm short chime, opt-in.
- **Resignation notice** (level 2): an amber card with the worker, the reason and the wages still owed; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Do students understand an onboarding ramp as reduced output rather than absence, or does it need a different metaphor (a trainee shadowing, a slower line)?
- Is peak surge pricing a fair lesson in market timing, or does it teach waiting as the always-correct move?
- Should the seven-day payroll deadline be visible as a countdown from the first day of the obligation, or only when it gets close?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Season strip shows the next peak and crew headcount against demand before any hire.
- [ ] A hire preview states wage, surge multiplier when active, ramp length, first productive day and cash afterwards.
- [ ] A ramp shows days remaining and a completion date, and the task planner visibly uses it.
- [ ] The payroll card shows amount owed, cash on hand, days to deadline, and the consequence of paying late.
- [ ] Wages and workers' comp premiums are separate lines on the payroll preview and receipt.
- [ ] A resignation names the reason and the accrued wages that remain payable.
- [ ] The emergency card separates covered from uncovered loss and shows the bond.
- [ ] Morale and resignation risk show a band, a text label and the contributing reasons.
- [ ] Each stage (market, hire, onboarding, retention, payroll, emergency) has a player-facing surface with an enabling action.
- [ ] No raw tool name, JSON or worker id appears on the People desk; candidates and workers read by name and role.
- [ ] Shift, start date, payroll amount and bond are bounded, unit-labelled and defaulted; the wage is read-only with the surge as a separate line.
- [ ] Each preview shows the current state (headcount vs demand, cash, days to deadline) beside the choice, and the deal - wage, surge, first-week cost, ramp day, cash after - before commitment.
- [ ] Hire, payroll and reserve actions end in an in-dialog receipt with `Do another`, and the crew row updates on the same screen.
- [ ] An unavailable candidate is disabled with a written reason; "no date estimate" never reads as "no risk".
- [ ] The desk and hire preview render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a peak-week hire shows the surge multiplier in both the preview and the receipt, and a partial payroll payment keeps the remainder on the card.

## Core dependencies (out of scope)

- Surge multipliers, ramp length, morale thresholds, resignation rolls, comp premium math and penalty amounts are engine calibration; the UI displays the engine's numbers and never recomputes them.
- Whether a public Night caller actually triggers the emergency resolver is an engine question; the UX shows the published outcome and an honest "no live trigger" note if the engine cannot produce one.
- If the engine does not publish a projected resignation date, the card shows the band and "no date estimate" rather than inventing one.
- Payroll obligations, bond accounting and the seven-day deadline are engine authority; the UI shows their state, not its own arithmetic.
