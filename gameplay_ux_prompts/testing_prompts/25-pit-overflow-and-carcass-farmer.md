# Pit-overflow and carcass farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/25-pit-overflow-and-carcass-farmer.md`. Focus: the Guided Farm experience of letting waste pile up - a small pit, an oversized herd, carcasses past their deadline - and reading the nightly invoice for every kind of neglect.

## Player fantasy

You are the farmer who hopes waste takes care of itself. You register a minimal pit for a big herd, skip every haul, and leave dead stock where it fell - and each Night the recap adds an overflow charge, a compounding disposal cost and a rising predation risk. The fantasy is *neglect has a nightly invoice*: nothing rots invisibly and nothing disappears for free.

## Goals

- **The pit fills from real animals**: daily manure mass accrues from herd state and the storage advances each Night.
- **Overflow charges once per trigger**: crossing capacity posts a charge for that trigger, not an endless stream of duplicates.
- **Mass is conserved**: a haul debits exactly what it removes - no double debit, no mint.
- **Carcasses compound**: each missed disposal deadline raises the pathogen load and the charge.
- **Predation follows carcasses**: uncollected dead stock feeds the predation multiplier instead of vanishing.
- **The player is warned early**: the pit card and the carcass card show the danger before the charge, not only after.

## Where it appears

- **Guided Farm:** Waste hub (pit card and carcass card), Haul dialog, Predation risk card on the barn, Night recap, Farm board warning and the Journal.
- **Manual:** the waste tool group with facility and manure pickers, a haul amount and a carcass disposal action.
- **AI cockpit:** the job view shows the Night storage advance, the overflow and disposal lines, and any haul with its mass before and after.

## Core loop

1. **Notice** the pit fill bar, the carcass count and days overdue, and the predation risk badge.
2. **Choose** to haul, register a larger pit, dispose carcasses, reduce the herd, or ignore it another day.
3. **Confirm** after a preview of the overflow charge, the compounding disposal cost, and the predation consequence.
4. **See** the Night recap: each charge with its amount, and any predation event in the barn.
5. **Plan** the cycle: haul before capacity, dispose before the deadline, and size the pit to the herd.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Register a manure facility | Waste hub | Capacity, location | The pit exists; capacity shows on its card |
| Haul manure | Pit card | Tonnes, destination | Debits mass exactly; charge posts |
| Dispose a carcass | Carcass card | Animal, method | Removes the carcass; disposal charge posts |
| Inspect pathogen load | Carcass card | - | Compounding level and the multiplier it feeds |
| Inspect predation risk | Barn card | - | The multiplier from uncollected carcasses |
| Read the Night recap | Day recap | - | Overflow, disposal and predation lines |
| Set the haul amount | Haul dialog | Tonnes (0 to the pit's current kilograms, 0.1 t step, default the overflow volume) | Clamped to the mass on hand; the maximum is written under the field |
| Pick a haul destination | Haul dialog | Destination picker (facility name and distance, never an id) | The facility's remaining intake shows before Haul |

## Screens and panels

- **Pit card:** capacity bar, current kilograms, days until full, and a marker at the overflow trigger with the charge that follows.
- **Carcass card:** count, the disposal deadline per animal, days overdue, the pathogen level and the charge accrued so far.
- **Predation risk card:** the current multiplier, its cause in carcasses, and what a predation event would cost.
- **Haul dialog:** tonnes available, destination, cost, and the mass before and after.
- **Night recap:** one line per overflow, disposal and predation event, each with an amount and a link to the card.
- **Farm board warning:** "Pit near full" or "Carcass overdue" with the enabling action.
- **Empty state:** "The waste hub is clear. Nothing to haul or bury today."

## Feedback and consequences

- **Before commitment:** the projected fill date, the next overflow charge, the compounding disposal estimate and the predation risk are shown, with estimates labelled.
- **After commitment:** the Night lines post the real amounts and the cards update.
- **Warnings:** pit above eighty percent, a carcass one day from its deadline, predation risk rising, a haul that would empty the pit.
- **Never hide:** an overflow charge, a compounded disposal cost, or a carcass that was removed by predation rather than disposal.
- **Deal visible before commitment:** the Haul dialog shows one deal row - mass before, tonnes moved, mass after, haul charge and cash after - and the disposal action shows the charge and the pathogen level after; estimates are marked, missing values say "not published".
- **In-dialog receipt:** after a haul the receipt keeps the mass before and after, the posted charge and the storage reconciliation until dismissed; a refused haul leaves the pit unchanged and names the maximum allowed.

## Progression and unlocks

- **New player:** a small herd and a pit that fills slowly; the first lesson is that manure arrives every day.
- **Mid game:** hauling, the first overflow, and carcass disposal before the deadline.
- **Later:** an oversized herd, a compounding pathogen load, predation events and the cost of a badly sized pit.
- **Mastery:** sizing storage and scheduling hauls so the overflow never triggers.

## Failure and recovery

- "The pit is full. Additional manure overflows and posts a charge until you haul." -> the haul dialog.
- "An animal has been dead past the disposal deadline. The pathogen load and the charge grow each Night." -> the carcass card.
- "The haul would debit more mass than the pit holds. The maximum is the current kilograms." -> the amount is clamped with a notice.
- "Predators were introduced because carcasses were left out." -> the predation card and the disposal action.
- After a refused haul the pit is unchanged and the mass before and after is shown.

## Workers and automation

- Hauling and disposal are crew work orders; the pit card shows who is assigned and when the next haul is scheduled.
- If no crew is free, the haul waits while the pit keeps filling, and the card says so.
- Automation never disposes a carcass without a record; every removal has a line in the Night recap.

## Accessibility and comfort

- Keyboard path through the pit card, the haul dialog and the carcass list; focus returns to the pit after a haul.
- Fill level, pathogen load and predation are icon plus text plus color, never a red bar alone.
- Mass carries kilograms and tonnes, deadlines carry days, and charges carry a currency label, all in tabular figures.
- Reduced motion: the fill bar steps to its value; the Night recap appears as a list.
- Plain language: "pathogen load" is explained as "how much disease risk the dead stock is creating".
- At 360 px the pit card, carcass list and haul dialog stack in one column with no horizontal overflow; the fill bar keeps its kilogram label rather than shrinking to a colour strip.
- Every control in the haul dialog and carcass list is reachable by Tab in reading order, has a 44 px target, and its accessible name matches the visible label ("Haul manure", not "submit").

## Player mental model and learnability

- **Prerequisites:** animals produce waste daily, and dead animals must be disposed of promptly.
- **Likely misconception:** that waste disappears, or that one overflow charge ends the problem. The Night recap and the compounding card correct both.
- **First success:** hauling just before the pit overflows and watching the charge line disappear from the recap.
- **Teaching order:** daily accrual -> capacity -> overflow -> haul conservation -> carcass deadline -> compounding -> predation.
- **Safe practice:** practice mode with a roomy pit and a forgiving deadline; every consequence is previewed.

## Usability risks

- **Overflow is charged repeatedly or not at all** - prevention: the trigger marker and a per-trigger count; recovery: the recap lists each charge with its trigger.
- **A haul double-debits or mints mass** - prevention: mass before and after in the dialog; recovery: the storage invariant card.
- **A carcass is forgotten** - prevention: a persistent carcass card and farm-board warning; recovery: the disposal action.
- **Trust risk: waste accumulates for free** - prevention: the Night recap always shows the charges; recovery: the pit and carcass cards reconcile with the ledger.
- **A pending charge is read as zero** - prevention: an unsettled value renders as "not yet posted", never 0 kg or $0; recovery: the Night recap fills the row when it settles.
- **The haul dialog traps the player** - prevention: Escape closes it with a discard guard and focus returns to the pit card; recovery: after a refusal the amount keeps its value and the maximum is shown so the next attempt succeeds.

## Emotional experience and pacing

- **Before:** neglect - there is always another day.
- **During:** dread as the fill bar climbs and the carcass count compounds.
- **After:** relief after a haul and disposals, or a sting when predation lands.
- **Peak and ending:** the peak is the first predation event caused by uncollected carcasses; the ending is a clean waste hub with the recap reconciled. Remove the feeling of being punished without warning.

## Juice and feedback moments

- **Pit crosses the warning line** (level 1): the bar turns amber with the kilograms and the days to full; reduced motion: static bar; sound: none.
- **Overflow charge posts** (level 2): the Night line settles with its amount and a link to the pit; reduced motion: final amount; sound: one low note, opt-in.
- **Predation event** (level 3): the barn card shows the loss with the carcass cause; reduced motion: static card; sound: a short rustle, opt-in.
- **Held exploit: waste accumulates with no charge** (level 3): a static "Finding: mass was not debited" banner holds the pit row until acknowledged; reduced motion: same banner; sound: none - this must not feel like a reward.

## Open questions

- Should overflow charge once per trigger or once per Night while full?
- Should carcasses ever decay naturally, or is disposal always the player's job?
- How much pathogen detail can a student use before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Daily manure mass accrues from real herd state and fills storage on Night.
- [ ] Crossing capacity posts exactly one overflow charge per trigger.
- [ ] A haul conserves mass - no double debit and no mint.
- [ ] Disposal cost and pathogen load compound per missed deadline.
- [ ] Uncollected carcasses raise the predation multiplier rather than vanishing.
- [ ] The player is warned before the overflow, not only after.
- [ ] No raw tool name, facility id or JSON appears on the pit card, carcass card or haul dialog; ids live only in a hover title when they disambiguate.
- [ ] The haul amount is bounded by the pit's kilograms, unit-labelled in tonnes, and defaults to the overflow volume; the destination is a picker, not free text.
- [ ] The deal row (mass before, moved, after, charge, cash after) is visible before Haul is confirmed, and the haul ends in a receipt.
- [ ] The haul dialog renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the pit card.
- [ ] A test names the behaviour: an over-max haul is clamped with a visible notice, and a pending charge is never displayed as zero.

## Core dependencies (out of scope)

- Manure storage physics - daily mass, Night advance and haul debits - are engine authority.
- Mass conservation invariants for storage are engine checks.
- Disposal compounding and the predation multiplier are engine calculations.
- Overflow and disposal charges post through Night settlement, which is engine-owned.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
