# Tile drainage installation - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-04-tile-drainage-installer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You spot a field drowning after spring storms, call in a specialist crew with a tile plow, and watch the water table fall. The crop survives the next downpour because the ground finally drains - but the crew is scarce late in the season, and the outlet by the creek still needs care.

## Goals

- Let the player rescue a waterlogged field through a hired tile crew and see a durable drainage benefit, not just an invoice.
- Make seasonal scarcity legible: a limited weekly crew pool, peak demand, and a quote that rises when a week is popular.
- Teach stewardship: tiling is not a one-time fix; storms can blow the system out and the outlet needs maintenance.
- Make the relationship matter: standing with the installer changes how many crew-days you can access, never the price.
- Keep it fair: total cost, expected effect and cancellation penalty are shown before commitment.

## Where it appears

- **Guided Farm:** Field card "Standing water" alert with a "Fix drainage" verb; Contractor Board entry "Tile drainage installation"; drainage overlay on the farm map; plan-queue contract card; post-job field report; installer standing chip in the Records directory.
- **Manual:** Machinery -> Hire contractor form (service: tile drainage, field, acres, week, offer); machinery-status quote table; shared-market capacity panel; till work-order detail; field water and drainage panel.
- **AI cockpit:** the job trace shows the agent reading quotes, scanning capacity, booking or declining, and reconciling the drainage outcome. A "Contractor decisions" timeline lists quote, booked share, remaining crew-days, locked cost, phase and honour/cancel choice with a one-line rationale.

## Core loop

1. **Notice** - a field card shows standing water, a yield-risk badge and "Drainage: poor".
2. **Investigate** - open the field's drainage panel: soil moisture, days waterlogged, tiled or not, outlet condition, storm outlook.
3. **Choose** - open the Contractor Board, compare the tile crew with doing nothing or renting equipment, and read the 8-week quote strip plus the capacity calendar.
4. **Confirm** - in the booking wizard pick the field, acres (prefilled), a week and an offer at or above the quote. The preview shows crew-days, rate, total, expected drainage gain, weather risk and the cancellation penalty.
5. **Afterwards** - the contract sits in the plan queue and on the field card. When the crew completes the till work order, waterlogging drops, the field report shows the delta, and the expense lands in the journal. Next: inspect the outlet and rebook if a storm blows the system out.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect drainage | Field card -> Drainage | Field | Opens moisture, waterlogging days, outlet and tiling history |
| Open tile crew | Contractor Board card | - | Service detail with quotes and capacity |
| Compare weeks | Quote strip | Week | Shows rate, booked share and crew-days left |
| Scan for capacity | "Find a week" button | Acres | Highlights the next 9 weeks with room for the crew-days needed |
| Book crew | "Book this week" | Field, acres, week, offer | Creates a contract with locked cost and crew-days |
| Adjust acres | Booking wizard | Integer acres | Recomputes crew-days (one per 10 acres, minimum one) and total |
| Raise offer | Offer field | Rate >= quote | Never creates crew-days; may only match the quote |
| Confirm booking | Summary dialog | - | Posts the contract; expense is locked, crew-days reserved |
| Cancel booking | Contract card -> Cancel | Confirmation | Charges the 25% penalty, drops standing, returns crew-days |
| Request outlet repair | Drainage panel / alert | Field | Queues maintenance after a blowout or blockage |
| Filter and sort | Board toolbar | Field, week, price, availability | Narrows the service list |
| Set acres and offer | Booking wizard | Acres: integer, 1 to the field's size, prefilled to the whole field; offer: $/acre, prefilled at that week's quote, floor at the quote | Crew-days (one per 10 acres, minimum one) and the total recompute live; a higher offer never changes crew-days left |

## Screens and panels

- **Contractor Board card:** icon of a tile plow, "Tile drainage installation", a one-line promise ("Drains wet fields with buried tile"), a price range ("$120-$300/acre depending on demand"), next available week and a capacity pill.
- **Tile crew drawer:** headline facts (base $120/acre, peak late season, limited crew-days), the 8-week quote strip, a 9-week capacity scan, "What this does" vs "What this does not do" (it does not remove a no-till plan or fix a blocked outlet by itself), and the standing relationship meter.
- **Booking wizard (3 steps):** Field -> Week -> Review. Step 1 prefills the waterlogged field and shows a frozen/already-tiled refusal inline. Step 2 shows the quote strip and crew-days left per week. Step 3 is the confirmation summary.
- **Field drainage panel:** a small diagram of the field with wet patches, drainage lines once tiled, an outlet marker, and stats (moisture, waterlogging days, last storm, last service).
- **Plan-queue contract card:** service, field, week, acres, crew-days, locked cost, status (booked / in progress / complete / blown out / cancelled) and the next action.
- **Post-job report:** "Tile crew completed 42 acres on Field 3. Waterlogging: 6 days -> 0. Expected yield protection: high. Cost: $5,040."
- **Installer profile:** standing band, past jobs, honour/cancel history and a plain-language note that better standing means more crew-days, not cheaper ones.

## Feedback and consequences

- **Before commitment:** per-acre quote, total, crew-days, week, weather risk, expected drainage benefit range, comparison with owning or renting equipment, and the exact 25% cancellation penalty.
- **After commitment:** a journal line with the expense, a field delta card ("Drainage improved"), an inbox note, and a deadline for the crew's week.
- **After the job:** waterlogging and soil moisture visibly move; the field's yield-risk badge softens; the expense is reconciled against cash.
- **Never:** show "booked" as "drained". Between booking and completion the field keeps its old drainage state and the UI says so.
- If a storm blows out the tile or the outlet clogs, the alert names the damage, the cost and the repair action rather than silently removing the benefit.
- **In-dialog receipt:** confirming ends in the booking dialog itself - week, acres, crew-days, rate, total, the 25% penalty restated, and the note that the field is unchanged until the crew finishes - with "Book another week" and "Done"; it stays until dismissed. Cancelling ends in its own receipt: penalty charged ($X), standing -3, crew-days returned to Week N.
- The Review step repeats the deal next to Confirm as signed lines (acres x rate = total, cash after, penalty), so the booking is never confirmed from memory of the quote strip.

## Progression and unlocks

- Unlocks the first time a field shows standing water, or through the "Water on the land" tutorial.
- First task: book one crew for one field.
- Next layers: outlet maintenance, storm repair, a second field in the same season, and a trusted installer who can fit more crew-days into a tight week.
- Complexity grows by season, not by menu depth: spring wet fields, late-season scarcity, and repeat maintenance.

## Failure and recovery

- **Week full:** "This week's crew is fully booked (0 crew-days left). Next week with room: Week 39." with a jump button.
- **Wrong phase:** "Crews book during the working day. Advance to morning, afternoon or evening."
- **Frozen or already tiled:** "This field is frozen / already tiled. Choose another field or season."
- **Below quote:** "Your offer is below the crew's quote of $Y/acre. Raise it to book."
- **External labour disabled:** the board is hidden with a short explanation in the rules/settings panel; no empty screen.
- **Storm blowout:** an alert keeps the damaged segment visible and offers "Repair drainage"; history shows the lost benefit and the repair.
- **Cancellation:** dialog states "Cancel this booking? You pay 25% ($X) and lose 3 standing points. The crew-days return to the pool." Confirm or keep.
- Failed attempts stay on the contract card with a specific status and a next valid action; nothing is silently deleted.

## Workers and automation

- The shared crew-day calendar shows the pool, booked share and your reservation; hired crew-days stand in for an owned machine and operator, and the UI labels them "Hired crew" rather than double-counting your workers.
- The plan queue can batch a booking with its follow-up till work and outlet check, submitted in one dispatcher round.
- Suggestions surface context ("Field 3 has been wet for 4 days - book a tile crew?"), and a booked contract can be set to "remind me at the start of the crew week".
- In AI mode the agent may book, honour or cancel; the cockpit exposes the decision, the quote it read and the reason.

## Accessibility and comfort

- Wet areas use pattern plus label, not colour alone; the capacity calendar is keyboard-navigable with text alternatives for every cell.
- Every gauge (crew-days, moisture, standing) has a number and a unit; money shows as dollars with cents, rates as "$120.00/acre".
- The booking dialog traps focus, returns focus to the trigger, and announces the total and penalty in a live region on confirm.
- Reduced motion replaces water shimmer with a static icon; no essential information is carried by animation.
- Long tables collapse to stacked cards on narrow screens, and the week picker supports arrow keys.
- At 360 px the quote strip and capacity calendar stack as full-width rows with no horizontal overflow, and week cells keep 44 px targets.
- Axe scan of the board, wizard and confirm dialog is clean for serious/critical; controls are named by their visible text ("Book this week"), never by a service or field id.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card (crop, stage, standing water) and knows contractors have quotes and weeks.
- **Likely misconception:** "booked means drained." Between booking and the till work order the field keeps its old drainage state, and the UI says so.
- **First success:** book one crew for one waterlogged field and see the post-job report show waterlogging drop from 6 days to 0.
- **Teaching order:** spotting standing water, reading the quote strip and capacity, booking a week, then outlet inspection and storm repair.
- **Safe practice:** the booking wizard previews total, expected drainage gain and penalty, and nothing changes on the field until the crew completes the work.

## Usability risks

- **Booking a frozen or already-tiled field** - prevention: the wizard refuses inline at field selection with the reason; recovery: the picker stays open and offers another field or season.
- **Raising the offer to get crew-days** - prevention: the offer field states that a higher rate never creates crew-days; recovery: the standing meter explains that relationship improves access instead.
- **Losing the booked contract after a storm** - prevention: the contract card keeps a "blown out" status; recovery: the alert names the damaged segment and offers Repair drainage with the cost.
- **Reading the expense as the benefit** - prevention: the post-job report pairs cost with the waterlogging delta and yield protection; recovery: the field card's yield-risk badge updates from the same record.
- **An unpublished crew-day count read as a full week** - prevention: a week with no published pool says "capacity not published", never 0; recovery: the scan offers the next week with a published figure.
- **The expected drainage gain read as a promise** - prevention: it is labelled "expected" with a range and tied to the weather risk, never a single settled number; recovery: the post-job report shows the actual waterlogging delta beside the expectation.

## Emotional experience and pacing

- **Before:** worry - the field is drowning after spring storms.
- **During:** purposeful investigation, weighing weeks, weather risk and the comparison with owning equipment.
- **After:** relief when the water table falls and the field report shows the delta; annoyance when the outlet clogs, but with a clear repair path.
- **Peak and ending:** the crew finishing the till order and the wet patches clearing is the peak; the reconciled journal expense is the ending. Remove the feeling that the money vanished without a field change.

## Juice and feedback moments

- **Week scanned** (level 1): the quote strip highlights rate, booked share and crew-days left as text; reduced motion: same; sound: none.
- **Booking confirmed** (level 2): the plan-queue contract card appears and the field card adds the crew week; reduced motion: static card; sound: calendar stamp, opt-in.
- **Job complete** (level 3): wet patches recede on the field diagram and the report counts waterlogging days from 6 to 0; reduced motion: final diagram with a highlight; sound: soft water drain, opt-in.
- **Storm blowout alert** (level 2): the damaged segment is shown in amber with a repair action; reduced motion: static alert; sound: none.

## Open questions

- Should the drainage overlay be on by default for a waterlogged field or only when the field is selected?
- Do students understand "standing buys crew-days, not a lower price" from the meter alone?
- How likely should the first storm blowout be - early enough to teach repair, or late enough not to feel punitive?

## Acceptance criteria

- [ ] A student can get from a waterlogged field to a booked tile crew in two clicks plus the wizard.
- [ ] The 8-week quote strip and remaining crew-days are visible before booking.
- [ ] Confirmation shows field, acres, week, crew-days, total cost and the 25% cancellation penalty.
- [ ] After completion the field's drainage state visibly changes and the expense appears in the journal and inbox.
- [ ] A storm blowout or blocked outlet produces an actionable alert, not a silent loss.
- [ ] Paying more never increases available crew-days; standing changes capacity only.
- [ ] A full week explains itself and offers the next week with capacity.
- [ ] Cancelling previews the penalty and standing change, then reflects both afterwards.
- [ ] The Review step shows the deal before Confirm (acres x rate = total, crew-days, cash after, 25% penalty) and confirming ends in an in-dialog receipt that stays until dismissed.
- [ ] Acres are prefilled to the whole field and bounded to it; the offer defaults to the quote and a higher offer never adds crew-days.
- [ ] A week with no published capacity reads "capacity not published", never 0, and the expected drainage gain is labelled as an estimate with a range.
- [ ] At 360 px there is no horizontal overflow, week cells meet 44 px targets, and the wizard is keyboard-complete with Escape and focus return.
- [ ] An axe scan is clean for serious/critical and every control is named by its visible label.

## Core dependencies (out of scope)

- Water-table and drainage simulation fidelity, storm blowout probabilities, outlet maintenance intervals and crew-pool seeding are engine-owned. This prompt assumes they exist and only asks that their outcomes be visible and honest.
- Tile spacing, depth and engineering choices would need core design work; the player buys a service, not a drainage design tool.
- Whether a booked crew completes automatically or through a scheduled work order is a scheduler decision.
