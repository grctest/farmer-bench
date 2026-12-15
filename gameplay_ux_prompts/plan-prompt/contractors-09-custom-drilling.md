# Custom drilling - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-09-custom-drilling.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You want small grain or a cover crop in the ground and you don't own a drill. The drilling crew is cheaper than a row-crop planter crew but the pool is smaller, so spring fills fast. You reserve a slot, then actually drill the field - seed and soil decide whether anything comes up.

## Goals

- Let the player hire a drilling crew for small-grain or cover-crop seeding and complete the drilling as a separate step.
- Make the distinction from row-crop planting legible: different crop fit, different price, tighter capacity, same plant action.
- Show the enabling path: booking is capacity; drilling needs seed and a soil-temperature gate.
- Keep a tight spring pool honest: booked share visible, no way to buy extra crew-days.
- Make the result reviewable: stand report and separate costs.

## Where it appears

- **Guided Farm:** Field card "Drill window" for small-grain/cover fields; Contractor Board "Custom drilling"; plan-queue hand-off card; stand report.
- **Manual:** Machinery -> Hire contractor (service: drilling); quotes; capacity; plant_field with a drilling seed; soil-temperature panel.
- **AI cockpit:** the trace shows the agent choosing drilling instead of planting, booking the smaller pool, and completing plant field. A decision line compares the two services.

## Core loop

1. **Notice** - a field is ready for small grain or a cover crop and the drill window is short.
2. **Check** - seed, soil temperature, residue and the planting window.
3. **Book** - open the drilling crew board; the smaller crew pool makes early booking matter. Reserve a week.
4. **Drill** - the hand-off card opens plant field with the chosen seed; confirm and establish the stand.
5. **Review** - read the stand report and reconcile crew expense plus seed. Next: scout or rebook.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect field | Field card | Field | Window, soil temp, seed, residue |
| Open drilling crew | Contractor Board | - | Quotes and capacity |
| Compare weeks | Quote strip | Week | Rate, booked share, crew-days |
| Compare services | Board | - | Drilling vs planting: crop fit, price, pool size |
| Book crew | "Book this week" | Field, acres, week, offer | Reserves crew-days; locks cost |
| Buy seed | Shop | Crop, variety, bags | Seed lots in inventory |
| Drill field | Hand-off card | Field, seed, acres, rate | Consumes seed; creates stand |
| Cancel | Contract card | Confirmation | 25% penalty, -3 standing, crew-days released |
| View stand report | Completion card | Field | Population, emergence, seed used |
| Set seed and rate | Drill hand-off | Seed: picker by crop and variety; acres: integer, 1 to the field's size, prefilled; rate: seeds/acre, bounded by the schema, defaulted from the variety | Population and seed used preview update; a residue-too-heavy warning appears before Confirm |

## Screens and panels

- **Drilling board card:** "Custom drilling", promise "Small-grain and cover-crop seeding crew", price range ("$28-$70/acre by demand"), next available week, capacity pill with a "small pool" note.
- **Service comparison drawer:** drilling vs planting side by side - best crops, base price, typical pool size, what each is for - so a student picks deliberately.
- **Booking wizard:** Field -> Week -> Review, with the seed and soil-temperature checklist.
- **Drill hand-off card:** seed picker, soil thermometer, "Drill field" button and a note that the crew does not supply seed.
- **Stand report:** drilled population, emergence outlook, residue note and seed used.

## Feedback and consequences

- **Before booking:** quote, total, crew-days, week, and the small-pool warning when remaining crew-days are low.
- **Before drilling:** soil temperature, seed availability, residue too heavy for the drill? and a stand preview.
- **After drilling:** stand report and two ledger lines.
- **Never:** a paid booking creating a crop; the hand-off is always visible until the field is drilled.
- The price strip shows that drilling is cheaper than planting but may not have room in the best week.
- **In-dialog receipt:** booking ends with a receipt (week, crew-days, cost, "drill not done") and drilling with a second (stand established, seed used, crew and seed cost lines); each stays until dismissed and the hand-off stays until the stand exists.
- Before Confirm the hand-off shows the deal as one block (acres x rate = seed used, seed cost, crew cost, soil temperature against the gate); nothing posts on the booking alone.

## Progression and unlocks

- Unlocks when the player first grows a small grain or cover crop, or after the planting tutorial.
- First task: book the drill crew and drill a cover-crop field.
- Later layers: spring double-booking of planting and drilling, choosing cover-crop seed, and comparing the two crews under pressure.
- Complexity comes from the shared spring window, not from extra forms.

## Failure and recovery

- **No seed:** inline "Buy seed" while the booking stays.
- **Cold soil:** "Soil too cold for drilling. Wait for the window or choose another field."
- **Peak week full:** the tighter pool means the next week may be far; show the whole 9-week scan.
- **Immediate use:** redirect to the drilling/plant action.
- **Wrong phase / external labour off:** specific copy.
- **Cancellation:** penalty and standing preview, then receipt.
- Rejections are announced and keep the contract card, seed and cash intact.

## Workers and automation

- Hired drill crew-days substitute for an owned drill and operator without double-counting.
- The plan queue can chain "book -> buy cover seed -> drill".
- Suggestions: "Cover crop window closes in 6 days and the drill pool is 2 crew-days - book now?"
- In AI mode the agent chooses drilling versus planting; the cockpit shows the price and capacity comparison behind it.

## Accessibility and comfort

- Drilling versus planting comparison is a proper two-column table with row headers, not a colour-coded diagram.
- Soil temperature and seed quantities have units and text bands.
- The hand-off card receives focus after booking; confirmations announce both costs.
- Money in dollars; rates per acre; seed in bags and plants/acre.
- Reduced motion removes seed-row animation; the stand report carries the result.
- Long quote strips scroll with keyboard and have a text summary.
- At 360 px the comparison table and the 9-week strip become labelled vertical rows with no horizontal overflow, and the hand-off buttons keep 44 px targets.
- Axe is clean for serious/critical; the comparison's headers use the services' visible names, and the pool-low chip carries its number in the accessible name ("2 crew-days left").

## Player mental model and learnability

- **Prerequisites:** the student knows what a seedbed is and has seen the planting crew, or can compare the two from the board.
- **Likely misconception:** "drilling is just cheaper planting." The service comparison drawer shows a different crop fit, a smaller pool and the same plant action.
- **First success:** book a drill week for a cover-crop field, drill it with seed, and read the stand report.
- **Teaching order:** drilling versus planting, the tight spring pool, seed and soil temperature, then the drill action.
- **Safe practice:** the comparison drawer and the quote strip are read-only, so the choice between the two crews can be studied before booking.

## Usability risks

- **Choosing drilling for a row crop** - prevention: the comparison drawer lists best crops and the field card shows the crop fit; recovery: the wizard explains the mismatch and points to planting.
- **Missing the small pool in a peak week** - prevention: the capacity pill notes "small pool" and the strip shows crew-days left; recovery: the full 9-week scan shows the next week with room, even if far.
- **Treating the booking as drilling done** - prevention: the hand-off card remains with the "Drill field" button; recovery: an immediate-use attempt is redirected to the drill action.
- **Drilling without seed or into cold soil** - prevention: the hand-off shows seed status and the thermometer; recovery: inline "Buy seed" keeps the booking.
- **A week that looks open because crew-days are unpublished** - prevention: an unknown pool reads "not published", never 0 or "open"; recovery: the scan shows the next week with a published count.
- **The quote strip overflowing on a phone** - prevention: the strip is vertical rows at 360 px, not a horizontal table; recovery: every week stays reachable by keyboard because nothing is clipped.

## Emotional experience and pacing

- **Before:** a short window and a smaller crew than planting - mild scarcity.
- **During:** deliberate comparison, since the cheaper service may be the tighter one.
- **After:** confidence in the stand report, with both cost lines clear.
- **Peak and ending:** the choice justified by price and capacity is the peak; the stand report is the ending. Remove any feeling that the two services are interchangeable.

## Juice and feedback moments

- **Service comparison** (level 1): the two-column table highlights the chosen service's row; reduced motion: same; sound: none.
- **Booking confirmed** (level 2): the hand-off card takes focus and shows the drill window; reduced motion: instant focus; sound: none.
- **Drilling** (level 3): drill rows appear and the population count settles; reduced motion: final stand values; sound: seed metering tick, opt-in.
- **Pool-low warning** (level 1): the remaining crew-days chip turns amber with a book-now hint; reduced motion: static chip; sound: none.

## Open questions

- Can a student articulate why drilling is cheaper yet may be the wrong choice in the best week?
- Should the comparison drawer open automatically the first time both services are visible?
- Is the smaller pool always a fair trade for the lower price, or should the UI say so explicitly?

## Acceptance criteria

- [ ] A student can tell drilling from planting and justify the cheaper service.
- [ ] Booking then drilling is two clear steps, with the hand-off never lost.
- [ ] The smaller crew pool is visible as remaining crew-days before booking.
- [ ] Seed and soil temperature gate the drilling action with plain-language messages.
- [ ] The stand report and both cost lines are inspectable in the journal.
- [ ] A full week offers the next available week across the full scan.
- [ ] Cancelling previews penalty and standing and leaves seed intact.
- [ ] The comparison drawer names both services by their visible names and no raw tool name appears on the hand-off.
- [ ] Booking and drilling each end in an in-dialog receipt, and the hand-off stays until the stand exists.
- [ ] Acres and seeding rate are bounded, unit-labelled and defaulted; an unpublished crew-day count reads "not published", never 0.
- [ ] At 360 px there is no horizontal overflow, the 9-week strip is keyboard-scrollable, and targets meet 44 px.
- [ ] Axe is clean for serious/critical and a test names the smaller-pool trade-off and the no-crop-without-drill rule.

## Core dependencies (out of scope)

- Drilling-versus-planting agronomy, emergence and residue handling are engine-owned. The UI translates their outcomes.
- Cover-crop benefits (erosion, nutrients, grazing) are separate core systems; this prompt only shows what exists.
- Whether drilling and planting should share one crew pool or two is a simulation design question; the UX reflects the configured pool.
