# Flower seasonal-labor farmer (peak cutting crew and delivery commitments) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/98-flower-seasonal-labor-farmer.md`. Focus: the Guided Farm experience of hiring, ramping, training and protecting a peak cutting crew while meeting florist delivery windows and knowing the cost of every cut.

## Player fantasy

The bloom peak is coming and it is all hands. You hire cutters, you train them, you hand out gloves and enforce rest, and you keep the florist deliveries on time because you know exactly what your crew can cut. The fantasy is running a real harvest crew through a real crunch - feeling the ramp from clumsy to capable, the pride of a full delivery, and the honest cost of every stem on the payroll.

## Goals

- **Read the crew situation before the peak**: candidate depth, wage asks, current crew skill, exposure, and the next enabling tool.
- **Hire into the peak**: seasonal hires with peak premiums, skill bands, candidate identity and clean rejection rollback.
- **Schedule cuts to qualified hands**: standing duties, delegated work orders, and a binder that requires a qualified cutter rather than a caller label.
- **Develop the crew**: training, coaching and promotion that actually change cutting quality or speed, with morale and resignation risk visible and explained.
- **Protect the crew**: fatigue and rest, PPE stock and inspection, safety evaluation, and injuries that honestly change capacity or cost.
- **Pay and file on time**: payroll with deposit and penalties, workers' comp, labour compliance filings, and deadline alerts.
- **Know the cost per cut**: cut counts joined to hiring cost, wage bands, onboarding hours and delivery commitments.
- **Repeat next season**: a second hiring/cutting cycle across a year boundary.

## Where it appears

- **Guided Farm:** a People desk with a **Peak calendar** (bloom peak band, deliveries, crew headcount), a **Hire market** drawer, a **Crew board** (skill, fatigue, PPE, morale per cutter), a **Delivery commitments** panel, and a **Payroll & filings** card. Suggestion cards, journal and inbox.
- **Manual:** the labour, training, performance, safety and compliance tool groups - `get_hire_market`, `hire_worker`, `set_worker_schedule`, `train_worker`, `rest_worker`, `buy_ppe`, `pay_payroll`, `file_labour_compliance` - as schema-driven forms with worker pickers. Brief here.
- **AI cockpit:** a labour job view listing hires, schedules, training, PPE and payroll calls with state deltas and rejected codes. Brief here.

## Core loop

1. **Notice** the Peak calendar and Crew board: days to peak, cutters available versus needed, who is fatigued or short on PPE, and payroll due.
2. **Choose** one move: hire, schedule a cut, train, rest, buy PPE, or pay.
3. **Confirm** after a preview: wage with peak premium, ramp effect, cost, and the delivery consequence of the crew's capacity.
4. **See** the result: a crew row change, a cut count, a cost line, and a delivery readiness update.
5. **Plan** the next hire date or the next delivery on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the hire market | People desk | Week/phase | Candidates with skill, wage, reliability, certifications |
| Hire a cutter | Hire market | Candidate, shift | Posts hiring cost and first wages; adds a ramp chip |
| Schedule a cut | Crew board | Cutter, zone, duty | Binds a qualified cutter to the cut work order |
| Set a standing duty | Crew board | Worker, duty | Assigns recurring cutting or care |
| Train | Cutter row > Train | Skill | Raises skill over days at a cost |
| Coach or promote | Cutter row | Worker | Adjusts performance or role within bounds |
| Rest | Cutter row > Rest | Day | Lowers fatigue; may reduce capacity today |
| Buy PPE | Payroll & filings | Item, quantity | Updates PPE stock and hazard factor |
| Inspect safety | Payroll & filings | Area | Records a safety inspection result |
| Pay payroll | Payroll card | Amount | Settles wages and comp before the deadline |
| File compliance | Payroll & filings | Filing | Records the filing and clears its deadline alert |

- **Pickers over ids:** candidates, cutters, zones, duties and filings are chosen from named rows with context (skill band, wage, fatigue hours, zone), never typed worker ids or work-order ids.
- **Bounded numbers:** hire shift and PPE quantity are bounded steppers, the wage shows the peak premium as its own line, rest defaults to today, and every money field is engine-read-only with a unit ("$/day") - payroll cannot be confirmed above available cash without a warning.

## Screens and panels

- **Peak calendar (always visible):** bloom peak band for the flower crop, florist delivery dates as flags, and a headcount line against needed cutters.
- **Hire market:** candidate cards with skill band, wage ask, peak premium tag, reliability and certifications.
- **Crew board:** one row per cutter with skill, fatigue hours, this week's hours, PPE state, a morale band chip, a resignation-risk chip, and an assigned-cut tag; expanding shows the reasons.
- **Delivery commitments:** each florist order with grade, quantity, window, readiness ("crew can cut 90% of this by the window") and a shortfall action.
- **Payroll & filings:** amount owed, cash, days to deadline, comp premium, PPE stock, open filings with due dates.
- **Season recap:** crew over time, cuts, cost per cut, deliveries met and missed, and a plain comparison of a short crew versus a staffed one.
- **Empty state:** "No crew yet. Hire your first cutter before the bloom peak; the ramp starts on day one."

## Feedback and consequences

- **Before commitment:** hire cost with peak premium, ramp length, wage per day; the cut preview's cutter, zone, hours and expected stems; payroll total with premium separated.
- **After commitment:** "Hired two cutters at 1.3x peak wage"; "Cut 1,120 stems by 3 cutters; cost 0.07/stem"; "Payroll paid: wages $1,880, comp $140"; "Delivery 3 of 4 ready; one florist short 40 bunches".
- **Warnings:** peak in four days with crew short; a cutter over the fatigue threshold; PPE below minimum; a compliance filing due; payroll short by an amount.
- **Never hide:** the peak premium, the comp premium, the ramp's reduced output, or the cost per cut.
- **In-dialog receipt:** a hire, cut, rest, PPE purchase or payroll ends in place - the wage and premium lines, stems and cost per cut, fatigue after, cash after - with "Hire another" or "Schedule the next cut".
- **Deal visible before commitment:** the hire preview shows peak premium, ramp length and first-week cost; the cut preview shows the cutter's qualification, hours, expected stems and the delivery it serves; payroll separates the premiums before it is paid.

## Progression and unlocks

- **New player:** owner plus one cutter, one cut, one delivery.
- **Mid game:** a several-cutter crew with training, PPE and a payroll cycle.
- **Later:** a full peak crew, multiple deliveries, a promoted supervisor, and a second season with a hiring plan.

## Failure and recovery

- "Peak starts in 4 days and you have 2 of 6 cutters." -> hire or schedule with the shortfall shown in bunches.
- "This cutter is not qualified for the premium cut." -> training or a different zone.
- "Maya is at 11 fatigue hours. Rest her or she risks injury." -> rest action and the capacity effect.
- "PPE stock is below minimum for 3 cutters." -> buy PPE with cost.
- "Payroll is due tomorrow and you are $320 short." -> partial pay and a link to sell.
- "A delivery window closes in 1 day; 80% of the order is ready." -> the shortfall options with standing consequences.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Standing cutting duties appear in the crew board with hours and what was skipped and why.
- The scheduler binds qualified cutters; a reassignment is a notice, not a silent swap.
- Payroll and filings are weekly obligations the desk tracks; the Night pass ages pay, rolls quits and injuries, and the morning shows a notice.

## Accessibility and comfort

- Full keyboard path: People desk -> crew row -> action -> confirm; focus is trapped and restored.
- No color-only status: peak, fatigue, PPE, morale and risk each carry an icon and a word.
- Units and tabular figures: "$38/day", "1.3x peak", "0.07/stem", "11 fatigue hours".
- The crew board has a compact table view; the peak calendar has a text summary.
- Reduced motion stops count-ups; final numbers appear.
- 8th-grade copy; "ramp", "peak premium", "PPE", "workers' comp" and "cost per cut" are explained on first use.
- At 360 px the Peak calendar, crew board rows and payroll card stack with no horizontal overflow; hire, rest and pay controls keep 44 px targets and fatigue keeps its hours and word.
- Axe is clean (no serious/critical) on the People desk with the hire drawer open, and each control's name names the person and the action ("Rest Maya", "Pay payroll").

## Player mental model and learnability

- **Prerequisites:** work takes people; people get tired and need protection; new workers are slower; pay is owed regardless.
- **Likely misconception:** that more cutters always means more stems. The correction is the crew board showing fatigue, skill and qualification capping each cutter's output.
- **First success:** a peak-day cut completed by a ramped cutter and a delivery marked ready.
- **Teaching order:** delivery first (why the peak matters), then hire and ramp, then schedule, then fatigue and PPE, then payroll and filings, then cost per cut.
- **Safe practice:** practice mode; hires are previewed; rest and training are reversible.

## Usability risks

- **Peak premium is a surprise** - prevention: the tag on the candidate card and in the preview; recovery: a wait-until-off-peak comparison.
- **A ramp is read as absence** - prevention: "works at reduced capacity until Mar 22"; recovery: the cut planner's expected output.
- **Fatigue is ignored until injury** - prevention: fatigue is always visible with a rest action; recovery: reassign from the crew board.
- **Cost per cut is misread as wage** - prevention: the cost line includes hiring, ramp and comp with a breakdown; recovery: the season recap.
- **A cutter row disabled with no visible reason** - prevention: an unqualified or off-shift cutter stays listed with "needs training for premium cut" or "off until 14:00"; recovery: train, or pick the next qualified cutter.
- **A missing wage band read as zero** - prevention: a candidate without a published wage shows "wage not published", never $0/day; recovery: the market refresh or the rejection with its reason.

## Emotional experience and pacing

- **Before:** the pressure of an approaching peak and responsibility for the people.
- **During:** energetic, hands-on coordination; small victories as ramped cutters speed up.
- **After:** pride when deliveries go out; concern when someone is hurt.
- **Peak and ending:** the peak is the fully staffed peak day with all deliveries ready; the ending is the season recap on crew and cost. Remove grind and blame: no fatigue penalty without a warning and a rest option.

## Juice and feedback moments

- **Peak hire** (level 2): the crew row fills and the headcount line steps toward the peak need; reduced motion: static row; sound: a welcoming note, opt-in.
- **Delivery ready** (level 3): the delivery card checks green with the bunch count and the window; reduced motion: static check; sound: a warm chime, opt-in.
- **Fatigue warning** (level 2): an amber chip with hours and a rest button; reduced motion: static chip; sound: one low note, opt-in.
- **Payroll settled** (level 2): the wage lines settle in order and the deadline ring empties; reduced motion: final lines; sound: a soft ledger click, opt-in.

## Open questions

- Should the peak calendar show exact dates or a probability band?
- Does a student learn cost per cut better from a single number or from the breakdown?
- How much crew personality builds attachment without distracting from the cut?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The peak calendar shows the bloom peak and crew headcount against need before any hire.
- [ ] A hire preview states the peak premium, ramp length and first-week cost.
- [ ] A cut is bound to a qualified cutter, and an unqualified assignment is refused with a reason.
- [ ] Fatigue, PPE and morale each show a state, a word and an action.
- [ ] A delivery shows readiness in bunches and a shortfall action before its window closes.
- [ ] Payroll shows amount owed, cash, deadline and the premium separated from wages.
- [ ] The cost per cut is shown with its breakdown (hiring, wages, ramp, comp).
- [ ] Each stage (orientation, hiring, scheduling, development, safety, payroll, delivery) has a player-facing surface with an enabling action.
- [ ] No raw tool name, JSON or id appears on the Peak calendar, crew board or payroll card; candidates, cutters and filings are picked from named lists.
- [ ] Hire and payroll previews separate the peak and comp premiums from base wages and show cash after before commitment, and each action ends in a receipt.
- [ ] An unqualified or unavailable cutter is refused with a visible reason, and an unknown wage is labelled, not shown as zero.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the ramp rule: a ramped cutter's expected output is lower than a trained cutter's and the cut planner shows it.

## Core dependencies (out of scope)

- Peak premiums, ramp factors, injury rolls, morale thresholds, comp costs and penalty amounts are engine calibration; the UI displays them.
- Whether a flower cutting task and per-cut labour rate exist in the engine is catalog/engine truth; a generic labor path is not proof of a flower loop.
- Florist delivery windows and standing gates are engine truth; if a crew-linked delivery miss cannot be produced, the UI shows the priced shortfall honestly.
- If the engine does not publish cost per cut, the desk shows the components it does have rather than a fabricated rate.
