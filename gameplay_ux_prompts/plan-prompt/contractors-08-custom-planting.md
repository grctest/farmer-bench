# Custom planting - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-08-custom-planting.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The planting window is open, you don't own a planter, and every day of delay costs yield. You reserve a planting crew - and then you still have to put seed in the ground yourself. The crew is capacity; the crop is the result of your seed and your soil.

## Goals

- Let the player book planting capacity early, then complete the actual planting as a separate step.
- Make the enabling path obvious: a booking alone never creates a stand; `plant field` does.
- Teach the real gates: seed on hand, soil temperature, frost and moisture.
- Keep the economics honest: the hire and the seed are separate costs, and the stand outcome is visible.
- Keep the relationship: standing changes crew access, not price.

## Where it appears

- **Guided Farm:** Field card "Planting window open" with soil temperature; Contractor Board "Custom planting"; plan-queue card "Crew booked - Next: plant field"; planting report with stand count.
- **Manual:** Machinery -> Hire contractor (service: planting); quotes and capacity; plant_field form with seed picker; soil-temperature panel.
- **AI cockpit:** the trace shows the agent booking capacity, being redirected to plant field, buying or selecting seed, waiting for soil temperature, and executing the planting. A decision line records the rejection and redirect.

## Core loop

1. **Notice** - a field card shows the planting window, soil temperature and "No planter - hire or own".
2. **Check** - open the field panel: seed inventory, soil temperature, frost risk and the optimum window.
3. **Book** - open the planting crew board, compare weeks, and reserve crew-days for the target week.
4. **Plant** - the booking card says "Next: plant field". Choose seed and confirm; the plant action consumes seed and establishes the stand.
5. **Review** - read the stand report (population, emergence outlook), and reconcile the crew cost plus seed cost. Next: scout emergence or rebook if the window slipped.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect field | Field card | Field | Window, soil temp, seed, moisture |
| Open planting crew | Contractor Board | - | Quotes and capacity |
| Compare weeks | Quote strip | Week | Rate, booked share, crew-days |
| Book crew | "Book this week" | Field, acres, week, offer | Reserves crew-days; locks cost |
| View booking | Plan queue | - | Status, next enabling step, reminder |
| Buy seed | Shop | Crop, variety, bags | Seed lots appear in inventory |
| Plant field | Booking card / field card | Field, seed, acres, depth/population | Consumes seed; creates stand |
| Cancel | Contract card | Confirmation | 25% penalty, -3 standing, crew-days released |
| View stand report | Completion card | Field | Population, emergence, seed used |
| Plant the field | Hand-off card | Field prefilled; seed: picker by crop and variety with bags on hand and price; acres: integer, 1 to the field's size; depth and population under "More options" with schema bounds | The stand preview updates; "Plant field" is disabled only with a visible reason (no seed, too cold) and the booking stays |

## Screens and panels

- **Planting board card:** "Custom planting", promise "Reserves a planting crew - you still plant the field", price range ("$32-$80/acre by demand"), next available week, capacity pill.
- **Booking wizard:** Field -> Week -> Review. Review carries a "What happens next" checklist: seed on hand, soil temperature, plant field.
- **Planting hand-off card:** a persistent card with a big "Plant field" button, seed picker and a soil-temperature thermometer.
- **Stand report:** population vs target, emergence forecast, seed used, and a link to the field scouting view.
- **Seed picker:** crop, variety, bags, cost, and a "not enough seed" inline state with a Shop link.
- **Contract card:** "Crew booked Week 6 - 3 crew-days - $X. Planting: not done."

## Feedback and consequences

- **Before booking:** quote, total, crew-days, week, and a note that the crew does not include seed or the planting action.
- **Immediate-use attempt:** a friendly rejection: "The crew is booked, but planting happens on the field. Use Plant field." with the button.
- **Before planting:** soil temperature, frost risk, seed available, and a preview of the stand.
- **After planting:** stand report plus two separate ledger lines (crew expense and seed cost) that the journal reconciles.
- **Never:** a paid booking producing a crop without the plant action.
- **In-dialog receipt:** booking and planting get separate receipts - booking: week, crew-days, cost, "planting not done"; planting: stand established, seed used, crew cost and seed cost as two lines - each stays until dismissed with "Plant another field".
- The hand-off shows the deal before Confirm (seed bags x price, acres, population target, soil temperature against the gate) as one block, so both costs are seen before either posts.

## Progression and unlocks

- Unlocks when a field enters its planting window and the farm lacks a planter, or through the "Planting season" tutorial.
- First task: book a crew, buy seed and plant one field.
- Later layers: juggling several fields in the same window, choosing varieties by soil temperature, and comparing hired versus owned planting.
- Complexity grows with the number of fields and the weather, not with menu depth.

## Failure and recovery

- **No seed:** "You have no seed for this crop. Buy seed" (deep link) while the booking stays valid.
- **Cold soil:** "Soil is too cold to plant (e.g. 8 C). The window opens around day X." Keep the booking and offer to wait or plant with a risk warning if the engine allows.
- **Immediate use:** redirect to plant field, never a silent charge.
- **Peak week full:** next available week.
- **Wrong phase / external labour off:** specific copy and next action.
- **Cancellation:** penalty and standing preview, then receipt; the booking is gone but seed is untouched.
- **Blocked planting:** the booking remains recoverable rather than paid and forgotten.

## Workers and automation

- Hired crew-days substitute for an owned planter and operator without double-counting.
- The plan queue can chain "book -> buy seed -> plant" with one preview, but each step shows its own cost.
- Suggestions: "Field 1 soil is at 12 C and seed is in the shed - plant this week?"
- In AI mode the agent may book, plant or wait; the cockpit shows the rejection/redirect and the soil gate.

## Accessibility and comfort

- Soil temperature has a numeric value, a unit and a labelled band; never colour alone.
- The hand-off card is reachable from the plan queue and the field card, and focus moves to "Plant field" after booking.
- Confirmation announces crew cost and seed cost separately.
- Money in dollars; seed in bags and population in plants/acre with units.
- Reduced motion removes sprout animations; the stand numbers carry the result.
- Forms keep required fields first and collapse advanced depth/population controls.
- At 360 px the hand-off card and seed picker stack with no horizontal overflow, and "Plant field" stays a full-width 44 px target.
- Axe is clean for serious/critical; the thermometer exposes its value as text ("Soil 12 C - in the window") and seed options are named by variety, never by lot id.

## Player mental model and learnability

- **Prerequisites:** the student has a field in its planting window, seed or a shop, and knows a planter is a machine.
- **Likely misconception:** "booking the planting crew plants the field." The booking card says "Next: plant field" and the hand-off card carries the actual action.
- **First success:** book a week, buy seed, and plant one field, then read the stand report with population and emergence outlook.
- **Teaching order:** window and soil temperature, booking capacity, seed choice, then the plant action and stand report.
- **Safe practice:** the booking preview lists the "What happens next" checklist, so a student sees seed, soil temperature and plant field before paying.

## Usability risks

- **Assuming the booking planted the crop** - prevention: the hand-off card with a big "Plant field" button stays visible until planted; recovery: an immediate-use attempt gets "The crew is booked, but planting happens on the field. Use Plant field."
- **Planting with no seed** - prevention: the seed picker shows a "not enough seed" state before confirm; recovery: the inline Shop link keeps the booking and the field intact.
- **Planting into cold soil** - prevention: the soil thermometer shows the value against the gate; recovery: the booking stays and the player can wait or choose a warned planting if the engine allows.
- **Losing costs in the ledger** - prevention: the journal keeps crew expense and seed cost as two lines; recovery: the stand report reconciles seed used with the cost.
- **A seed shortage as a silent disabled button** - prevention: the picker states bags on hand, bags needed and the shortfall before Confirm; recovery: the inline Shop link keeps the booking.
- **A booked week read as a guaranteed planting date** - prevention: the card calls the week capacity, not a date the crop will be in; recovery: the hand-off stays until the stand exists.

## Emotional experience and pacing

- **Before:** time pressure - the window is open and every delayed day costs yield.
- **During:** focused logistics - capacity, seed and soil temperature in one flow.
- **After:** satisfaction at a stand report with population near target.
- **Peak and ending:** the planting confirmation with the stand established is the peak; the stand report is the ending. Remove the feeling that the crew alone made the crop.

## Juice and feedback moments

- **Booking confirmed** (level 2): the plan-queue card shows "Crew booked - Next: plant field" and focus moves to the hand-off card; reduced motion: instant focus, no slide; sound: none.
- **Planting** (level 3): seed rows draw across the field and the population counter settles; reduced motion: final stand numbers; sound: seed drum rattle, opt-in.
- **Cold-soil gate** (level 1): the thermometer turns amber with the day the window opens; reduced motion: same; sound: none.
- **Stand report** (level 2): population versus target bars fill with a plain-language verdict; reduced motion: final bars; sound: none.

## Open questions

- Do students buy seed before or after booking, and should the wizard nudge the order?
- Is a cold-soil planting with a yield penalty better for learning than a hard block?
- Should the stand report open automatically or wait for the player to ask?

## Acceptance criteria

- [ ] A student can book a planting crew and then plant the field without guessing that these are two steps.
- [ ] The UI rejects immediate use and names the planting action.
- [ ] Seed and soil temperature are visible before planting.
- [ ] The stand report and two cost lines appear in the journal after planting.
- [ ] A booking with no seed or cold soil remains recoverable, not wasted.
- [ ] Cancelling previews penalty and standing and leaves seed untouched.
- [ ] Paying more cannot add crew-days.
- [ ] The hand-off shows the deal before Confirm and booking and planting each end in their own in-dialog receipt.
- [ ] Seed is a picker named by crop and variety with bags on hand; acres are bounded and prefilled; depth and population collapse under "More options" with schema bounds.
- [ ] A disabled "Plant field" always states its reason in text, and no seed or cold soil leaves the booking recoverable.
- [ ] At 360 px there is no horizontal overflow, targets meet 44 px, and the path from booking to hand-off to receipt is keyboard-complete with Escape and focus return.
- [ ] Axe is clean for serious/critical, no lot id or tool name appears on the hand-off, and a test names the rejection-and-redirect.

## Core dependencies (out of scope)

- Stand establishment, emergence, population and depth quality are engine-owned. The UX shows their outcome; it does not redesign them.
- Whether a cold-soil planting is allowed with a yield penalty or fully blocked is a core rule; the UI adapts to either.
- Seed genetics and variety catalogs are separate content systems; the picker reads what exists.
