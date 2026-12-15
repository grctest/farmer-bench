# Grain-bin dust-fire farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/51-grain-bin-dust-fire-farmer.md`. Focus: the Guided Farm experience of hot humid bins, dust-fire risk, confined-space entry and smoke-damaged grain.

## Player fantasy

You come back from harvest to a bin that is running warm and a probe that says the grain is still holding moisture. The door is right there, and everything in you wants to open it and look. You want to feel the tension of a bin that could smoulder, the discipline of cooling and drying it before anyone goes near it, and the satisfaction of watching the dust-fire index fall to a safe number - with every number honest enough to trust.

## Goals

- **See the bin before it becomes a story:** moisture, grain temperature, ambient humidity, dust-fire index against its 60 threshold, mycotoxin index, wet-holding hours and spoilage bushels on one card, with units and probe timestamps.
- **Make entry a checklist, not a dare:** oxygen, crusted grain, fall harness, standby observer and worker certification each shown as pass, fail or assumed, with a plain reason.
- **Reward prevention:** aeration and drying visibly lower the index and hold it down, and their cost is stated before the player spends it.
- **Price the worst case honestly:** an entry while the index is above the threshold can cost 10% of lot value, 2% of bushels and a smoke_damaged regrade, and the dialog says so before the door opens.
- **Teach confined-space safety as a real rule:** a denied entry is a lesson about the bin, not a bug report about the game.
- **Separate two ideas the student will blur:** "the bin is warm" is a grain-quality statement; "the bin is safe to enter" is a breathing-and-fall statement.

## Where it appears

- **Guided Farm:** the Bin card on the Crop desk, the Bin safety panel, the Enter bin dialog with its gate checklist, the Aeration card, the Dryer batch card, and the Night alert in the inbox. The first time a bin crosses the index threshold, a guided suggestion card teaches cooling before it ever offers entry.
- **Manual:** the storage tool group and schema forms for bin entry, bin preparation, observer assignment, aeration and drying, with bin and lot pickers instead of free-text ids.
- **AI cockpit:** the job view lists each call, the gate result, the index at the time, the lot deltas (bushels, grade, moisture) and any rejected call with its code.

## Core loop

1. **Notice** the bin card: the index is climbing, the humidity chip reads high, and the wet-holding counter is running.
2. **Choose** to run aeration, book a drying batch, or - only with a real reason - inspect the bin.
3. **Confirm** with the preview: cost, index before and after, and for entry the full gate list with the worst-case loss.
4. **See** the Night post or the entry ticket: settled index, bushels, grade and cash effect.
5. **Plan** the next check, the next drying window, or the sale of a lot that is finally safe.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read a bin | Crop desk > Bin card | Bin or lot picker | Moisture %, grain temp, ambient RH, dust-fire index with the 60 line, mycotoxin index, wet hours, spoilage bu |
| Run aeration | Bin card > Aeration | Fan hours, target moisture | Equilibrium target, fan cost and a projected index, then the settled values after the pass |
| Book a drying batch | Bin card > Drying | Lot, batch size | Capacity check, fuel, hours and moisture in/out previewed; the batch is queued |
| Assign a standby observer | Bin safety panel | Worker picker | The observer is recorded against the bin and the observer gate turns to pass |
| Enter a bin | Bin safety panel > Enter | Who, why, PPE, acknowledgement | The gate checklist runs; an allowed entry posts a ticket, a high-risk entry previews the loss and regrade |
| Read a denial | Enter dialog | - | The failed gate, a plain reason, and the enabling action that would clear it |
| Transfer grain | Bin card > Transfer | Source bin, destination bin, bu | Co-storage risk stamps clear on both bins; the wet-holding clock continues |
| Sell or grade a lot | Bin card > Sell | Lot, buyer | Grade including smoke_damaged, dockage, price and cash |
| Review entry history | Bin safety panel > History | - | The last 40 entry records, with an "older records trimmed" notice beyond that |
| Confirm an entry | Enter dialog > Review | Gate list, PPE, observer, acknowledgement | Previews the worst case; Confirm stays disabled until every fail is cleared or explicitly acknowledged |

- Enter dialog controls: the bin and lot are pickers (name, crop, bushels), the observer is a worker picker grouped free/busy, PPE is a multi-select from stock, and "why" is a short labelled choice (inspection, sampling, cleaning) - no free-text id anywhere.

## Screens and panels

- **Bin card:** lot id, crop, bushels, moisture %, grain temperature in °C, ambient temperature and RH, the dust-fire index as a 0-100 gauge with the threshold line marked at 60, the mycotoxin index, wet-holding hours and spoilage bu. The probe timestamp sits under the temperature and is marked "stale" when it is old.
- **Bin safety panel:** five gate rows - oxygen reading, crusted grain, fall harness, standby observer, worker certification - each with pass, fail or assumed, an icon and a sentence. An assumed oxygen value says "no probe reading on record - assuming fresh air", never "safe".
- **Enter bin dialog:** who enters, why (inspection, sampling, cleaning), the PPE selected, the named observer, and a two-column preview: the gates above, the worst case below (lost bushels, lost value, grade change).
- **Aeration card:** target moisture, equilibrium target, current air temperature and humidity, hours, cost, and the projected index after the run, clearly labelled as a projection.
- **Dryer batch card:** capacity in bu per hour, batch size, fuel, hours, moisture in and out, and where the lot goes afterwards.
- **Night alert:** one line per affected bin - "Bin 3 held warm grain for 14 hours; dust-fire index 72, above the 60 threshold."
- **Empty state:** "No bins are holding risky grain. A bin appears here when its dust-fire index climbs or a wet lot is stored."

## Feedback and consequences

- **Before commitment:** the index, the threshold, the worst-case entry loss, the aeration or drying cost, and every gate with its reason. Projections carry an "estimate" label and a distinct style from settled values.
- **After commitment:** a ticket for the entry or a Night line for the loss, with bushels, grade and value itemised; the journal links back to the bin.
- **Warnings:** the index approaching 60; ambient RH above 70% (the index climbs faster there) or below 40% (it climbs more slowly); wet-holding hours piling up; a lot whose probe has gone stale.
- **Never hide:** that a player-typed "oxygen is fine" or "not crusted" claim is ignored - the game trusts recorded checks and the bin's own state - and that spoilage before the Night post is an estimate, not a settlement.
- **In-dialog receipt:** an allowed entry ends on a ticket stage inside the dialog - seal, bin, who entered, gate results, settled index, bushels/grade/value deltas - with "Enter another bin" and "Done"; a refusal stays as a stage listing the failed gate and its enabling action.
- **Deal visible before commitment:** Review shows the index against the 60 line, every gate row, and the worst-case loss (bushels, value, regrade) in one block before Confirm.

## Progression and unlocks

- **New player:** one bin, aeration only. The first warm bin is a guided sequence: read the card, run the fan, watch the index fall.
- **Mid game:** drying batches, more bins, the entry dialog with a safe guided inspection, and the first market lot with a grade.
- **Later:** oilseed lots with their own sensitivity, co-storage risk between bins, mycotoxin dockage at sale, and the season comparison of cooled versus uncooled lots.

## Failure and recovery

- "Entry refused: no oxygen reading on record for this bin." -> The next step is a probe reading or a ventilated wait; the dialog links to aeration.
- "Entry refused: crusted grain is detected in this bin." -> Break the crust from outside or run aeration; the reason names the bin's condition, not a player claim.
- "Entry refused: no standby observer is assigned." -> Assign one from the crew panel; the dialog shows who is free.
- "Entry refused: no fall harness in PPE stock." -> Buy or rent the harness; the dialog links to the shop.
- "You entered at index 72. 2% of the lot was lost, the grade fell to smoke_damaged, and the value dropped by 10%." -> The ticket is the receipt and stays in the history.
- Every refusal stays in the journal with the gate, the reason and the enabling action.

## Workers and automation

- The standby observer is a named worker, not a checkbox; the crew panel shows who is available and the entry is refused if the named observer is busy.
- Aeration and drying can be queued as work orders with machine and operator; fan hours wait on power and the queue says so.
- Automation may suggest aeration from the index trend, but entry is never auto-approved by any automation level.

## Accessibility and comfort

- Keyboard path: bin card -> safety panel -> entry dialog -> confirm, with focus returning to the bin card on close.
- The five gates are announced as a list of state plus reason, not as coloured dots; colour is never the only channel.
- All quantities carry units and tabular figures; the index, moisture and bushels are readable at a glance and copied as text without formatting.
- Reduced motion: the index gauge snaps to its value and the card's amber pulse becomes a static border.
- Plain 8th-grade copy; "mycotoxin", "dust-fire index" and "wet-holding hours" get a one-time tooltip in the player's own words.
- At 360 px the enter dialog's two-column gate/worst-case preview stacks to one column with no horizontal overflow; Confirm and Cancel are at least 44 px.
- Axe reports no serious or critical violations with the entry dialog open; each gate row's accessible name includes its state and reason, and the assumed-oxygen row is distinguishable without colour.

## Player mental model and learnability

- **Prerequisites:** the student knows grain keeps better when it is cool and dry, and that a bin is a confined space.
- **Likely misconception:** "If the door opens and it smells like grain, I can go in." The correction: the gate checks breathing air, crust, harness, observer and certification, while the dust-fire index is about fire and spoilage - a low index does not clear entry.
- **First success:** running aeration and watching the index fall below the 60 line while the wet-hours counter stops.
- **Teaching order:** read the bin -> aerate -> watch the index -> understand wet holding -> meet the entry gates -> be refused once -> see a high-risk entry cost, or choose not to enter -> follow the grade to sale.
- **Safe practice:** practice mode with a low-value lot, a guided safe inspection, and a denial walkthrough that shows each gate clearing one at a time.

## Usability risks

- **The dust-fire index is read as permission to enter** - prevention: the entry dialog separates "grain risk index" from "entry gates" in two labelled blocks; recovery: a denial lists each gate with the reason and never just "not allowed".
- **A denied entry looks like a bug** - prevention: every gate row names the missing item and the enabling action; recovery: links straight to assign observer, shop for the harness, or aeration.
- **Trust risk: the index looks like an exact measurement** - prevention: label it an advisory index computed from persisted probes, show the probe timestamp, and say "last reading 2 days ago" when stale; recovery: the bin history shows how the value moved.
- **The smoke-damage loss surprises the player at sale** - prevention: the lot card keeps the grade and the applied loss visible after entry; recovery: the sale preview reconciles the grade, dockage and price in one ticket.
- **The aeration projection is read as the settled index** - prevention: the projected value carries an estimate tag and a distinct style; recovery: the card posts the settled index after the pass.
- **The entry button looks safe because it is enabled** - prevention: above the threshold it reads "Enter - high risk" with the loss line on the button; recovery: the worst-case preview and the acknowledgement.

## Emotional experience and pacing

- **Before:** responsible and a little apprehensive - the bin is warm and the player knows it.
- **During:** focused and careful; the gate checklist should feel like a pre-flight check, not a slot machine.
- **After:** relief when the index falls or the entry is clean; weight, not shock, when grain is lost.
- **Peak and ending:** the peak is aeration settling the index below the line; the ending is the sale ticket that shows the grade. Remove jump-scare danger, gore, and any punishment for doing the safe thing.

## Juice and feedback moments

- **Dust-fire index falls after aeration** (level 2): the gauge eases down through the 60 line and the card shifts from amber to neutral; reduced motion: final value with a 150 ms highlight; sound: a low fan hum, opt-in.
- **Entry gates close one by one** (level 1): each gate row stamps with a check or a reason in sequence; reduced motion: all rows appear at once; sound: none.
- **Smoke-damage regrade** (level 3): the lot ticket flips to smoke_damaged while the bushel and value lines count down to their settled values; reduced motion: static ticket; sound: one muted low note, opt-in, never a boom.

## Open questions

- Is the dust-fire index better shown as 0-100 with the 60 line, or as a band (Low, Watch, High) with the number one layer down?
- How early should the game warn about accumulating wet-holding hours, relative to the index crossing?
- Does a smoke-damaged lot need a salvage or insurance path to stay fair for a student who made one risky choice?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The bin card shows moisture, temperature, RH, the dust-fire index with its 60 threshold, wet-holding hours and spoilage, all with units.
- [ ] The entry dialog lists every gate with pass, fail or assumed and a plain reason, and an assumed oxygen value is visually distinct from a probe reading.
- [ ] A player-supplied oxygen, harness, observer or "not crusted" claim is never shown as accepted.
- [ ] The index readout is labelled advisory with its probe timestamp, and a stale reading says it is stale.
- [ ] Aeration and drying preview their cost and projected index, and the settled index is posted afterwards.
- [ ] An entry above the threshold previews the 10% value and 2% bushel loss and the smoke_damaged regrade, and the ticket reconciles afterward.
- [ ] Denied entries stay in the journal with the enabling action.
- [ ] Where the engine publishes a separate oilseed threshold, the card shows it; where it does not, the card shows an honest "not available for this lot" instead of a guess.
- [ ] No raw bin, lot or worker id appears; bins, lots, observers and PPE are pickers with human labels.
- [ ] Every number on the bin card and entry dialog is unit-labelled and bounded, projections are tagged estimates, and a stale probe says so.
- [ ] The entry dialog is one shell with a Review step and an in-dialog ticket or refusal stage, and Confirm is impossible without the acknowledgement above the threshold.
- [ ] At 360 px the dialog has no horizontal overflow and the gate rows are 44 px targets.
- [ ] A test names the assumed-oxygen case and asserts it never renders as "safe".

## Core dependencies (out of scope)

- The dust-fire index curve, the loss threshold and share, and the mycotoxin moisture/temperature curve are engine calibration; the UI displays them and never recomputes them.
- The confined-space gate decision (oxygen, crust, harness, observer, certification) is engine authority; the UI renders the decision and its reasons.
- A seeded Night dust-fire event does not yet exist; the UI must not stage a fire animation the simulation cannot produce.
- Lot value, regrade and bushel settlement at sale are engine authority.
