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

## Acceptance criteria

- [ ] A student can book a planting crew and then plant the field without guessing that these are two steps.
- [ ] The UI rejects immediate use and names the planting action.
- [ ] Seed and soil temperature are visible before planting.
- [ ] The stand report and two cost lines appear in the journal after planting.
- [ ] A booking with no seed or cold soil remains recoverable, not wasted.
- [ ] Cancelling previews penalty and standing and leaves seed untouched.
- [ ] Paying more cannot add crew-days.

## Core dependencies (out of scope)

- Stand establishment, emergence, population and depth quality are engine-owned. The UX shows their outcome; it does not redesign them.
- Whether a cold-soil planting is allowed with a yield penalty or fully blocked is a core rule; the UI adapts to either.
- Seed genetics and variety catalogs are separate content systems; the picker reads what exists.
