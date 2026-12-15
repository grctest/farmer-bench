# Machine age and condition - gameplay UX prompt

> Adapted from `prompts/sales-prompts/50-machine-age-condition-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Take a high-hours machine that everyone else would scrap, spend a winter repairing it, and watch its value climb on your balance sheet - or discover that the repair bill was worth more than the machine.

## Goals

- Make machine value explainable: hours, age, condition, full-condition value and depreciation as separate, readable lines.
- Show that repairs improve condition and condition improves value, so the investment compounds into net worth.
- Keep the used-machine baseline stable over time so the player trusts the numbers.
- Make the repair decision a real trade-off: cost now versus value and reliability later.
- Reflect the result in the player's net-worth breakdown, not just a hidden ledger.

## Where it appears

- **Guided Farm:** a "Machine health" card in the shed; a repair suggestion ("This tractor is at 41% condition - repair or replace?"); the net-worth card's machinery line.
- **Manual:** Machinery > Machine detail > Valuation and Repair, and Finance > Net worth.
- **AI cockpit:** a valuation view showing the model's hours, condition, repair and sale reasoning.

## Core loop

1. **Notice** a machine's condition and hours on the shed card.
2. **Open** the valuation tab: hours, age estimate, condition, full-condition value, current value, depreciation.
3. **Compare** repair options: cost, condition gain, resale gain and reliability gain.
4. **Confirm** a repair and see the condition and value update.
5. **Check** the net-worth screen: the machinery bucket reflects the repaired value.
6. **Decide** to keep, work, or sell the improved machine.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View valuation | Machine detail > Valuation | - | Hours, age, condition, values, depreciation |
| Compare repairs | Machine detail > Repair | Repair option | Cost versus condition and resale gain |
| Repair | Repair dialog | Option, crew | Cash cost, condition up, value up |
| Log hours | Machine detail > Work orders | - | Hours accrue from real jobs |
| Sell machine | Machine detail > Sell | Channel | Quote from current condition |
| View net worth | Finance > Net worth | - | Machinery bucket with condition-scaled values |

- **Machine picker:** machines are chosen by name and hours from the shed list, never by a typed machine id; a machine bound to a work order stays listed and disabled with the reason written beneath it.
- **Repair form:** the repair option is a select over the available tiers with cost and condition gain on each row; the crew field defaults to the first available mechanic, and every money figure carries a dollar unit.
- **Net-worth drill-down:** the machinery line is a disclosure that expands to per-machine current values, each labelled as book value with the condition it was scaled from.

## Screens and panels

- **Valuation tab:** a stat row (engine hours, age estimate, condition %, full-condition value, current value), a depreciation line ("Age reduces value by X% per year"), and a repair history.
- **Repair compare table:** repair option, cost, condition before/after, resale before/after, net gain (or loss) and a recommendation chip.
- **Net-worth card:** cash, machinery, structures, land, livestock and investments, with the machinery line expandable to per-machine values.
- **Hours card:** hours this year, hours lifetime and a note that hours proxy age.
- **Empty state:** "No machines at this valuation yet."

## Feedback and consequences

- **Before commitment:** the repair cost and the expected value change, plus the risk of breakdown if not repaired.
- **After commitment:** journal line ("Repaired tractor #12: -$4,200, condition 41% -> 78%, value +$6,100"), updated net worth.
- **Warnings:** "This repair costs more than it adds to resale", "This machine is below 25% condition and may break down mid-job".
- **Never hide:** the depreciation applied, or that a repair improved the book but not resale (or the reverse).
- **In-dialog receipt:** after a repair the dialog keeps the result - condition before and after, cash spent, book and resale deltas - with the seal and "Repair another", rather than closing on a toast.
- **Deal visible before commitment:** the repair cost, the condition gain, the book and resale gain and cash after are shown together on the Review step, with the breakdown-risk warning when condition is low.

## Progression and unlocks

- **New player:** condition and a single repair option are introduced on the starter tractor.
- **Mid game:** hours, age depreciation and multiple repair tiers; the net-worth breakdown expands.
- **Later:** fleet planning, trade-in timing and reliability effects on work orders.
- **AI cockpit:** the valuation view unlocks after the player uses AI mode.

## Failure and recovery

- "This machine is bound to a work order and cannot be repaired until the job ends." -> "Reassign" or "Wait".
- "You cannot afford this repair." -> shows cash and the cheaper option.
- "The repair failed and condition did not improve." -> keeps the cost visible and offers a follow-up.
- All failures stay in the machine history with the cost and the outcome.

## Workers and automation

- Repair is a work order requiring a mechanic or crew; the panel shows the wait and the cost.
- AI mode: the cockpit shows whether the model repaired or replaced, with the value math it saw.

## Accessibility and comfort

- Keyboard path from shed to valuation to repair.
- Condition is a bar plus a word plus a percentage; depreciation is a signed number with a sentence.
- The repair comparison is a table with a text recommendation.
- Values are tabular with currency units.
- Reduced motion removes the wrench animation.
- Keyboard: the valuation tab, the repair table rows, the repair dialog fields and the net-worth disclosure are all reachable in order; Escape closes the dialog and returns focus to the repair row that opened it.
- At 360 px the stat row and the repair compare table stack into labelled rows with no horizontal overflow; the condition bar keeps its percentage text and the action targets are 44 px.

## Player mental model and learnability

- **Prerequisites:** the student can read a machine card (hours, age, condition %) and knows net worth sums cash, machinery, land and livestock.
- **Likely misconception:** a repair always adds its cost back in value. Condition raises book value but not always resale, so the repair table must show resale gain separately from net gain.
- **First success:** open the starter tractor's Valuation tab, repair it once and watch condition move from 41% to 78% on both the machine card and the machinery line of net worth.
- **Teaching order:** read condition and hours, read full-condition value versus current value, compare one repair, repair it, then check net worth.
- **Safe practice:** the starter tractor's first repair is cheap and guided, with the recommendation chip explaining the choice.

## Usability risks

- **Repairing a machine whose repair costs more than the resale gain** - prevention: the compare table shows net gain or loss and a "not worth it" chip; recovery: the dialog names the cheaper alternative or replace option before cash is spent.
- **Expecting net worth to jump by the repair cost** - prevention: the payoff preview shows book value up but resale value unchanged; recovery: the net-worth card expands the machinery line to explain the difference.
- **Working a machine below 25% condition** - prevention: the shed card warns "may break down mid-job"; recovery: the breakdown keeps the machine and job visible with a repair path.
- **Blocked repair on a busy machine** - prevention: the repair button is disabled with "bound to a work order"; recovery: "Reassign" or "Wait" from the card.
- **A repair cost read as a value gain** - prevention: the compare row separates "value +$6,100 (book)" from "resale +$0"; recovery: the net-worth disclosure shows the repaired book value next to the unchanged resale quote.
- **A missing condition figure read as zero** - prevention: an untested machine shows "not appraised yet" instead of a 0% bar; recovery: an "Appraise" action fills the condition and value lines before any repair is offered.

## Emotional experience and pacing

- **Before:** curiosity mixed with skepticism about whether an old tractor is worth a winter.
- **During:** focused comparison as the repair table updates cost against value.
- **After:** pride when the balance sheet climbs; honest disappointment when the repair fails or is not worth it, with the cost still visible.
- **Peak and ending:** the condition bar jumping after the repair is the peak; the net-worth card showing the new machinery line is the ending. Remove any feeling that depreciation is a mystery drop.

## Juice and feedback moments

- **Repair confirm** (level 2): the condition bar fills and the value digits roll up; reduced motion: instant bar and final value; sound: wrench clank, opt-in.
- **Repair compare hover** (level 1): the before/after resale numbers preview on the row; reduced motion: same; sound: none.
- **Depreciation line** (level 1): the annual drop animates once with a signed number and a sentence; reduced motion: static signed number; sound: none.
- **Net-worth breakdown** (level 2): the machinery bucket expands to per-machine values with the repaired machine highlighted; reduced motion: list opens without the highlight pulse; sound: none.

## Open questions

- Does a student learn more from one guided repair or from comparing three repair tiers at once?
- Should breakdowns from low condition be deterministic or chancy, and how does the UI keep either fair?
- Is "condition %" intuitive, or does it need an anchor like "tires and engine still good"?

## Acceptance criteria

- [ ] A student can see why a machine is worth what it is worth (hours, age, condition).
- [ ] Repair options show cost versus value gain before the player spends.
- [ ] A repair changes condition and value in the machine card and in net worth.
- [ ] Depreciation appears as an explained line, not a mystery drop.
- [ ] Selling uses the condition-scaled quote and posts gain/loss.
- [ ] A repair that is not worth it is marked as such.
- [ ] A blocked repair leaves the machine unchanged and explains why.
- [ ] No machine id, tool name or JSON appears on the valuation tab, the repair dialog or net worth; the machine is picked from a named list.
- [ ] Every money and percentage figure is unit-labelled, and an unappraised machine says so rather than showing zero.
- [ ] The repair dialog shows cost, condition gain, book and resale gain and cash after before the player confirms.
- [ ] The repair ends in an in-dialog receipt with "Repair another", and the net-worth line reconciles to it.
- [ ] The repair flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Depreciation rates, condition scaling and full-condition value formulas are engine values.
- Hours accrual depends on work-order recording in the machinery system.
- The machinery NAV bucket and net-worth aggregation come from the scoring/finance engines.
- Breakdown reliability modelling, if added, is engine work beyond this UX.
