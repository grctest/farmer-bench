# Adaptive strategy-switching farmer (uncertainty-driven pivots) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/15-adaptive-strategy-switching-farmer.md`. Focus: the Guided Farm experience of changing strategy mid-season - adding, scaling or exiting an enterprise - without losing what already works.

## Player fantasy

You are the strategist. You made a plan in spring, and by midsummer the evidence says it is wrong. You want the courage to pivot before the season is lost, the discipline to keep the parts that still work, and a farm that tells you honestly what a switch cost. The fantasy is not mastering one tech tree - it is reading the farm and re-deciding.

## Goals

- **Plan and monitor**: record the season plan, then read variance against it - not against a vague memory.
- **Detect a trigger**: a weather, market, program or loss signal with a confidence, a window and an enabling action.
- **Add an enterprise**: bring in bees, poultry or livestock and see the new domain actually tick.
- **Acquire capacity**: lease or buy land, hire hands, buy a machine, and see them enter the same day's work.
- **Exit or re-scope**: terminate a crop, enterprise, lease or worker with sunk costs, obligations and stranded inventory shown first.
- **Carry over**: paused orders keep their place, resume on conditions, or cancel with an honest cost.
- **Compare the year**: plan variance, mixed-domain NAV and a second pivot path through day 365.

## Where it appears

- **Guided Farm:** a Strategy desk on the farmstead map with a plan card, a signal feed, a pivot planner (Add, Scale, Exit), a "what stays alive" list, a carry-over queue and a year comparison; suggestion cards tied to open windows; journal and inbox lines for every pivot stage.
- **Manual:** the farm-plan, lease, labor, machinery and enterprise tool groups - record a plan, read variance, add or exit an enterprise, set resume conditions - with entity pickers instead of free-text ids; brief here.
- **AI cockpit:** a strategy view showing plan amendments, each pivot call, the domain changes it caused, and every rejected call with its code; brief here.

## Core loop

1. **Notice** a variance line, a signal card or a stalled order - something in the season no longer matches the plan.
2. **Choose** a pivot mode: add an enterprise, acquire capacity, or exit and re-scope.
3. **Confirm** the pivot preview: one-time cost, recurring cost, what is preserved, what is stranded, which domains change and what the next tick will run.
4. **See** the pivot settle: domain chips change, cash and NAV post, orders pause or resume, and the plan records an amendment.
5. **Plan** the next check: re-baseline the plan, set resume conditions, or compare the year.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Record a plan | Strategy desk > Plan card | Goal, enterprises, budget | Saves a baseline the variance reads against |
| Read variance | Plan card > Variance | - | Actual versus planned by line, with a date |
| Read signals | Signal feed | - | Weather, market, program and loss cards with confidence and window |
| Add an enterprise | Pivot planner > Add | Enterprise, scale | Registers the domain; the next tick simulates it |
| Acquire capacity | Pivot planner > Scale | Lease, land, worker, machine | Adds the resource to the same run's scheduler |
| Exit an enterprise | Pivot planner > Exit | Enterprise, target | Terminates or retires it after a checklist |
| Set resume conditions | Carry-over queue | Order, condition | Paused work waits for the named condition |
| Resume an order | Carry-over queue | Order | Revalidates window, resources and conditions |
| Advance a day | Day control | - | Runs the tick and shows what each domain did |

- Enterprise, lease, worker and machine fields are pickers showing what the farm already has with the cost beside the name ("Hive yard lease - $1,800/yr - 3 yrs left"), never typed ids; the plan budget and pivot scale are bounded numbers with a $ or head unit chip and a default from the current plan, and the resume-condition builder is a named condition picker (rainfall, cash, price, window) with a bounded threshold rather than free text.

## Screens and panels

- **Plan card:** the season goal, the baseline lines, and variance as "plan $48,000 / actual $41,200 / -$6,800" with a reason chip.
- **Signal feed:** one card per signal with source, confidence (low, medium, high), the window it stays open, and a "what this would change" action.
- **Pivot preview dialog:** a two-column before/after - domains, cash, NAV, active work orders, obligations - plus "preserved" and "at risk" lists.
- **Exit checklist:** inventory to sell or store, animals to move, contracts still binding, work orders to cancel, leases still due, and the sunk cost.
- **Carry-over queue:** each paused order with its reason, conditions, age and the resume or cancel action.
- **Year comparison:** opening and closing NAV, variance by line, the pivots made and what each cost.
- **Empty state:** "No plan yet. Recording one makes every later pivot comparable; you can still farm without it."

## Feedback and consequences

- **Before commitment:** the switch cost (one-time and recurring), domains added or removed, work orders affected, obligations that survive the exit, and a 30-day estimate of the new enterprise's contribution.
- **After commitment:** domain chips change state, cash and NAV post, the plan logs an amendment, and the journal names what ran and what paused.
- **Warnings:** a lease still due after exit, animals that must be sold first, stranded inventory, a paused order that will not auto-resume, a pivot that exceeds cash.
- **Never hide:** sunk costs, continuing obligations, or that a projected contribution is an estimate.
- **Always distinguish:** the plan record from the actual farm state - a changed plan is not proof that the new enterprise ran.
- **In-dialog receipt:** the pivot dialog ends on a receipt stage - the domains changed, cash and NAV posted, work orders paused or resumed, the plan amendment - with "Set resume conditions" or "Compare the year", instead of closing to a toast.
- **Deal visible before commitment:** the pivot preview shows one-time cost, recurring cost, preserved and at-risk lists, and the 30-day cash estimate (labelled estimate) in the same two columns the receipt will repeat, before Confirm.

## Progression and unlocks

- **New player:** one enterprise and the plan card.
- **First pivot:** a second enterprise added when a signal says so.
- **Mid game:** capacity acquisition and the carry-over queue.
- **Late game:** an exit with obligations, a second pivot, and a year comparison.
- **Complexity grows by pivot count, not by new systems:** the same planner handles add, scale and exit.

## Failure and recovery

- "This pivot would strand 40 tons of forage with no buyer. Sell or store it first." -> inventory checklist.
- "The lease on this parcel still has 3 years; exiting leaves the rent due." -> obligation list in the preview.
- "Paused orders will not auto-resume. Set resume conditions or resume them now." -> carry-over queue.
- "This enterprise was retired, but linked inventory and contracts remain. Review the exit checklist." -> persistent card.
- "Not enough cash for the hire and the lease in the same week. Short by $2,300." -> stage the pivots.
- Every refusal stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Hiring and firing are pivots of their own: the crew strip shows hours, wages and qualification before and after.
- Paused work after a switch is visible with a reason; operator pauses never auto-resume.
- Automation and standing rules survive a pivot unless the domain they belong to is removed - the exit checklist says which rules will stop.
- Night automations for an exited enterprise appear in the carry-over queue before they disappear.

## Accessibility and comfort

- The before/after preview has a text diff for screen readers, not only two columns.
- No color-only domain state: added, removed and unchanged carry words and symbols.
- Money always carries a unit and tabular figures; dates are full dates.
- The signal confidence is a word plus a short reason, not a gauge alone.
- Reduced motion removes the domain-chip transition; the final set appears at once.
- 8th-grade jargon: "variance", "sunk cost", "re-baseline" and "carry-over" are explained on first use.
- Keyboard path: Strategy desk -> pivot planner -> mode -> preview -> Confirm, with Escape closing the preview and focus returning to the planner tab; the carry-over queue is navigable by arrow keys.
- At 360 px the before/after preview collapses to a single sequential diff (before line, after line, delta) with no horizontal overflow; every planner control is a 44 px target, and the desk is axe-clean (no serious/critical violations) with the pivot mode tabs' accessible names matching their visible labels.

## Player mental model and learnability

- **Prerequisites:** the student knows a farm is a set of enterprises and that changing course costs money and time.
- **Likely misconception:** that a pivot is free and the old enterprise simply stops. The exit checklist and the preview's "still due" lines correct that: switching has a cost and leftovers.
- **First success:** adding a second enterprise and seeing it tick on the next day.
- **Teaching order:** read a signal, add an enterprise, acquire capacity, carry over a paused order, exit something, compare the year.
- **Safe practice:** practice mode; every pivot is previewed and reversible before confirm, and the first exit is small.

## Usability risks

- **A pivot is assumed to stop old costs** - prevention: the preview lists continuing obligations and the next 30-day cash curve; recovery: the exit checklist reopens.
- **A stalled order is blamed on the new enterprise** - prevention: the carry-over queue names the cause (window, resource, condition); recovery: resume or cancel with the reason.
- **The plan record is mistaken for the actual state** - prevention: the plan card always shows variance beside the record and labels it "plan"; recovery: the farm board is the source of truth.
- **Trust risk - plan variance is read as realized profit** - prevention: variance is labelled against the plan, and NAV is shown separately; recovery: the year comparison reconciles both.
- **A pivot mode is disabled with an invisible reason** - prevention: a greyed Exit tab shows "No enterprise to exit yet" or "Active work orders must finish first" on its face; recovery: the checklist names the blocking items.
- **The 30-day contribution estimate is read as guaranteed** - prevention: it is labelled "estimate - not a promise" and shown beside the recurring cost it must beat; recovery: the year comparison shows what actually ran.

## Emotional experience and pacing

- **Before:** uncertainty and a little pride in the original plan.
- **During:** the tension of committing to a switch while the season keeps running.
- **After:** relief if the pivot pays, a lesson if it does not.
- **Peak and ending:** the peak is the pivot that pays off before the window closes; the ending is the year comparison. Remove sunk-cost shame: the preview makes the decision informed, and the report never scolds.

## Juice and feedback moments

- **Pivot confirmed** (level 2): the domain chips change and the plan card stamps an amendment; reduced motion: final chips; sound: one decisive click, opt-in.
- **New enterprise's first tick** (level 2): its lane produces its first line and the cash moves once; reduced motion: final line; sound: a short warm note, opt-in.
- **Exit settled** (level 2): the enterprise card closes and the obligation lines that remain stay visible; reduced motion: static; sound: one low note, opt-in.
- **Year comparison** (level 3): the plan and actual columns settle, then NAV; reduced motion: final table; sound: quiet page turn, opt-in.

## Open questions

- How many pivots per season before the farm becomes unreadable?
- Should the game suggest a pivot when a signal is strong, or always wait for the player?
- Is the plan record a teaching tool or a distraction for a first-season student?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A pivot preview shows one-time cost, recurring cost, preserved assets and stranded assets.
- [ ] An exit lists leftover inventory, contracts, work orders and obligations before confirm.
- [ ] A paused order after a pivot shows a cause and a resume or cancel path.
- [ ] A newly added enterprise visibly runs on the next tick.
- [ ] The plan record is labelled as a plan and never presented as actual state.
- [ ] Mixed-domain NAV counts every enterprise's assets once.
- [ ] Any projection the engine cannot publish shows "unavailable", never a guess.
- [ ] No raw tool name, JSON or enterprise/lease id appears on the desk; entity pickers show human names with their costs.
- [ ] Pivot scale, budget and resume thresholds are bounded, unit-labelled and defaulted; the 30-day contribution is labelled an estimate.
- [ ] The pivot preview shows current state (plan versus actual, domains live) next to the choice, and the deal - costs, preserved, stranded - before commitment.
- [ ] The pivot ends in an in-dialog receipt with the plan amendment, and the Strategy desk is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: an exit preview listing continuing obligations, and a paused order showing its cause and resume path.

## Core dependencies (out of scope)

- Active-domain registration, system ordering and canonical tick order are engine rules; the UI shows which domains are live.
- Scheduler capacity, work-order binding, carry-over and resume decisions are engine authority; the UI explains them.
- Lease, labor, land and enterprise lifecycle terms are engine and catalog rules; the UI displays obligations and costs.
- Plan variance, NAV and terminal scoring are engine authority; the UI reconciles plan and actual without recomputing profit.
