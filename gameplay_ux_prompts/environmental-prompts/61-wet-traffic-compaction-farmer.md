# Wet-traffic compaction farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/61-wet-traffic-compaction-farmer.md`. Focus: the Guided Farm experience of driving heavy implements over wet soil and living with the compaction that follows.

## Player fantasy

The rain stopped two hours ago and the field looks ready. You want to feel the grower's real dilemma - the window is short, the machine is heavy, and the soil is still holding water - and to see the invisible: how a pass today presses the soil into a hard layer that costs infiltration and yield for seasons. The satisfying move is choosing patience, or choosing the pass knowingly, and watching the field answer with numbers instead of a vague "soil damaged" toast.

## Goals

- **Make the wet pass a decision:** soil moisture and trafficability in front of every heavy operation, with the compaction cost previewed before the order is dispatched.
- **Show that compaction persists:** a field card that carries a compaction reading across days and seasons until tillage, freeze-thaw or roots relieve it - never a notice that expires by morning.
- **Connect the pass to the yield:** the compaction factor and its 0.75 floor visible on the field, and the harvest summary attributing the shortfall.
- **Make relief a real choice:** tillage, freeze-thaw and rooting each relieve a documented share, with deep ripping bound to a real work order with a cost.
- **Teach the distinction:** a wet field is not the same as a compacted field; one is today's trafficability, the other is a scar that outlasts the season.

## Where it appears

- **Guided Farm:** the Field card's Soil block (moisture, trafficability with reason, compaction with a plain word such as "firm" or "heavy"), the Operation warning on any heavy pass, the Relief card in the field plan, and the harvest summary line for compaction-attributed loss.
- **Manual:** the field-status read and the tillage, planting and haul tool forms, where every operation shows the implement weight and the compaction debit in the order preview.
- **AI cockpit:** the job view lists the operation calls with the trafficability check, the compaction before and after, the persisted value read back, and any refusal code.

## Core loop

1. **Notice** the field card after rain: the moisture number, "Too wet for heavy work" with the reason, and the compaction badge from previous passes.
2. **Choose** to wait for the window, work a drier field, or run a light pass now.
3. **Confirm** the operation with the implement weight, the compaction debit and the projected yield factor in the preview.
4. **See** the pass post: the new compaction value, the infiltration change and the journal line naming the field, the implement and the moisture at the time.
5. **Plan** relief - a tillage pass, a wait for freeze-thaw, or a cover crop with deep roots - and watch the reading come back down.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the field | Field card > Soil | Field picker | Moisture, water-filled pore space, trafficability and reason, compaction 0-1 with a plain label, infiltration, yield factor |
| Attempt a heavy pass | Operation wizard | Field, implement, order type | The trafficability gate and the compaction preview; the order is refused or dispatched with the debit shown |
| Till for relief | Field plan > Relief | Field, tillage system | The compaction relief share, fuel, residue effect and the new reading previewed |
| Rip deep | Field plan > Relief > Deep rip | Field, machine | Binds a ripping work order with hours, fuel and the expected relief, and the carryover projection |
| Plant | Operation wizard | Field, crop, seed rate | The stand factors include the current compaction yield factor |
| Harvest | Crop desk > Harvest | Field, machine | The yield reflects compaction and the summary reconciles the attributed loss |
| Review the field history | Field card > History | - | Compaction over days and seasons, with the pass or relief that moved it |

- **Control specificity:** the heavy-pass order is a field picker plus an implement picker (each machine labelled with its weight in t) and an order-type select; the pass depth is a number input with a stepper, bounded to the field's area and unit-chipped in mm.
- **Bounds, units, defaults:** the depth defaults to the last pass on that field and is whole-number only; the relief depth in cm is bounded with the tillage system's own min/max; the freeze-thaw row is a read-only day count, never an editable slider.
- **Picker over id:** the field picker speaks the field card's words (name, acres, crop, current compaction word) so no field id is ever typed; the compaction bar is display-only and cannot be dragged to a wished-for value.

## Screens and panels

- **Field card Soil block:** moisture in mm and as a % of field capacity, water-filled pore space with the 0.85 line marked where compaction uplift begins, trafficability as a pill with the engine's reason, and compaction as a bar 0-1 with a word label and the yield factor.
- **Operation warning:** a calm amber strip inside the order dialog - "This pass on wet soil will add compaction. Estimated yield factor 0.88 -> 0.83." with the estimate label and the implement weight.
- **Relief card:** three rows - tillage, freeze-thaw days ahead, rooting cover - each with the documented share, the cost and what it needs.
- **History chart:** compaction over the season with markers for each pass and each relief, so cause and effect are visible in one picture.
- **Empty state:** "No compaction recorded on this field. Heavy passes on wet soil are what create it."

## Feedback and consequences

- **Before commitment:** trafficability and its reason, the implement weight, the compaction debit, and the yield factor before and after - all labelled as estimates until the pass settles.
- **After commitment:** the settled compaction, the infiltration change, and a journal line that names the field, the implement, the moisture at the time and the direction of change.
- **Warnings:** trafficability blocked, compaction above a heavy band, and a harvest approaching with a low yield factor.
- **Never hide:** that the yield factor floors at 0.75 so the drag is bounded, that relief takes real passes or real seasons, and that a projection is not the settled value.
- **In-dialog receipt:** after the pass settles, the order dialog keeps a receipt - field, implement and its weight, moisture at the time, compaction before -> after, yield factor before -> after - until the player dismisses it, with a "Do another field" action.
- **The deal is visible before commitment:** the order preview shows the implement weight, the compaction debit and the yield-factor change in one block above Review, so the wet pass is never a surprise debit.

## Progression and unlocks

- **New player:** one field, one tractor; the first wet-day warning teaches that a pass can wait.
- **Mid game:** the compaction bar and the relief options; controlled traffic lanes appear as a way to soften the debit.
- **Later:** multi-season history, the zone view where cells infiltrate differently, and the comparison of a patient year versus a rushed one in the season recap.

## Failure and recovery

- "The field is too wet for this implement. The next workable window is in 2 days." -> The dialog offers a lighter implement or another field.
- "This pass would push compaction past the heavy band. Yield factor would drop to 0.79." -> The player can still proceed, with the warning kept in the receipt.
- "Deep ripping needs a ripper and an operator." -> The dialog links to the machine and crew.
- "No relief has been applied this season: the compaction from the spring pass is still carried." -> The history shows the pass and the relief options.
- Every refusal and every warned-but-allowed pass stays in the journal with the numbers as they stood.

## Workers and automation

- A pass is a work order: machine, operator and hours. A ripping order waits on the ripper and the operator, and the queue says what it waits on.
- Automation may schedule tillage relief in a dry window, but it never runs a heavy pass over a blocked field, and any auto-scheduled pass appears in the plan queue with its compaction preview before it runs.

## Accessibility and comfort

- Keyboard path: field card -> operation wizard -> preview -> confirm, with focus restored to the field card.
- Compaction is never colour alone: bar + word label + number. Wetness and trafficability each have an icon and text.
- Numbers carry units and tabular figures; mm, % and the 0-1 factor are consistent everywhere.
- Reduced motion: the bar snaps to its new value and the history chart does not animate its points.
- Plain copy: "water-filled pore space" is explained once as "how full the soil's pores are with water - above 85% the soil is squishy enough to smear".
- Keyboard: Tab reaches the field picker, the implement picker, the depth stepper and Review in order; Escape closes the order dialog with a discard guard when the depth changed, and focus returns to the field card.
- 360 px: the Soil block stacks its rows (moisture, trafficability pill, compaction bar) vertically with wrapped text, no horizontal overflow; the trafficability pill and the confirm button are at least 44 px tall.
- The compaction bar, the wetness icon and the trafficability pill each carry a visible text name that matches their accessible name; axe reports no serious or critical violations with the order dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows soil holds water, machines are heavy, and wet things deform.
- **Likely misconception:** "Compaction is just a bad soil type" or "the warning will clear tomorrow". The correction: compaction is a persisted number this farm wrote by driving, and only tillage, freeze-thaw or roots take it down - the bar and history make that visible.
- **First success:** seeing the compaction bar tick up after one knowingly wet pass, then tick down after a tillage relief.
- **Teaching order:** trafficability -> wait or go -> the debit -> persistence across days -> relief -> the yield line at harvest.
- **Safe practice:** practice mode with a low-value field; the warned pass is allowed and reversible in the sense that relief can follow.

## Usability risks

- **A wet field is read as a compacted field** - prevention: two separate rows with different labels and different timelines; recovery: the history shows moisture returning to normal while compaction stays.
- **The compaction warning is dismissed as noise** - prevention: the warning carries the projected yield factor, not just "wet"; recovery: the harvest summary attributes the loss back to the pass.
- **Trust risk: the yield factor is read as exact** - prevention: label the factor a modeled estimate and show the settled value only at harvest; recovery: the season recap compares the field's actual yield with the projection.
- **Relief is assumed to be free or instant** - prevention: the relief card lists fuel, hours and the wait for freeze-thaw; recovery: each relief is a work order with a receipt.
- **A blocked pass shows a disabled button with no reason** - prevention: the trafficability gate writes the reason and the next workable window on the face of the disabled Review, and offers a lighter implement or another field as enabled alternatives; recovery: the refusal is journaled with the moisture at the time.
- **The compaction preview is read as the settled scar** - prevention: the preview's factor carries an "estimate" label and a dotted underline distinct from the posted value; recovery: the pass post replaces it with the settled number and the history marks the difference.
- **A missing moisture read is read as dry soil** - prevention: an unread sensor shows "moisture not read" and blocks the heavy-pass recommendation rather than showing 0%; recovery: the field read retries and the gate stays closed until a value arrives.

## Emotional experience and pacing

- **Before:** urgency - the window is closing and the crop is waiting.
- **During:** a deliberate pause; the player weighs two honest costs instead of being blocked.
- **After:** either the calm of a dry pass or the dull weight of a knowingly smeared field, and then the plan to fix it.
- **Peak and ending:** the peak is the first relief pass dropping the bar; the ending is the harvest line that shows what the compaction cost. Remove guilt-tripping and red alarm flashes; keep it matter-of-fact.

## Juice and feedback moments

- **Compaction bar rises after a wet pass** (level 2): the bar fills to the settled value and the word label changes from "firm" to "heavy"; reduced motion: final bar with a 150 ms highlight; sound: a low, short earth thud, opt-in.
- **Relief pass completes** (level 2): the bar retreats and the history chart marks the relief; reduced motion: static chart; sound: soft tillage pass, opt-in.
- **Trafficability blocked** (level 1): a calm amber pill with the reason and the next window; reduced motion: static pill; sound: none.

## Open questions

- Is one compaction bar per field enough, or do students need the zone view to believe the persistence?
- How much does a student need to see of the water-filled pore space math before the 0.85 line feels fair rather than arbitrary?
- Should the warned-but-allowed pass require a second acknowledgement, or does that become nagging?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field card shows soil moisture, trafficability with the engine's reason, and the persisted compaction value before any operation.
- [ ] A heavy pass on wet soil previews the compaction debit and the yield-factor change, and the settled value is posted afterwards.
- [ ] Compaction persists across days and is visibly relieved by tillage, freeze-thaw or rooting - never reset by a notice expiring.
- [ ] The same compaction value is shown everywhere it is read: field card, operation preview, harvest summary.
- [ ] The yield factor is labelled an estimate until harvest and the harvest summary attributes the loss.
- [ ] A blocked pass names the next workable window or a valid alternative.
- [ ] No raw tool name, JSON or field id appears in the order dialog; the field is chosen from a picker that shows name, acres and crop.
- [ ] The pass depth is bounded, unit-labelled and defaulted; the compaction bar is never an editable control.
- [ ] The order preview shows the deal - implement weight, compaction debit, yield factor before -> after - before Review, and the receipt repeats the settled values afterwards.
- [ ] The compaction bar and trafficability pill at 360 px have no horizontal overflow, 44 px targets, and names that match their visible text; axe is clean with the dialog open.
- [ ] A test names the behaviour: a wet-soil pass previews a debit, the settled post differs from the estimate only by settlement, and the history records the pass.

## Core dependencies (out of scope)

- The compaction uplift curve, the 0.85 water-filled pore space activation, the 0.25 cap and the 0.75 yield floor are engine calibration; the UI displays them.
- Live WFPS at operation time and the zone-level infiltration modifier are engine-owned; where the engine supplies a static saturation instead, the UI must not claim a live measurement.
- Trafficability gating and tillage policy multipliers are engine authority.
- Harvest yield settlement remains engine authority.
