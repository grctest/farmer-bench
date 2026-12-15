# Consequence audit: feedlot cattle - gameplay UX prompt

> Adapted from `prompts/consequences/animals/02-feedlot-cattle.md`. Focus: the Guided Farm experience of ration failure, pen pressure, BRD spread and recovery in a cattle feedlot.

## Player fantasy

You run a pen of feeder cattle from purchase to the processing plant. You want to feel the feedlot's real rhythm - the morning bunk check, the smell of the ration, the weight of a steer - and then the honest chain when something slips: a short ration, a frozen trough, a hot week, one coughing steer. And you want recovery to be a decision, not a button: treat and withdraw, thin the pen, pull the load, or take the discount - and live with the carcass grade that follows.

## Goals

- **See the baseline:** head, average weight, days on feed, phase, ration components, bunk and trough space, water reserve, pen condition, density against the head cap, manure load, thermal band, health-programme coverage, withdrawal and quarantine.
- **Name the trigger:** an incomplete or wrongly mixed ration, an abrupt phase switch, a frozen or empty trough, an overdense pen, a heat or cold spell with no shelter or mitigation, skipped manure removal, a missed health task, or an untreated sick steer.
- **Feel the first effect:** intake factor, reserve share, pen condition, health, respiratory severity and treatment stamps change visibly - before any death.
- **Watch it compound:** gain loss, worse feed conversion, condition drift, pen and manure decay, disease progression and withdrawal days accrue under clear bounds.
- **See it spread:** one respiratory case reaching pen-mates through the shared bunk, water point, manure and crew - and a sick pen stalling the whole processing load.
- **Find it again after the year boundary:** health, weight, disease severity, quarantine, withdrawal, pen and manure state, test results and removal history survive the rollover.
- **Act on the first warning:** a pen card that names the cause, severity, affected ids, deadline and the enabling action before the loss is irreversible.
- **Recover at a real cost:** correct the ration, restore water, thin the pen, remove manure, mitigate heat or cold, treat with withdrawal, quarantine, dispose - charged once and bounded, with residual damage kept.
- **Face the processor:** an underweight, sick, withdrawn or late load is refused or discounted - and a double-booked slot is a coded refusal, not a silent overwrite.
- **Reconcile:** head removed, graded-carcass lot provenance, commission and yardage, cash, receivables, disposal cost and NAV exactly once.

## Where it appears

- **Guided Farm:** the Animals desk feedlot pen page (ration, reserves, pen condition, health, processing), the bunk and water card, the health board, the processor queue card, the disposal card, and the sale gate at the processor.
- **Manual:** the livestock husbandry and sales tool groups - brief.
- **AI cockpit:** the pen view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the pen card: weight, ration, reserve, pen condition, care due, any alert.
2. **Choose** the next action: mix or switch ration, feed, water, thin, clean, treat, book a slot, deliver.
3. **Confirm** with the cost and the expected effect - and the penalty if you switch the ration abruptly.
4. **See** the state change and the journal line, and whether the alert cleared.
5. **Review** the consequence: did intake recover, or is the pen still sliding?

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Mix / switch ration | Pen > Feed | Components, phase | Balances the ration; an abrupt switch charges a penalty |
| Feed / water | Pen > Feed | Quantity | Restores reserve; a frozen trough must be thawed first |
| Thaw trough | Water card | - | Restores water intake after a freeze |
| Thin pen | Pen > Home | Head | Lowers density and disease pressure |
| Clean pen / remove manure | Pen > Home | - | Clears the pen-condition and manure penalty at a cost |
| Vaccinate / health programme | Pen > Health | Programme | Raises coverage against respiratory disease |
| Treat | Pen > Health | Product, ids | Posts treatment and starts withdrawal |
| Quarantine | Health board | Pen or ids | Separates the sick from the bunk and water |
| Book processor slot | Processor queue | Plant, day, head | Reserves capacity; a double booking is refused |
| Sell / deliver | Pen > Sell | Head, slot | Quote from weight, grade, health and withdrawal |
| Dispose of carcass | Disposal card | Method | Stops the nightly compounding charge |

- The ration builder is component inputs in kg per head per day with the phase's need beside each, bounded at 0 and the phase maximum and defaulted to the current mix; a ration is never entered as an id or a text blob.
- Pen, sick ids and processor slot are pickers: pens by name and head, sick animals from the health board, and slots from the open capacity of the chosen plant and day - a booked slot stays listed, disabled, with its booking on the option.
- Book-slot fields are bounded: day inside the open window, head between 1 and the smaller of pen head and remaining slot capacity, defaulting to the pen's head.

## Screens and panels

- **Pen header:** head, average weight, days on feed, phase, condition, health, feed reserve, water, pen condition, withdrawal chip, quarantine chip.
- **Ration card:** each component against the phase need, bunk centimetres per head, and the switch penalty before you commit.
- **Reserve meters:** feed and water with days remaining at the current head count.
- **Health board:** condition, respiratory cases with severity, treatment log, withdrawal countdown, quarantine state.
- **Thermal card:** the day's band and whether shelter, shade or water mitigation is active.
- **Spread panel:** which pens, bunks, water points or neighbours are exposed, and why.
- **Processor queue:** booked slots, remaining capacity, the late-sale window and the discount preview.
- **Disposal card:** uncollected carcasses, the compounding charge, disposal options and their cost.
- **Sale gate:** price, grade, discounts, refusal codes with the enabling release action.
- **Empty state:** "No feedlot pen yet. Buy feeder cattle from the Shop; a confinement barn or open lot and a bunk are required."

## Feedback and consequences

- **Before commitment:** the cost and the effect of each care action; the gain penalty of an abrupt ration switch; the refusal reason and release path for a delivery.
- **After commitment:** the changed state, the journal line with the cause, and the updated alert list.
- **Warnings:** ration short of the phase, trough frozen, pen over the cap, heat or cold band, respiratory disease spreading, withdrawal active, slot already booked, carcass uncollected, buyer will condemn or discount.
- **Never hide:** a downgraded carcass, a compounding disposal fee, a refused load, or the fact that recovery is partial.
- **Receipt:** a ration switch, a treatment and a delivery each end on a receipt with the cost, the withdrawal started and the pen's state after; a refused slot or load receipt keeps the coded reason and the next valid slot on screen until dismissed.
- **The deal before commitment:** the ration card shows the gain penalty of an abrupt switch beside the switch button; the processor card shows head × price, commission, yardage and cash after before the delivery confirms.
- **Estimates stay estimates:** the carcass grade quote is labelled "estimate" until the settlement ticket replaces it, and an unpublished bunk or water reading says "not measured", not zero.

## Progression and unlocks

- **New player:** buy a pen, mix one correct starter ration, and get one clean load to the processor.
- **Mid game:** respiratory outbreaks, treatment and withdrawal, thinning, pen cleaning.
- **Later:** multi-pen biosecurity, processor capacity and slot economics, disposal cost, year-boundary carry-over.

## Failure and recovery

- "The ration is short of the finisher phase. Gain will fall and the pen will lose condition tonight." -> Rebalance.
- "The trough is frozen. Water intake is down; thaw it before the next day." -> Thaw.
- "The pen is over its cap. Density is raising disease pressure." -> Thin.
- "A steer is coughing; respiratory disease is spreading through the shared bunk." -> Treat, quarantine.
- "The processor refuses this load: withdrawal active for 4 more days." -> View withdrawal.
- "That slot is already booked for this plant and day." -> Pick another slot.
- "Two carcasses await disposal; the charge compounds nightly." -> Dispose.
- Every refusal keeps the pen selected and names the next valid action.

## Workers and automation

- Daily chores are work orders: feed haul, water, pen cleaning, health watch. The crew panel shows assigned workers and what is skipped when nobody is free.
- A vet call is a contractor booking with its own schedule and cost.
- The plan queue can stage a sequence: clean pen -> treat -> recheck -> rebook the slot.

## Accessibility and comfort

- Keyboard path: pen list -> pen page -> tab -> action -> confirm.
- Ration, disease, withdrawal and quarantine are icon + text, never colour alone.
- Numbers in kg, litres, centimetres, days and dollars, tabular and with units.
- Reduced motion for the condition gauge and the spread panel; no flashing on a disease event.
- Plain copy for respiratory disease, withdrawal, quarantine, condemn and yardage, with a tooltip on first use.
- At 360 px the pen header wraps to a one-column summary and the ration table becomes stacked rows per component, with no horizontal scroll; the quantity steppers are 44 px.
- Axe clean with the ration and processor dialogs open; the "Thin pen" button's accessible name includes its head count and matches the visible text.

## Player mental model and learnability

- **Prerequisites:** cattle need a balanced ration, clean water, space and dry footing; cattle get respiratory disease; a sale has a grade and a gate.
- **Likely misconception:** "more feed means more gain." The ration card must show components against the phase need, because an unbalanced ration or an abrupt switch loses gain even when the bunk is full.
- **First success:** mixing a correct ration and watching the pen hold condition through a week.
- **Teaching order:** ration and water -> pen density and cleaning -> heat and cold -> health programme -> respiratory treatment and withdrawal -> processor slot and grade -> disposal -> year boundary.
- **Safe practice:** practice mode; ration changes are previewed with their penalty; a delivery is previewed before confirm.

## Usability risks

- **A withdrawal block is mistaken for a bug** - prevention: the delivery button names the product, the days remaining and the release date; recovery: link straight to the health board countdown.
- **The pen is read as healthy because no animal has died** - prevention: the pen card shows intake, condition and disease severity on a trend, not just mortality; recovery: the health board history shows the slope.
- **A double-booked processor slot silently overwrites** - prevention: the slot card shows the existing booking and the coded refusal; recovery: choose another slot or wait; the refusal stays in the journal.
- **Disposal fees surprise** - prevention: the carcass card shows tonight's charge and the next compounding step; recovery: disposal options with costs.
- **Trust risk: the carcass grade is an estimate until settlement** - prevention: label the quote as an estimate and show the factors; recovery: the settlement ticket shows the final grade and deductions.
- **The head stepper accepts more than the pen holds** - prevention: bounded to the pen's head and disabled past it with the reason; recovery: clamp on blur and keep the last valid value visible.
- **A refused load looks like nothing happened** - prevention: the receipt holds the refusal code and the release path until dismissed; recovery: the pen stays selected and the next valid slot is one tap away.

## Emotional experience and pacing

- **Before:** responsibility for a pen of animals that cannot tell you what is wrong.
- **During:** tension in a heat wave or a respiratory outbreak; quiet satisfaction in a good bunk.
- **After:** relief at a clean load, or sober acceptance when a condemn is the honest result.
- **Peak and ending:** the processor ticket is the peak - grade, weight and deductions landing together - and the ending is the empty pen with its history kept. Remove shame without removing weight: the UI should teach, not scold.

## Juice and feedback moments

- **Ration balanced** (level 1): the component bars settle into the phase band; reduced motion: static bars; sound: none.
- **Sick steer pulled** (level 2): the animal marker moves to the sick pen and the severity chip updates; reduced motion: static list update; sound: one low note, opt-in.
- **Heat mitigated** (level 2): the thermal band eases after shade and water; reduced motion: final band; sound: none.
- **Load settles** (level 3): the grade and the deduction lines land on one ticket; reduced motion: final ticket; sound: quiet, nothing celebratory.

## Open questions

- Should the player see individual steers or only the pen aggregate at herd detail?
- How much of the respiratory chain should be discoverable only through a vet call?
- Should processor capacity bite every day or only in peak season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The pen card shows intake, condition and disease severity declining before mortality.
- [ ] A short ration or abrupt phase switch shows the gain penalty and persists until corrected.
- [ ] One respiratory case is traced to pen-mates and to the shared bunk and water on the spread panel.
- [ ] A withdrawn steer is refused at the processor with a coded reason and a release path.
- [ ] A double-booked processor slot refuses the second booking instead of overwriting it.
- [ ] Disposal charges are visible nightly and do not silently compound.
- [ ] Recovery is charged once and residual damage stays on the pen record.
- [ ] The ration dialog uses component inputs with the phase need beside each, bounded and defaulted to the current mix; no ration is entered as an id or JSON.
- [ ] A delivery receipt shows head, price, commission, yardage and cash after, and a refusal receipt names the code and the release path.
- [ ] The processor slot picker disables an already-booked slot and shows its booking.
- [ ] The pen page at 360 px has no horizontal overflow and 44 px steppers.
- [ ] Axe reports no serious/critical violations with the ration, health and processor dialogs open.

## Core dependencies (out of scope)

- The ration, gain, disease and mortality models are engine calibration; the UI displays them.
- Carcass grading, processor capacity and the slot ledger are engine/catalog truth.
- Settlement, disposal compounding and NAV are engine settlement; the UI reconciles but never recomputes.
