# Manure and nutrient-plan farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/52-manure-nutrient-plan-farmer.md`. Focus: the Guided Farm experience of running a compliant manure operation and returning nutrients to fields.

## Player fantasy

You run a large herd, and the manure is not waste - it is a nutrient budget with a permit attached. You want to feel the whole loop: the storage that never overflows, the plan filed on time, the field that gets the right rate inside the setbacks, and the compost that goes back into the soil. Compliance is not paperwork here; it is what lets the farm keep running.

## Goals

- **Stay permitted**: hold a nutrient management plan above the animal-unit threshold, pay its fees on time, and never miss a deadline.
- **Store safely**: pits, lagoons and stockpiles with fill levels that never overflow.
- **Spread legally**: apply manure inside setbacks, weather rules and field nutrient needs, and understand when a spread is a violation.
- **Return nutrients**: apply finished compost through the soil path so the herd feeds the crops.
- **Haul the surplus**: move or sell excess at honest freight-derived prices.
- **See the cost of compliance**: a season view of fees, penalties, haul costs and nutrient value.

## Where it appears

- **Guided Farm:** a Manure desk with a Storage card, an MMP (manure management plan) card, an Application map, a Compost pile card and a Deadlines strip; suggestion cards ("Annual MMP update due in 12 days"); journal and inbox.
- **Manual:** the compliance, manure storage, manure, soil-amendment and observability tool groups - MMP status, manure applications, file report, manage manure, apply manure - with facility, field and herd pickers.
- **AI cockpit:** a manure view of calls and deltas - storage fill, AU count, filings, fees, application records, rejected calls with codes.

## Core loop

1. **Notice** the desk: animal units, storage fill, days to each deadline, latest application, any overflow warning.
2. **Choose** file a report, register storage, spread manure, haul, turn compost, or apply compost.
3. **Confirm** after a preview: fee, nutrient tonnes, field N-P-K need, setback metres, weather rule, and any violation risk.
4. **See** the result: the record posts, the storage drops, the field nutrient pool rises, the journal explains what happened.
5. **Plan** the next spreading window and the next filing on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read MMP status | Desk > MMP card | - | Threshold status, filed reports, fees paid and due, next deadline |
| File a report | MMP card > File | Report type (initial, annual update) | Posts the filing and its fee; creates the next deadline |
| Record construction review | MMP card > Construction | Facility | Records the review when required above the AU threshold |
| Register storage | Storage card > Add facility | Facility type, capacity | Creates a pit, lagoon or stockpile with fill tracking |
| Spread manure | Application map > Spread | Field, herd, kg, method, incorporation | Checks setbacks, weather, capacity; posts the application |
| Haul manure | Storage card > Haul | Facility, destination, load | Removes stock, posts freight cost or sale proceeds |
| Build a compost pile | Compost card > Pile | Feedstock kg | Creates a windrow from storage stock |
| Turn compost | Compost card > Turn | Windrow | Advances curing |
| Apply compost | Compost card > Apply | Windrow, field | Routes the finished compost through the soil-amendment path |

- **Spread manure:** the field is a picker from the map with its nutrient need; kg is bounded by field need and storage stock, carries the lb converter and defaults to the recommended rate; method and incorporation are pickers.
- **Register storage:** the facility type is a picker with a plain description, and capacity is a bounded number in the facility's unit with a sensible default.
- **File a report:** the report type is a picker (initial, annual update), and its fee is shown from the engine - never typed.

## Screens and panels

- **Storage card:** each facility as a tank graphic with fill %, capacity, daily inflow, days to full at current inflow, overflow risk, and haul/apply buttons.
- **MMP card:** AU count versus threshold, filed/not filed, fee due with amount and date, construction review state, and a plain "simulation only - nothing is submitted to an agency" note.
- **Application map:** fields shaded by manure history and setback rings around water, wells and dwellings; a field click shows nutrients applied and the next safe rate.
- **Application dialog:** manure kg with a lb/kg converter, method, incorporation timing, N-P-K delivered (gross and available), setback check, winter-rule check, and a violation banner when the choice would be one.
- **Deadlines strip:** every obligation with days remaining, amount, and the enabling button; a late item turns to a penalty row with the percentage and cap in words.
- **Compost card:** windrow age, curing state, feedstock used, and the apply button only when cured.
- **Empty state:** "No manure storage registered. Register a facility to track fill and spreading."

## Feedback and consequences

- **Before commitment:** the annual fee and its cap, application nutrients by field, setback distance required versus available, winter-ban exposure, haul cost or sale price, and compost readiness.
- **After commitment:** a journal line ("Applied 40,000 kg to Field 3 by injection: 120 kg N available; setback 30 m met"), storage fill change, field nutrient change, and cash line.
- **Warnings:** storage near full, a spread in a banned period, a setback breach, an unfiled annual update, a soil test overdue for the plan.
- **Honest limits:** labour, machinery and spreading costs are not modelled - the dialog says so rather than inventing a cost.
- **Never hidden:** that a winter spread is a recorded violation with reduced efficacy rather than a hard block, and what inspection exposure means.
- **In-dialog receipt:** each spread, filing and compost application ends on a receipt - nutrients delivered gross and available, the storage change, the field pool change and the fee or cash line - with a "Spread another".
- **Deal visible before commitment:** the application dialog puts setback required versus available, winter-rule status, nutrients delivered and violation risk in one block, and the receipt repeats them.

## Progression and unlocks

- **New player:** one storage facility, one field, one spread - with the setback ring visible.
- **Mid game:** the MMP card and its first filing, compost pile, hauling.
- **Later:** multiple facilities, annual updates, construction review, and a full year of deadline management.
- **Unlock rule:** the MMP card appears when the herd crosses the animal-unit threshold; compost unlocks with a cured-capable pile.

## Failure and recovery

- "Storage is 96% full. Haul or spread within 2 days or an overflow charge posts." -> haul and spread buttons on the same card.
- "Annual MMP update was due 3 days ago. A late penalty of 5% (capped) has posted." -> file now; the penalty row links to the ledger.
- "This field is within the winter spreading ban. Spreading is a violation: reduced nutrient value and inspection risk." -> show the ban dates and safe fields nearby.
- "Setback not met: 18 m to the waterway, 30 m required. Move the application zone." -> redraw the ring on the map.
- Every rejection stays in the journal with the reason and the next valid action; the application inputs are kept.

## Workers and automation

- Spreading and hauling are work orders with crew and machines; the desk shows who runs each and which fields they cover.
- Storage transfer automation, when owned, shows condition and last run - and never hides the manual haul.
- The plan queue stages "haul -> spread -> turn compost" with each step's wait.

## Accessibility and comfort

- Full keyboard path: map -> Manure desk -> card -> action -> dialog -> confirm; focus is trapped and restored.
- No colour-only compliance state: each row carries a word (due, late, filed) and an icon.
- Units everywhere: kg and lb, tonnes, m, kg N, $ - with a converter next to every input.
- The storage tanks have a text alternative with the same numbers.
- Reduced motion stops the fill animation; figures are final.
- 8th-grade copy; "animal units", "setback", "incorporation", "P-index" and "MMP" are explained on first use.
- At 360 px the storage cards, application map and deadline strip stack without horizontal overflow; the kg/lb converter and buttons keep 44 px targets, and axe reports no serious/critical violations with the application dialog open.
- Each deadline row's accessible name carries the days remaining and amount in words ("MMP update, 12 days, $250"), matching the visible row.

## Player mental model and learnability

- **Prerequisites:** manure contains nutrients; large operations need permits; spreading too close to water is bad; winter spreading is restricted.
- **Likely misconception:** spreading anywhere is good for the field. The map must show that too much, too close, or too late is a violation - and that a plan is a legal document, not a note.
- **First success:** one legal spread where the setback ring turns from red to green and the field nutrient pool rises.
- **Teaching order:** storage fill, then a legal spread, then the MMP filing, then compost, then hauling, then deadlines.
- **Safe practice:** practice mode with a small pit and one field; an application is previewed with its checks before it posts, and a filing is confirmed with its fee.

## Usability risks

- **A winter spread is assumed to be blocked** - prevention: the dialog says it is allowed but is a violation with reduced efficacy and inspection exposure; recovery: the record shows in the journal and the map history.
- **The AU threshold is read from the herd only** - prevention: the MMP card shows "applicability uses the greater of design capacity and live herd", with both numbers; recovery: the card explains which one governs.
- **The synthetic N-plan readout is mistaken for the mandatory MMP** - prevention: two clearly separate cards with different names and a note on which is mandatory; recovery: the MMP card links to the filing action.
- **A fee is trusted without its cap** - prevention: the fee row shows the amount and the cap; recovery: the ledger line is linked from the deadline strip.
- **A winter spread is shown as blocked when it is a recorded violation** - prevention: the banner says it is allowed but a violation, with reduced efficacy and inspection risk; recovery: the journal record and the map history.
- **The AU threshold is shown without both numbers** - prevention: the card shows design capacity and live herd with which one governs; recovery: a card note explains the rule.

## Emotional experience and pacing

- **Before:** the weight of a big herd and a regulatory calendar.
- **During:** purposeful farm work - checking levels, choosing fields, turning compost - with the occasional jolt of a deadline.
- **After:** relief when the plan is filed and the pit is down; quiet pride when compost goes back to a field.
- **Peak and ending:** the peak is a filed plan plus a legal spread in the same week; the ending is the season summary of fees, penalties, haul costs and nutrient value. Remove arbitrariness: a penalty always has a visible cause and a visible next step.

## Juice and feedback moments

- **Storage drops after a spread** (level 2): the tank level falls to the settled number and the field nutrient chip rises; reduced motion: final values; sound: none.
- **MMP filed** (level 2): the filing row stamps "filed" and the next deadline appears; reduced motion: static stamp; sound: one warm stamp, opt-in.
- **Compost cured** (level 2): the windrow card turns to "ready to apply" with the feedstock summary; reduced motion: static card; sound: none.
- **Deadline cleared** (level 1): the strip row closes with the amount paid; reduced motion: static row; sound: none.

## Open questions

- Should winter spreading be a hard block in a beginner scenario and free will only later?
- Does the plan feel like a chore unless the player sees the fields benefit from it?
- How much of the P-index and soil-test cadence should be surfaced versus summarized by the plan status?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Storage shows fill, inflow and days to full, and an overflow warning before the charge.
- [ ] The MMP card separates mandatory filing from the synthetic N-plan readout and states it is simulation-only.
- [ ] Every spread checks setback and winter rules and states clearly when it is a violation rather than a block.
- [ ] Nutrients delivered are shown gross and available, in kg and lb.
- [ ] Compost can only be applied when cured, through the soil-amendment path.
- [ ] Late penalties show their percentage and cap in words.
- [ ] Fields, facilities and herds are pickers; no raw id or tool name appears on the Manure desk.
- [ ] Manure kg is bounded by stock and field need with a lb converter, and defaults to the recommended rate.
- [ ] The spread preview shows setback required versus available, winter-rule status and the violation banner before confirm.
- [ ] Nutrients are shown gross and available with units, and the storage and field deltas appear on the receipt.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the winter-spread violation record.

## Core dependencies (out of scope)

- The animal-unit threshold, fee schedule, penalty rates and anniversary cadence are engine/catalog truth.
- Manure nutrient content, volatilization, setback metres and winter-ban dates are engine models.
- Storage inflow, overflow accounting and compost curing are engine rules run at Night.
- Field nutrient uptake and yield response flow through the general soil engine.
