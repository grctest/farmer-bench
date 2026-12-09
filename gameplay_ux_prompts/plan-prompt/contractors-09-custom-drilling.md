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

## Acceptance criteria

- [ ] A student can tell drilling from planting and justify the cheaper service.
- [ ] Booking then drilling is two clear steps, with the hand-off never lost.
- [ ] The smaller crew pool is visible as remaining crew-days before booking.
- [ ] Seed and soil temperature gate the drilling action with plain-language messages.
- [ ] The stand report and both cost lines are inspectable in the journal.
- [ ] A full week offers the next available week across the full scan.
- [ ] Cancelling previews penalty and standing and leaves seed intact.

## Core dependencies (out of scope)

- Drilling-versus-planting agronomy, emergence and residue handling are engine-owned. The UI translates their outcomes.
- Cover-crop benefits (erosion, nutrients, grazing) are separate core systems; this prompt only shows what exists.
- Whether drilling and planting should share one crew pool or two is a simulation design question; the UX reflects the configured pool.
