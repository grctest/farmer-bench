# Harvest-logistics farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/33-harvest-logistics-farmer.md`. Focus: the Guided Farm experience of coordinating combines, grain carts, custom crews and straw fate through a full harvest.

## Player fantasy

You are the voice on the radio during harvest: one combine is waiting, a cart is in the wrong field, and a crew is booked for the wrong week. You want to feel the whole harvest as one machine you keep fed - and to see exactly where a waiting minute came from, so the next window runs better.

## Goals

- **Keep the combine cutting**: assign grain carts to the right combine at the right time and see starvation risk before it costs a pass.
- **Book crews honestly**: compare a fixed-price custom crew with a regional contractor booking, on non-overlapping dates, with the cash impact shown.
- **Decide straw fate per field**: bale, chop or graze, with the residue, nutrient and erosion consequence in plain numbers before you commit.
- **Reconcile the harvest**: one ledger view of crew cost, contractor expense, fuel, wear and harvested value.
- **Learn the trade-off**: a season recap that compares a coordinated harvest with a starved one.

## Where it appears

- **Guided Farm:** a Harvest desk on the farmstead map; a harvest board of field cards (ready, cutting, waiting, cart assigned); a crew calendar; a straw-fate drawer on each harvested field; suggestion cards ("Field 3 is ripe and no cart is assigned"); journal and inbox lines.
- **Manual:** the field-work and machinery tool groups - harvest status, cart assignment, crew booking, straw fate - with field, machine and crew pickers instead of free-text ids.
- **AI cockpit:** a harvest view listing the calls made (status, cart, crew, straw), the state deltas, and any rejected call with its code.

## Core loop

1. **Notice** the harvest board: which fields are ready, which combine is cutting, which is waiting on a cart, and what the weather window says.
2. **Choose** the bottleneck: assign a cart, move a cart, book a crew, set straw fate.
3. **Confirm** after a preview that names the machine, the field, the cost and the wait it should remove.
4. **See** the result: the board updates, the journal posts a line, and the cost appears on the harvest ledger.
5. **Plan** the next window - next field, next crew slot, next straw decision - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the harvest board | Harvest desk | - | Shows readiness, cutting state, cart links and starvation badges per field |
| Assign a grain cart | Field card > Assign cart | Cart, combine/field | Links the cart to the field; the wait badge clears or shows an honest "no measured effect yet" note |
| Move a cart | Cart chip > Move | Destination field | Reassigns the cart and shows the field it leaves |
| Book a custom crew | Crew calendar > Book crew | Date window, fields, crew | Reserves the window, previews the fixed cost, refuses overlap |
| Hire a regional contractor | Crew calendar > Contractor market | Start day, days, book-only toggle | Books regional capacity; shows the quote and when cash posts |
| Cancel a booking | Booking row > Cancel | Booking | Shows the cancellation penalty before confirm; releases the window |
| Set straw fate | Field drawer > Straw | Bale / chop / graze | Records the choice and shows the residue consequence where the engine publishes it |
| Read standing | Harvest desk > Reputation chip | - | Shows contractor standing and how it affects terms |

- Cart, combine/field, crew and contractor are pickers from the farm's live entities (cart with its current field, field with readiness, crew with its open windows), never typed ids; the crew booking window is a date-range picker that marks overlapping bookings as unavailable with the conflicting booking named.
- Contractor days is a bounded whole-number stepper (1 to the horizon, default 1) with a day unit; the book-only toggle states what it does in one line.

## Screens and panels

- **Harvest strip (always visible):** day, weather window, combines cutting, combines waiting, carts assigned, crew bookings this week, cash spent this harvest.
- **Field card:** crop and readiness, moisture, acres, machine assigned, cart assigned, starvation badge with a reason, straw-fate chip, next enabling action.
- **Harvest board:** one row per field, sorted by bottleneck, with a "waiting" filter.
- **Crew calendar:** a two-week grid with booked windows as solid blocks, open windows as outlines, and a conflict state when two bookings overlap; a list toggle carries the same data.
- **Crew booking dialog:** crew name, price, window, fields, expected acres per day, a "what this does not include" note, and the cash line.
- **Straw drawer:** three choices with one-line consequences, a residue meter, and a note when nutrient or erosion accounting is not yet available.
- **Harvest ledger:** crew, contractor, fuel, wear, repair, harvested bushels and value - each line with a source.
- **Empty state:** "Nothing ready to harvest. The harvest board fills when a field reaches maturity; the field card shows the readiness date."

## Feedback and consequences

- **Before commitment:** the cart assignment names the combine's wait it should remove; crew booking shows the fixed cost, the window and any overlap; straw fate shows the residue consequence.
- **After commitment:** a journal line in plain words ("Booked Northside Crew on Field 2, Sep 14-16, $2,400"), an inbox entry linking to the booking, and the ledger line.
- **Warnings:** two crews in the same window; a cart on a combine that is not cutting; straw fate on a field not yet harvested; a booking outside the horizon.
- **Honest gaps:** when the engine only raises an alert and does not change throughput, the card says "Starvation risk: alert only - lost bushels are not measured yet" instead of inventing a percentage.
- **Never hide:** the cancellation penalty, the difference between a fixed crew price and a contractor quote, or an item that is booked but not confirmed.
- **In-dialog receipt:** a cart assignment, crew booking or straw-fate choice ends on a receipt stage inside the same dialog - what was set, the cost posted or the wait removed, and the ledger line - with "Do another" for the next field.
- **Deal visible before commitment:** the crew dialog shows the fixed cost, the window, the fields and expected acres per day, and what it does not include; the straw drawer shows the residue consequence; the cart assignment names the combine wait it should remove - all before the confirm button.

## Progression and unlocks

- **New player:** one ripe field, one combine, one cart; the board teaches "watch the wait, assign the cart".
- **Mid game:** a second combine, the crew calendar and straw fate; starvation becomes a real scheduling puzzle.
- **Later:** multiple crews, the contractor market, reputation, and a multi-window harvest across many fields.
- **Unlock rule:** the crew calendar opens after the first self-harvested field; straw fate opens once a harvest completes.

## Failure and recovery

- "This cart is already assigned to another combine. Move it or pick a free cart." -> the cart row offers "Move here".
- "That crew is booked on those days. The next open window is Sep 17-19." -> jump to the calendar at that window.
- "This field is not ready. Earliest harvest: 3 days." -> show the readiness date and a "Plan for this date" chip.
- "The booking was cancelled; a $240 penalty posted." -> link to the ledger line.
- Every refusal stays in the journal with the reason, the inputs kept, and the next valid action.

## Workers and automation

- Crew and operator assignments appear on the harvest board as named chips with hours and the fields they cover.
- The plan queue can stage "book crew -> harvest Field 2 -> chop straw" as a chain, with each step showing what it waits on.
- Automation, when owned, shows condition and last run, and never hides the manual button.

## Accessibility and comfort

- Full keyboard path: map -> Harvest desk -> board row -> action -> dialog -> confirm; focus is trapped in dialogs and restored on close.
- No colour-only bottleneck: waiting, ready and booked each carry an icon and a word.
- Units everywhere with tabular figures: acres, bushels, $/acre, crew-days.
- The calendar has a list view with the same booking data for screen readers.
- Reduced motion stops the board reordering animation; the new order appears instantly.
- 8th-grade copy; "starvation", "custom crew" and "straw fate" are explained on first use.
- At 360 px the crew calendar falls back to its list view with the same booking data, the field cards stack in one column, and no horizontal overflow appears; calendar blocks and row verbs are 44 px targets.
- Axe is clean (no serious/critical) on the harvest board and the crew booking dialog; each booking row's accessible name matches its visible text ("Northside Crew, Sep 14-16, $2,400"), and the icon-plus-word states carry meaning without colour.

## Player mental model and learnability

- **Prerequisites:** a combine cuts only while moving; a cart carries grain away; a crew is people and machines you pay; straw is what remains after grain.
- **Likely misconception:** assigning a cart is enough. The board must show that the cart has to be there before the combine fills, and that a booked crew is not a harvested acre until the window is worked.
- **First success:** assigning a cart to a waiting combine and watching the wait badge clear.
- **Teaching order:** readiness, then cart assignment, then crew booking, then straw fate, then the ledger.
- **Safe practice:** practice mode with a two-field harvest; a crew booking can be cancelled before its window with the penalty shown, and straw fate can be rehearsed before it posts.

## Usability risks

- **A cart is assigned but never arrives** - prevention: the field card shows the cart link and any arrival estimate the engine publishes, or says "arrival time unavailable"; recovery: reassign or add a second cart, with the reason kept on the card.
- **Two crews are booked into one window** - prevention: the calendar refuses overlap and highlights a conflict before confirm; recovery: cancel one with its penalty shown.
- **A fixed crew price is read as the whole cost** - prevention: the dialog separates crew price, fuel and wear and labels what is not included; recovery: the harvest ledger reconciles every line.
- **A starvation alert is trusted as a measured loss** - prevention: the badge says "alert only" when the engine has no throughput effect; recovery: the season recap reports only measured differences.
- **A booking option is disabled with no visible reason** - prevention: a crew or date that cannot be chosen stays in the picker with the conflict written under it ("booked Sep 14-16"); recovery: the calendar opens at the next open window.
- **A cart wait estimate is dressed as settled** - prevention: any arrival or wait figure is labelled "(estimate)" and the badge says "no measured effect yet" when the engine publishes none; recovery: the post-harvest board shows what actually happened.

## Emotional experience and pacing

- **Before:** the pressure of a ripe field and a short window.
- **During:** focused radio-operator calm - one bottleneck at a time, each choice visibly removing a wait.
- **After:** satisfaction when the last field is in and the ledger balances; a sober note when a booking penalty posts.
- **Peak and ending:** the peak is the first combine that never stopped because you kept it fed; the ending is the harvest ledger and the straw map. Remove the feeling of spinning plates: never more than three bottlenecks on the board at once.

## Juice and feedback moments

- **Cart connects** (level 2): the wait badge drains and the cart chip locks to the combine; reduced motion: the badge flips with a 150 ms highlight; sound: a short radio click, opt-in.
- **Crew booked** (level 2): the calendar block fills and the cost line settles; reduced motion: static block and final cost; sound: one confirm tone, opt-in.
- **Harvest complete** (level 3): the last field turns to stubble and the ledger totals count to their settled values; reduced motion: final totals; sound: a combine winding down, opt-in.

## Open questions

- Does a starvation minute need a visible cost, or is the alert enough for a first harvest?
- Should crew bookings be days or half-days - does the calendar need shifts?
- Is straw fate best taught on the field drawer or in a single after-harvest review screen?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The harvest board names the bottleneck on each field and offers the enabling action.
- [ ] A cart assignment shows the wait it removes, or an honest "no measured effect yet" state.
- [ ] Crew bookings cannot overlap without an explicit conflict warning and a penalty preview.
- [ ] Straw fate shows its residue consequence before commit, and says when nutrient or erosion accounting is unavailable.
- [ ] The harvest ledger reconciles crew, contractor, fuel and wear against the journal.
- [ ] No raw tool name, engine id or JSON appears on the board, the calendar or a booking dialog; fields, carts and crews are shown by name.
- [ ] Every number in a booking dialog is bounded and unit-labelled (days, acres, $), and the fixed crew price is visually separated from fuel and wear.
- [ ] The current cart and crew state sits next to the choice, and an "alert only" badge is never rendered as a measured percentage.
- [ ] A booking ends in an in-dialog receipt, and a test names it: booking an overlapping window is refused with the conflicting booking named.

## Core dependencies (out of scope)

- Scheduler capacity and work-order execution are engine authority; the UI reads their state.
- Cart starvation effects on throughput, straw residue and nutrient return are engine models; the UI must not compute them.
- Contractor capacity, reputation pricing and Night settlement of bookings are engine rules.
- Harvest yield, machine wear and fuel settlement are engine truth.
