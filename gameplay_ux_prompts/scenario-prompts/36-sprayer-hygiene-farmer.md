# Sprayer-hygiene farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/36-sprayer-hygiene-farmer.md`. Focus: the Guided Farm experience of running a clean, legal spray program all season.

## Player fantasy

You are the person who keeps the sprayer spotless and every jug accounted for. Your reward is a field that gets exactly the right chemical, a neighbour who never has a reason to complain, and a season with no fines, no contaminated loads and no wasted product - because you were careful before it mattered.

## Goals

- **Run a clean fleet**: register each sprayer, track what is loaded, and know the residue left in the tank.
- **Clean changeovers**: switch loads only after a complete cleanout, and see the cost before it posts.
- **Dispose of rinsate legally**: pay for proper disposal and never let an illegal dump happen quietly.
- **Protect pollinators**: notify apiaries before bloom sprays and keep notices valid for their 30-day window.
- **Stay inside the label**: rate, crop, stage, buffer, wind, re-entry and pre-harvest intervals checked before the pass.
- **Keep neighbours**: understand drift, complaints and standing so a clean application feels like a good deed, not just a form.

## Where it appears

- **Guided Farm:** an Equipment desk with a Sprayer care card; a Changeover wizard; a Rinsate drawer; a Pollinator-notice panel; a Label-check sheet inside the spray dialog; an Application ticket; suggestion cards ("Tank residue is incompatible with the next product - clean first"); journal and inbox.
- **Manual:** the sprayer-hygiene and field-work tool groups - sprayer status, register, inventory, clean, rinsate, notify, spray field - with machine, product and field pickers.
- **AI cockpit:** a spray view of calls (status, clean, spray), the state deltas (residue, cash, contamination), and rejected calls with their codes.

## Core loop

1. **Notice** the sprayer status: machine residue, product in storage, expiry, field REI/PHI, work window, next enabling action.
2. **Choose** register, load, clean, notify or spray - the card shows which are legal now.
3. **Confirm** after a preview: product and rate, buffer and wind, cleanout cost, notice coverage, expected efficacy.
4. **See** the result: application ticket, residue state, journal line, cash and standing change.
5. **Plan** the next pass - the cleanest load order, the next notice, the next window - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read sprayer status | Equipment desk > Sprayer card | - | Residue, stored product, expiry, field REI/PHI, window, enabling action |
| Register a sprayer | Sprayer card > Register | Machine | Adds the machine to the hygiene records |
| Record stored pesticide | Sprayer card > Inventory | Product, quantity | Shows quantity, shelf life and efficacy band |
| Clean the sprayer | Changeover wizard > Clean | Sprayer | Posts the cleanout cost and clears incompatible residue |
| Dispose rinsate | Rinsate drawer > Dispose | Sprayer, litres | Legal paid path, or the illegal path with its detection risk stated |
| Notify pollinators | Apiary panel > Notify | Field, apiary, date | Creates a 30-day notice tied to the field and apiary |
| Spray a field | Field card > Spray | Product, rate, field, operator, ticket terms | Runs label checks, then posts the application and its ticket |
| Read standing | Equipment desk > Neighbours | - | Drift events, complaints, standing trend |

- Product, sprayer, field, apiary and operator are pickers with context (product with label crops, sprayer with residue state, field with REI/PHI, apiary with distance), never typed ids; a product not labelled for the field's crop is grouped under "Not labelled" with the reason.
- Rate is a bounded number against the label range (min, max, step, default from the label) with a L/ac unit chip and the label range written under the field; rinsate litres is bounded by the litres on hand; notice date defaults to today and is capped at the bloom window.

## Screens and panels

- **Sprayer header:** machine name, residue chips by mode of action, stored product, notice badges, field REI/PHI, next legal action.
- **Changeover wizard:** previous load -> cleanout -> next load, with one screen per step and a cost line that appears before the clean button is enabled.
- **Rinsate drawer:** litres on hand, the legal disposal price, the legal record list, and a clearly labelled illegal option with its consequence - never a hidden default.
- **Apiary panel:** fields in bloom, apiaries near each field, notice validity with days remaining, expired notices greyed with "expired - notify again".
- **Label-check sheet:** every check as a row - crop, stage, rate, buffer, wind, REI, PHI, plant-back, resistance - with pass, advisory or block, and the reason in words.
- **Application ticket:** field, product, rate, acres, cost, efficacy note, residue after, standing note - each line labelled settled or estimate.
- **Empty state:** "No sprayer registered yet. Register your machine to begin tracking residue and storage."

## Feedback and consequences

- **Before commitment:** cleanout cost, rinsate disposal cost, notice coverage and expiry, label blocks and advisory cuts with their prices, expected efficacy.
- **After commitment:** an application ticket, residue state, cash delta, neighbour standing note and a journal line ("Applied product X at 0.5 L/ac on Field 4; buffer met; log honeybee notice valid 21 more days").
- **Warnings:** incompatible residue in the tank, expired notice, REI still active, PHI crossing harvest, storage past shelf life, wind below the drift minimum.
- **Advisory versus blocking:** a priced advisory cut is shown as a number the player accepts or declines; a blocking reason cannot be overridden silently.
- **Never hide:** the difference between legal and illegal rinsate disposal, or a contamination penalty that posts after an unclean overridden spray.
- **In-dialog receipt:** a spray ends on a receipt stage inside the dialog - the application ticket with field, product, rate, acres, cost, efficacy note, residue after and standing note, each line labelled settled or estimate - with "Spray another field" rather than a toast.
- **Deal visible before commitment:** the spray dialog shows the cleanout cost if residue is incompatible, the notice coverage and days remaining, every label block or priced advisory cut, and the expected efficacy, before the spray button is enabled.

## Progression and unlocks

- **New player:** one sprayer, one field, one product; the first pass teaches "check the sheet, then spray".
- **Mid game:** changeovers between two products, rinsate records, and the first bloom-spray notice.
- **Later:** multiple machines, storage with expiry, resistance management, and neighbour standing across a season.
- **Unlock rule:** the changeover wizard opens after the second product is stored; the apiary panel opens when a flowering crop exists.

## Failure and recovery

- "Tank has incompatible residue from the last load. Clean before spraying." -> the clean button is right there with the cost.
- "This notice expired 4 days ago. Notify the apiary again before bloom spray." -> one tap renotifies with the new date.
- "Pre-harvest interval active: 6 days left. Harvest is blocked until then." -> link to the field's PHI countdown.
- "Rinsate disposal needs $85; you have $40. The legal record is kept until you can pay." -> the record stays in a pending list.
- Every rejection stays in the journal with a plain-language reason and the next valid action; the spray form keeps entered values.

## Workers and automation

- The spray operator is a person bound to the machine: the card shows skill, shift and the field they will cover.
- Automated cleaning or mixing, when owned, appears as a machine action with condition and last run - always with a manual alternative.
- The plan queue can stage "clean -> notify -> spray Field 5" with each step's wait.

## Accessibility and comfort

- Full keyboard path: map -> Equipment desk -> sprayer card -> wizard step -> dialog -> confirm; focus is trapped and restored.
- No colour-only states: residue, expiry, buffer and REI each carry an icon and a word.
- Units everywhere: L/ac, L, ppm, days, mph, $ - tabular figures for money and quantities.
- The label sheet is a table with a text-only mode; the ticket can be copied as plain text.
- Reduced motion disables the tank-drain animation; the count is final.
- 8th-grade copy; "buffer", "REI", "PHI", "rinsate" and "mode of action" are explained on first use.
- Keyboard path is complete: map -> Equipment desk -> sprayer card -> wizard step -> dialog -> confirm, with the label sheet rows focusable in order, focus trapped in the wizard and dialog, and Escape returning focus to the sprayer card.
- At 360 px the changeover wizard, the label sheet and the rinsate drawer stack in one column with no horizontal overflow; wizard buttons and drawer choices are 44 px targets; axe is clean (no serious/critical) on the wizard and the spray dialog; the label rows' accessible names match their visible text ("Buffer: pass - 30 ft from water, 50 ft required"), and pass/advisory/block is never colour alone.

## Player mental model and learnability

- **Prerequisites:** sprayers carry product; some products do not mix; labels set limits; neighbours notice drift.
- **Likely misconception:** a clean-looking tank is a clean tank. The card must show residue by product, not just "empty", and the wizard must show that cleaning is a paid, timed step.
- **First success:** spraying one field with every label row green and reading the ticket.
- **Teaching order:** label sheet, then changeover, then rinsate, then pollinator notice, then resistance.
- **Safe practice:** practice mode with a benign product; a spray can be previewed and cancelled, and an illegal rinsate choice is rehearsed only in a labelled trial where the consequence is shown, not posted.

## Usability risks

- **The unclean override is taken by accident** - prevention: it is never a default, it names the contamination it will cause, and it requires a second confirm; recovery: the contamination appears on the sprayer card with the application that caused it.
- **An expired pollinator notice is trusted** - prevention: notices show days remaining and cannot be counted for coverage after expiry; recovery: a renotify button on the same panel.
- **A label block is read as a bug** - prevention: each block row states the rule in plain words and the product or stage involved; recovery: the sheet suggests the nearest legal alternative.
- **A storage quantity is trusted though it is not real inventory** - prevention: stored product is labelled as storage records and the source is shown; recovery: purchasing is the only way to add stock, and the discrepancy is reported.
- **The illegal rinsate path is taken by default** - prevention: the legal paid path is the default and the illegal option is visually distinct, states its detection risk and requires a second confirm; recovery: the legal record stays pending and can be paid later.
- **A blocked spray hides which row blocked it** - prevention: the spray button is disabled with the blocking row named under it ("Blocked: wind below drift minimum"); recovery: the sheet suggests the nearest legal alternative or the next open window.
- **A pending disposal is read as done** - prevention: a rinsate record that cannot be paid is shown as "pending", never as disposed; recovery: the pending list keeps it until payment posts.

## Emotional experience and pacing

- **Before:** careful responsibility - the season starts with a machine and a jug.
- **During:** steady, methodical satisfaction - clean, check, apply, log.
- **After:** relief and quiet pride when the standing stays neutral and no fines post.
- **Peak and ending:** the peak is a bloom spray with the notice valid, the buffer met and the ticket clean; the ending is the season compliance summary. Remove dread of hidden penalties: every risk is visible before it can happen.

## Juice and feedback moments

- **Changeover completes** (level 2): the residue chips clear one by one and the tank reads "clean to load"; reduced motion: chips switch instantly; sound: a short rinse sound, opt-in.
- **Label sheet goes green** (level 1): each row ticks with its rule name, no colour alone; reduced motion: static ticks; sound: none.
- **Application ticket settles** (level 2): the cost and efficacy lines settle in order; reduced motion: final lines; sound: one soft atomizer puff, opt-in.
- **Neighbour standing holds** (level 3): at season end the standing card shows a stable line with the number of clean applications; reduced motion: static card; sound: none.

## Open questions

- Is the illegal rinsate option educational when shown, or does it invite the wrong choice?
- Should pollinator notices be automatic for known apiaries, with the player only confirming?
- How much of the mode-of-action rotation should be taught here versus in the weed program?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every label check row shows pass, advisory or block with a plain-language reason before spraying.
- [ ] The unclean override is never a default and states the contamination consequence.
- [ ] Pollinator notices show validity and cannot cover a bloom spray after expiry.
- [ ] Rinsate disposal clearly separates the legal paid path from the illegal one and keeps pending records.
- [ ] Stored product shows quantity, shelf life and efficacy, and never pretends to be purchased inventory when it is not.
- [ ] No raw tool name, engine id or JSON appears on the sprayer card, wizard or ticket; the sprayer, field, product and apiary are named as the player knows them.
- [ ] The rate and litres fields are bounded by the label range and the stock on hand, unit-labelled, and defaulted; an out-of-range entry explains itself at the field.
- [ ] The tank residue, notice validity and REI/PHI sit beside each choice, and an estimated efficacy is visibly distinct from a settled ticket line.
- [ ] A spray ends in an in-dialog receipt, and a test names it: a spray with incompatible residue cannot reach confirm until the cleanout is paid.

## Core dependencies (out of scope)

- Label rules, buffer math, drift deposition and resistance factors are engine authority.
- Sprayer-hygiene state (residue, contamination, notice coverage) and its costs are engine models.
- Neighbour complaint risk, inspection outcomes and fines are engine/Night rules.
- Pesticide catalog prices and storage efficacy curves are catalog/engine truth.
