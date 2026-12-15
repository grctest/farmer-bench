# Flood waterlogging farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/06-flood-waterlogging-farmer.md`. Focus: the Guided Farm experience of ponded fields, blocked work, drainage relief, and the replant-or-write-off decision.

## Player fantasy

Three days of rain and the low field is a mirror. You can see the pond line from the road, you know the tile is pulling what it can, and you have one honest afternoon to decide: wait for the drainage to reopen it, replant into mud, or write the stand off and keep the seed. You want the flood card to give you the depth, the drainage rate, the crop's tolerance and the cost of each path - so the decision feels like a farmer's judgement with real numbers, not a pop-up that decides for you.

## Goals

- **See the water:** pond depth, tile capacity and trafficability per field, with the reason a field is blocked.
- **Feel the block:** prolonged rain visibly closes fields and pauses work orders, with the wait shown on the queue.
- **Watch drainage work:** tile drainage lowers the water and reopens the field, with the expected reopen day shown as an estimate.
- **Use the playbook:** flood incidents expose real response options whose effects on ponding, crop and cost are visible.
- **Choose recovery:** replant or write-off with the seed, labour, window and expected stand of each path side by side.
- **Learn the trade:** the recap compares drainage cost, replant cost and write-off loss, so the next flood decision is informed.

## Where it appears

- **Guided Farm:** the Field desk with a Water tab - pond depth card, drainage card, trafficability reason; a Flood incident card with playbook actions; the Replant or write-off dialog; the Plan queue showing blocked orders; and the season recap's flood panel.
- **Manual:** field-status, drainage and emergency work-order forms, with field pickers and pond depth in mm.
- **AI cockpit:** the field, drainage and incident calls the model made, the state changes returned, and any rejected call with its code.

## Core loop

1. **Notice** the pond: depth, days underwater, the crop's stage, and the queue of blocked work.
2. **Choose** a response: wait for drainage, start a drainage task, open the playbook, or replant or write off.
3. **Confirm** with the cost, the expected reopen or stand and the window in view.
4. **See** the water fall or the stand die, and the replant or write-off settle in the journal.
5. **Plan** the field's next crop and drainage maintenance from the recap.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read pond state | Field desk > Water | Field | Pond depth, days ponded, trafficability reason |
| Inspect drainage | Water tab > Drainage | Field | Tile capacity, drained volume, expected reopen day |
| Queue drainage work | Drainage card | Field, crew | Work order that lowers ponding when it completes |
| Open the playbook | Flood incident card | Incident | Response options with effects and costs |
| Replant | Flood card > Replant | Field, crop, seed rate | Replant order with seed, labour and new window |
| Write off | Flood card > Write off | Field | Records abandonment and its loss |
| Review the flood panel | Season recap | - | Ponded days, replant outcomes, drainage spend |

- **Replant or write-off dialog controls:** the field is a named label; the crop is a picker and the seed rate a bounded number (seeds/ac, default = the original rate); the write-off side has an insurance checkbox, and neither column is preselected as the answer - the comparison itself is the control.

## Screens and panels

- **Pond card:** a water-depth gauge in mm with the pond line on the field thumbnail, days underwater, crop stage, and a tolerance band ("drowning risk rising").
- **Drainage card:** tile capacity, drained mm per day, the pond trend arrow, and "expected trafficable in about N days" - labelled an estimate with its range if the engine publishes one.
- **Trafficability reason strip:** a plain sentence - "Not trafficable: 34 mm standing water" - with the operator and machine that are waiting.
- **Flood incident card:** the incident kind, severity, affected fields and assets, and the playbook list with each action's preview.
- **Replant or write-off dialog:** two columns - replant (seed, labour, fuel, new window, expected stand) and write off (insurance or not, loss, freed field) - with the comparison stated, never a recommended button.
- **Empty state:** "No flooding this season. Low fields without drainage are the first to watch." with a link to the drainage view.

## Feedback and consequences

- **Before commitment:** the response preview names the cost, the field, the expected pond change and the crop effect; replant previews the second seed bill and the window.
- **After commitment:** a journal line such as "North 40 ponded 4 days at 52 mm. Tiles removed 18 mm/day. Stand 62% drowned. Replant booked." and the queue updating.
- **Warnings:** pond depth above the crop's tolerance, a work order blocked by water, and a flood incident escalating overnight - each with the field and the number.
- **Never hide:** the write-off loss, the replant cost, or the fact that waiting has a window cost too.

- **In-dialog receipt:** whichever path is confirmed, the receipt restates pond depth at the decision, the cost, the expected stand or the loss, and the field's next state, with "plan the drainage" as the follow-up instead of a toast that vanishes.

## Progression and unlocks

- **New player:** one low field, the pond card and a wait-or-replant choice.
- **Mid game:** drainage work orders and the flood playbook unlock after the first ponded week.
- **Later:** multi-field incident response and the recap's drainage-versus-loss comparison appear once the farm has tiled ground.

## Failure and recovery

- "The field is still ponded: replanting would drown the seed." -> the dialog offers to wait and shows the reopen estimate.
- "No drainage system on this field." -> the card says "not tiled" and offers the drainage work order if it exists.
- "The flood playbook has no action left this incident." -> the card explains what was used and what remains.
- "Reopen day is unavailable." -> the drainage card keeps the drained rate and says the estimate cannot be made.

## Workers and automation

- Drainage, replant and emergency responses are work orders: the crew panel shows the machine, the operator and what each order waits on.
- The queue groups blocked orders under the pond card, so the player sees the cost of the wait in one place.

## Accessibility and comfort

- Keyboard path: Field desk -> Water tab -> pond card -> incident -> replant dialog -> confirm.
- Water depth uses a filled gauge plus the mm number; "ponded" and "trafficable" carry text and icon, never colour alone.
- Costs are shown in the farm's currency with tabular figures; expected reopen days are marked "est.".
- Reduced motion: the water animation is replaced by a static gauge; the incident card has no flashing.
- Plain copy: "trafficability" is explained as "can a machine safely cross the field", and "tile drainage" as "underground pipes that carry water away".

- At 360 px the replant and write-off columns stack, with the comparison summary kept above them; the dialog's actions sit in a sticky footer with 44 px targets.
- Axe clean with the incident card and the decision dialog open; the pond gauge's accessible name includes the depth ("52 mm ponded"), and "not tiled" is text, not an empty gauge.

## Player mental model and learnability

- **Prerequisites:** the student knows water pools in low ground, that drains move it, and that crops can drown.
- **Likely misconception:** that a pond disappears when the rain stops. The pond card keeps the depth after the sun returns and shows the tile rate, so drainage is visibly the reason it falls.
- **First success:** watching a ponded field reopen after a drainage task and seeing a blocked order resume.
- **Teaching order:** pond depth -> trafficability -> drainage rate -> incident playbook -> replant or write off -> recap.
- **Safe practice:** Practice mode; the first flood is small, replant is previewed, and the write-off can be undone before confirmation.

## Usability risks

- **Replant is chosen reflexively** - prevention: the dialog shows both columns with expected stand and cost; recovery: the recap compares the paths after the season.
- **The reopen estimate is read as a promise** - prevention: it is labelled an estimate with a range when available; recovery: the drainage card shows the actual reopen day.
- **The write-off loss is buried** - prevention: the write-off column shows the loss and what is freed; recovery: the journal keeps the record.
- **Trust risk:** pond depth can look exact while the drainage estimate is a model - prevention: depth is tagged settled or estimated, and an unavailable reopen estimate is stated in words.

- **A disabled Replant with an invisible reason** - prevention: while the field is ponded the button stays visible with "still ponded - reopen est. 3 days"; recovery: the dialog offers the drainage work order instead.
- **A missing reopen estimate read as "today"** - prevention: "reopen estimate unavailable" is stated, never a blank that implies now; recovery: the drainage card keeps the drained rate visible.

## Emotional experience and pacing

- **Before:** dread at the sight of standing water, mixed with the calm of having a plan.
- **During:** focus while comparing drainage, replant and write-off.
- **After:** relief when the field reopens, or resolve when the write-off is the honest call.
- **Peak and ending:** the peak is the reopen day; the ending is the recap's flood panel. Remove panic: no flashing water, no automatic replant.

## Juice and feedback moments

- **Field reopens** (level 2): the pond gauge drains to zero over one eased animation and the blocked order chip flips to queued; reduced motion: final gauge and chip; sound: a soft drain gurgle, opt-in.
- **Replant completes** (level 3): the stand meter fills and the field thumbnail greens; reduced motion: final meter; sound: one engine pass, opt-in.
- **Incident resolves** (level 2): the incident card folds to a resolved stamp with the final loss; reduced motion: static stamp; sound: one low note, opt-in.

## Open questions

- Should the reopen estimate be a day count, a range, or a traffic-light band?
- Does the write-off path need an insurance mechanic, or is the seed loss enough for the lesson?
- How many playbook actions are useful before the flood card becomes a menu of synonyms?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Pond depth, days ponded and the trafficability reason are visible on a blocked field.
- [ ] Prolonged rain visibly pauses a work order, and drainage visibly reopens the field.
- [ ] A flood incident exposes response options with their effects and costs.
- [ ] Replant and write-off are compared with cost, window and expected stand before confirming.
- [ ] Any pond or reopen value the engine does not publish shows an honest unavailable state.

- [ ] No raw tool name, JSON or field id appears on the Water tab or decision dialog; field, machine and operator are named.
- [ ] Pond depth is mm, costs are in the farm's currency, and the reopen day is marked "est." or "unavailable".
- [ ] The replant vs write-off dialog shows both paths' cost, window and expected stand before Confirm, and ends in a receipt.
- [ ] A disabled Replant explains itself, and Escape closes the dialog back to the pond card.
- [ ] A test names the behaviour: rain pauses an order, a drainage task reopens the field, and the recap keeps the write-off loss.

## Core dependencies (out of scope)

- Ponding, tile drainage, waterlogging damage, trafficability and the flood incident magnitudes are engine systems; the UI reads their values.
- The flood playbook definitions and their effects are engine authority.
- Replant completion and abandonment settlement remain engine authority.
- Crop drowning tolerance and yield settlement remain engine authority.
