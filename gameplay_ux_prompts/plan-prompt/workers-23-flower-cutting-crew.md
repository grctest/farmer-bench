# Flower cutting crew - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-23-flower-cutting-crew.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Dawn on the flower block: dew on the stems, buckets waiting, a crew that knows which blooms are ready. You decide whether to send hired cutters or do it yourself, keep them gloved and watered in the heat, and watch the bunches reach the cooler before the day gets away from you.

## Goals

- Make the crew a real, visible team: who is qualified, who is fresh, who is gloved, who showed up.
- Show per-cut hours and cost before the cut, and post them once afterwards.
- Give fatigue, overtime, heat and PPE understandable consequences instead of mystery penalties.
- Make hired versus owner labour an honest, comparable decision.
- Recover gracefully from no-shows, shift caps and full coolers.
- Ensure the cut actually completes the field and the bunches reach the cooler.

## Where it appears

- **Guided Farm:** Crew panel; flower field card "Cut"; cut preview dialog; pass card; cooler card; Inbox cut report; Journal; suggestion "Cut before the heat".
- **Manual:** `manage_workforce` (hire, specialty, roster, certify); cut work-order form with crew binding; PPE shop; payroll card.
- **AI cockpit:** a trace of crew choice, per-cut hours, wage posting, PPE gate, heat risk and cooler destination.

## Core loop

1. **Notice** bloom readiness, the heat forecast and cooler space.
2. **Open** the Cut preview and choose a hired cutter or owner labour.
3. **Review** per-cut hours, wage estimate, overtime, PPE status, heat risk and the daily shift cap.
4. **Confirm**; the cut books hours, completes the field and posts the wage line.
5. **See** bunches, grade, fatigue and pay; move the bunches to the cooler.
6. **Next:** rest the crew, restock PPE, or plan the next bloom window.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Hire cutter | Crew panel "Hire" | Role, specialty, wage | New worker with a persisted record |
| Assign specialty | Worker card -> Specialty | Flower cutter | Qualification badge; skill floor checked |
| Bind crew to cut | Cut preview -> Crew | Worker(s) | Estimated per-cut hours |
| Use owner labour | Cut preview -> Operator | Owner | Owner hours and cost shown |
| Buy PPE | Shop -> Inputs / PPE | Gloves and other gear | Gate clears for the crew |
| Cut flowers | Field card "Cut" | Field, crew, bloom window | Work order; bunches; wages posted |
| Move to cooler | Pass card -> Cooler | Bunches | Cold storage starts |
| Schedule rest | Crew panel -> Rest | Worker, day | Duty roster keeps them off the cut |
| Pay payroll | Payroll card "Pay" | Confirmation | Wages settle once |
| Reassign queued cut | Work order -> Reassign | Qualified worker | New crew binding |

## Screens and panels

- **Crew panel:** one card per worker with name, specialty chip, skill, a fatigue bar with text, hours today against the daily cap, PPE badges as words ("Gloves: missing"), heat status, wage and availability. Buttons: hire, assign, certify, rest.
- **Cut preview dialog:** field and bloom stage, acres, cooler space; a crew picker that marks qualification; per-cut hours and a wage estimate split into regular and overtime; an owner-labour alternative with its own cost; a PPE check; a heat advisory; expected bunches and grade range; confirm.
- **Pass card:** acres cut, stems, bunches, hours by worker, pay posted, fatigue afterwards, cooler fill.
- **Payroll card:** accrued wages, overtime, deadline, late-penalty warning and a single Pay button.
- **Cooler card:** capacity in bunches, fill level, temperature, freshness.
- **PPE panel:** required versus stocked versus assigned, per worker.
- **Cut report:** who cut what, hours, pay, grade and where the bunches went.
- **Empty states:** "No crew hired yet - hire your first cutter" with a CTA; "No blooms ready"; "Cooler full".

## Feedback and consequences

- **Before the cut:** per-cut hours, wage cost, overtime, fatigue afterwards, heat risk, PPE gate, cooler space and grade range.
- **After the cut:** bunches, grade, hours by worker, pay line and fatigue, all in the Journal.
- **Heat:** "Heat advisory: 34 C. Cut before 11:00, or provide shade and water - injury risk rises."
- **PPE:** "Gloves are required for flower cuts. Buy them in the Shop or assign a gloved cutter."
- **No-show:** "Maya did not show up. The cut was covered by owner labour; hours and pay reflect that."
- **Overtime:** "This cut pushes the crew past eight hours; overtime is paid at the published multiplier."
- **Shift cap:** "The crew has two hours left today. Split the cut or continue tomorrow."
- **Wages:** one line, posted once, never double-charged.

## Progression and unlocks

- Unlocks with the first flower planting.
- Tutorial chain: hire one cutter -> buy gloves -> cut one block -> move to the cooler.
- Later layers: a multi-worker crew, certifications, heat planning, overtime budgeting, standing duties, owner-versus-hired cost comparison, and four-cut season planning.
- Complexity grows with crew size and bloom windows, not with hidden rules.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| No crew | "No one is available. Hire a cutter, or do it yourself as owner." | Hire or owner-labour buttons |
| Unqualified | "This worker is not a flower cutter. Assign the specialty or pick another worker." | Specialty picker |
| No-show | "This worker did not show. Reassign or cover as owner; you pay only hours worked." | Reassign |
| Over shift cap | "This would exceed the daily cap by 1.5 h." | Split across days or add a cutter |
| Missing PPE | "Gloves are required." | Buy PPE or choose a gloved worker |
| Dangerous heat | "Cut now with a heat plan, or wait until evening - grade may fall." | Choose either with the trade-off shown |
| Cooler full | "Cooler full (capacity reached). Sell, cull or expand before cutting." | Sell, cull, expand |
| Cash short for wages | "Payroll is due in N days and cash is short by $X." | Sell bunches or delay with a penalty warning |
| Late payroll | "Payroll is overdue; the penalty grows daily and the crew may leave." | Pay now |
| Fatigued worker | "Fatigue is above the cutoff - this worker cannot take another cut today." | Rest or reassign |

Every message names the next valid action; no path strands a queued cut or books hours invisibly.

## Workers and automation

- Crew are working capacity only: hours, pay, fatigue, PPE and reliability are shown; home life is never simulated.
- Standing duties can keep a cutter rostered; a foreman can delegate a queued cut to a qualified hand.
- There is no robotic cutting; queued work resolves at Night with a labour report the player can read.
- The player can always inspect who did what; in AI mode the agent may plan a cut, but the irreversible confirm shows the same preview a human sees.

## Accessibility and comfort

- Fatigue and shift-cap meters show number + word ("72 - tired"), not color alone.
- PPE states read as text ("Gloves: missing").
- Units everywhere: hours, dollars per hour, stems, bunches.
- Full keyboard path through crew picker, preview and confirm; focus is trapped in the dialog.
- Heat warnings are sentences announced in a live region.
- Reduced motion stops swaying flowers; the bloom meter keeps its text.
- Worker cards have a screen-reader summary of hours, pay, fatigue and PPE.

## Acceptance criteria

- [ ] A student can hire or use owner labour, cut a flower block and move bunches to the cooler without JSON or a tool name.
- [ ] Per-cut hours and wage cost are shown before the cut and posted once after.
- [ ] Only a qualified cutter can be bound to a flower cut, and the UI explains why.
- [ ] PPE and heat gates are visible, actionable and honest about their consequences.
- [ ] No-show, shift-cap, fatigue and cooler-full failures each offer a next action.
- [ ] Hired and owner labour both show honest costs side by side.
- [ ] The crew panel shows fatigue, hours, PPE and pay for each worker.
- [ ] The flow works keyboard-only with reduced motion.

## Core dependencies (out of scope)

- Cut rate per acre, fatigue gain and recovery, the overtime multiplier, heat-injury and PPE effects, wage settlement and specialty qualification are engine rules; the UI previews them but cannot enforce them.
- Per-cut crew booking tied to a specific cut work order is a scheduler guarantee; where it is missing, the UI must show a generic labour line rather than invent hours.
- Bloom windows, bunch grade and cooler capacity are engine and catalog values.
- No-show probability and reliability scoring are engine-owned; the UI shows a risk band only if it is published.
