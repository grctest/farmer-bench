# Deadstock versus cull - gameplay UX prompt

> Adapted from `prompts/sales-prompts/47-deadstock-versus-cull-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

A cow dies overnight. You handle it properly - dispose of her before the deadline, stay compliant - and you still get to sell the healthy cow you decided to cull. Two very different outcomes, never blurred into one.

## Goals

- Teach the difference sharply: deadstock is a cost and a compliance task; a live cull is a sale.
- Make the disposal deadline a visible countdown with consequences.
- Show compliance status changing from compliant to at-risk to overdue, with what to do.
- Never offer a sale on a dead animal, and never let a dead animal post revenue.
- Keep the cull sale path clean and separate, with its own gates.

## Where it appears

- **Guided Farm:** a mortality event card in the inbox; a Deadstock card in the Herd screen; a Disposal action; a separate Cull card for healthy animals; notices when the deadline nears.
- **Manual:** Livestock > Deadstock, and Livestock > Cull.
- **AI cockpit:** a herd-events view showing how the model handled the death, the disposal and the cull sale.

## Core loop

1. **Notice** a mortality event: animal, cause, day.
2. **Open** the deadstock card: disposal deadline countdown, compliance state, disposal options and cost.
3. **Choose** a disposal method and confirm.
4. **See** the cost posted and the compliance state return to good.
5. **Separately**, open the cull card for a healthy animal and sell it.
6. **Compare** the two inbox results: one cost, one revenue.
7. **Learn** the deadline rule for next time.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View deadstock | Herd > Deadstock | - | Animal, cause, deadline, compliance state |
| Dispose | Deadstock card | Method (compost, incinerate, render), day | Posts cost, marks disposed, clears compliance |
| Extend (if allowed) | Deadstock card | Reason | Shown only if the rules allow it, with a cost |
| View cull candidate | Herd > Cull | Animal | Live animal with quote and gates |
| Sell cull | Cull card | Animal, destination | Posts cash, removes animal |
| Attempt to sell deadstock | Deadstock card | - | Explicit refusal; no quote is produced |

- The disposal method is a radio/card group showing cost and turnaround per option (with the rendering contract's better cost when owned), and the disposal day is a picker of days the service is available - never a carcass id.
- The cull sale uses the same bounded, unit-labelled controls as any livestock sale (head count, destination picker by name and grade); the player never types a price or a carcass id, and deadstock has no price field at all.

## Screens and panels

- **Deadstock card:** animal tag and species, cause, "Dispose within 48 hours" countdown (hours remaining), compliance chip, disposal method cards with cost and turnaround, and a history of past events.
- **Compliance banner:** green "Compliant", amber "Disposal due in 12 hours", red "Overdue - a fine applies". Each state has a one-line action.
- **Cull card:** healthy animal header, cull reason, quote factors, gate chips and a sell action.
- **Two-result inbox:** a paired card showing "Deadstock: -$150 disposal" and "Cull sale: +$835" on the same day, to make the contrast memorable.
- **Empty state:** "No deadstock. All animals accounted for."

## Feedback and consequences

- **Before commitment:** disposal cost by method, the deadline and what happens if it passes; cull quote and net.
- **After commitment:** journal lines ("Disposed of #412 by rendering: -$150", "Sold cull cow #388: +$835").
- **Warnings:** "Disposal is due in 6 hours", "Overdue disposal has started a fine", "This animal is dead and cannot be sold".
- **Never hide:** the cost of disposal or the fact that deadstock cannot produce revenue.
- **In-dialog receipt:** the disposal ends on a receipt stage inside the dialog - animal, cause, method, cost posted and compliance state after - with "Done"; the cull sale ends on its own ticket with the net posted. Neither closes into a toast.
- **Deal visible before commitment:** the disposal dialog shows the method, its cost, the deadline remaining and the fine if the deadline passes in one block before Confirm; the cull dialog shows the quote and net before selling. The two blocks are never merged - one moves money out, one brings it in.

## Progression and unlocks

- **New player:** a single mortality event is introduced with a guided dispose action and no fine.
- **Mid game:** deadlines, method costs and compliance fines; the cull card appears alongside.
- **Later:** disease-control rules, mass mortality events, rendering credits and biosecurity choices.
- **AI cockpit:** the herd-events view unlocks after the player uses AI mode.

## Failure and recovery

- "This animal is dead. Deadstock cannot be sold - dispose of it by day 214, 18:00." -> button "Dispose".
- "The disposal deadline has passed. A fine of $X was posted." -> button "Dispose now" (the fine stays in the journal).
- "No disposal service is available today." -> "Schedule for tomorrow" with the deadline shown.
- Attempting a deadstock sale produces an explicit refusal card that stays in the inbox, never a silent failure.

## Workers and automation

- Disposal is a work order with a crew assignment and a cost; the crew panel shows it.
- A rendering contract, if owned, appears as a disposal method with a better cost.
- AI mode: the cockpit shows the model's disposal choice and whether it tried to sell a dead animal.

## Accessibility and comfort

- Keyboard path from the inbox card to the disposal dialog.
- The countdown is text as well as a bar ("18 hours remaining").
- Compliance states use icon + word + color.
- Costs show the sign (-$150) and are repeated in the journal.
- Reduced motion removes the alert pulse.
- Keyboard path: the inbox card, deadstock card, method group, day picker and Dispose are reachable by Tab in order; Escape closes the disposal dialog with a discard guard and returns focus to the card; the cull path keeps its own separate dialog.
- At 360 px the deadstock card stacks the countdown, compliance chip and method cards, the paired inbox card keeps cost and revenue on separate labelled lines, and there is no horizontal overflow.
- Axe reports no serious or critical violations with the disposal dialog open; the countdown has a text alternative ("18 hours remaining"), and the compliance state's accessible name is the word plus the action, not the color.

## Player mental model and learnability

- **Prerequisites:** the student owns animals and knows a dead animal cannot be sold.
- **Likely misconception:** a dead cow is just a cull with a different label. Deadstock is a disposal cost plus a deadline; a cull is a live sale with gates.
- **First success:** dispose of a dead animal before the deadline, clear the compliance chip, then sell a healthy cull separately and see the paired inbox results.
- **Teaching order:** mortality event, disposal countdown, disposal methods and cost, compliance states, the separate cull path, the contrast.
- **Safe practice:** the first mortality event is guided with no fine; attempting a deadstock sale produces an explicit refusal card rather than a failure.

## Usability risks

- **Missing the disposal deadline** - prevention: the countdown shows hours remaining on the card and in the banner; recovery: "Dispose now" with the fine explained and kept in the journal.
- **Trying to sell deadstock** - prevention: disposal is the only action offered on a dead animal; recovery: an explicit refusal card stays in the inbox, never a silent failure.
- **Confusing the two inbox results** - prevention: the paired card shows "Deadstock: -$150 disposal" and "Cull sale: +$835" side by side; recovery: each links to its own detail.
- **Assuming the fine is avoidable once overdue** - prevention: the amber warning before the deadline; recovery: the fine stays in the journal even after disposal.
- **A disposal method's cost hidden until after Confirm** - prevention: each method card shows its cost and turnaround before selection; recovery: the receipt repeats the settled cost.
- **The overdue state read as disposed** - prevention: compliance says "Overdue - a fine applies" until disposal posts; recovery: "Dispose now" clears it and the fine remains in the journal.
- **A dead animal appearing in the cull list** - prevention: the cull path filters to live animals only; recovery: the deadstock card explains where the animal went.
- **The paired card's minus and plus confused** - prevention: each line carries its sign and a word ("disposal cost", "cull sale"); recovery: each line links to its own detail.

## Emotional experience and pacing

- **Before:** a sober moment - loss on the farm.
- **During:** practical urgency with a clear countdown.
- **After:** relief when compliant; a fair sting from a fine.
- **Peak and ending:** the disposal confirm is the peak; the paired inbox card (cost versus revenue) is the ending. Remove guilt: the card is procedural, not blaming.

## Juice and feedback moments

- **Mortality event card** (level 1): the inbox card appears with animal, cause and day; reduced motion: same; sound: none.
- **Countdown** (level 1): the bar and text shrink toward the deadline; reduced motion: text only; sound: none.
- **Compliance clears** (level 2): the chip flips from amber to Compliant after disposal; reduced motion: text change; sound: none.
- **Paired results** (level 2): the two-line contrast card stacks a cost and a revenue on the same day; reduced motion: static card; sound: none.

## Open questions

- Does the paired inbox card make the contrast memorable, or is it too clever?
- Should a fine ever happen in the tutorial, or only after a warned miss?
- Is disposal cost better shown by method up front?

## Acceptance criteria

- [ ] A student can tell deadstock from a cull without reading internal codes.
- [ ] Disposal is the only action offered on a dead animal, and attempting a sale gives an explicit refusal.
- [ ] The deadline countdown and compliance state are visible at all times until disposed.
- [ ] An overdue disposal posts a fine and the card explains it.
- [ ] A healthy cull can be sold through the separate cull path and settles cash.
- [ ] The deadstock path never posts revenue in any screen or journal line.
- [ ] The two outcomes are distinguishable in the inbox at a glance.
- [ ] No raw tool name, JSON or carcass id appears on the deadstock card, banner or cull card; the animal is named by tag and species.
- [ ] The disposal method shows its cost and turnaround before selection, and the deadline and fine are visible before Confirm.
- [ ] The countdown is text as well as a bar, and the compliance state is a word plus color.
- [ ] Disposal and the cull sale each end on their own in-dialog receipt, and the cull ticket reconciles to its quote.
- [ ] A test names the no-revenue rule: no deadstock path posts a positive cash line in any screen or journal entry.

## Core dependencies (out of scope)

- Disposal deadlines, compliance penalties and method costs come from the waste/environmental system.
- Disease-control movement restrictions come from the herd-health system.
- Cull pricing and gates come from the livestock engine.
- Rendering contracts and biosecurity infrastructure depend on the building/catalog system.
