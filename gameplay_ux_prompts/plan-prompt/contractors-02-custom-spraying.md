# Custom spraying - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-02-custom-spraying.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I don't own a sprayer, but I can line up a crew and get the field covered properly." The player feels the two-step rhythm of real custom work: book the crew, then actually apply the spray with the label, weather and pollinator rules respected.

## Goals

- Make the enabling-tool relationship unmistakable: hiring a spray crew secures capacity; it does not spray the field. The player must book a window and then run the application.
- Let the player discover the service, read the 8-week quotes (900¢/acre base, peak week 16, capped at 2,250¢/acre), scan nine weeks ahead and book a field in phase M/A/E.
- Keep the real application gates in front of the player: product label, PHI/REI, applicator certification, calibration, wind, humidity/leaf wetness and pollinator hazard.
- Show capacity, reputation (0.8–1.2×), locked cost and the 25% cancellation penalty honestly.
- Never let a paid booking become a dead end: after the booking, the "Apply spray" task is always visible with its window.

## Where it appears

- **Guided Farm:** a "Pest pressure in Field 2" card whose recommended flow is Scout → Book crew window → Apply spray; a checklist with the two steps; a warning card if the player tries to spray without a booked crew.
- **Manual:** Market → Contractors → Custom spray; More Tools index for contractor market, hire contractor and spray field; the spray planner with product, weather and label panels; My Bookings; Reputation.
- **AI cockpit:** the model's booking call, the enabling spray call, any label or weather refusal, and the final crop outcome.

## Core loop

1. The player scouts a pest or disease and decides a spray is needed.
2. They open the contractor market, read the quote and capacity, and book a crew for a week and field.
3. The booking appears as "Spray window booked"; the next task is "Apply spray" with the booked field and window.
4. They open the spray planner, choose a labelled product, check PHI/REI, wind, humidity and pollinator conditions, and submit.
5. The application consumes the booking, moves pest/disease state, posts the cost once and shows the result. They honour the booking or cancel with the penalty.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View quotes | Contractor Market | Service | 8-week quotes, booked share, peak week |
| Book crew | Hire form | Field, acres, week, offer | Booking with locked cost and crew-days |
| Apply spray | Spray planner | Field, product, rate, booking | Application gate checks; spray executed or refused |
| Check label/weather | Planner panels | Product, field | PHI/REI, wind, humidity, pollinator hazard |
| Cancel booking | My Bookings | Confirmation | 25% penalty; −3 standing; capacity released |
| Honour booking | Application complete | None | +2 standing; booking closed |
| View standing | Reputation panel | None | Score and capacity multiplier |

- Both steps are bounded forms: field is a picker with crop and pest pressure, acres prefilled, week from the calendar, offer at or above the quote in ¢/acre; the planner's product is a labelled picker, rate is bounded to the label range with a unit, and wind, humidity and leaf wetness are read from the weather panel as values with acceptable ranges - gate inputs are never typed blind.

## Screens and panels

- **Two-step task card:** Step 1 "Book crew window" with a check when done; Step 2 "Apply spray" disabled until Step 1 completes, with the reason shown.
- **Contractor market card:** spray service with base rate, peak week, crew-day pool, quote range and capacity.
- **Quote chart and capacity calendar:** same pattern as other contractor services, with week 16 marked.
- **Booking dialog:** field picker with crop and pest pressure, acres, crew-days, quote, minimum offer, total and cancellation penalty preview.
- **Spray planner:** product picker with label summary, rate calculator, PHI/REI countdown, weather panel (wind, humidity, leaf wetness, rain forecast), pollinator card with hive proximity, applicator certification line, calibration status and a final review.
- **Application receipt:** the gates that passed, the booking consumed, pest/disease change, residue note, ledger line and standing effect.
- **Blocked application panel:** the exact gate that failed, why, and the next valid action (wait for wind, choose another product, log certification, book another week).

## Feedback and consequences

- **Before booking:** quote, total, penalty, capacity and the plain sentence "This books a crew. You will still need to apply the spray."
- **After booking:** a persistent "Apply spray" task with the window and field, plus a journal line.
- **Before application:** the full gate checklist with green/amber/red states and text reasons; the player can see what will block before submitting.
- **After application:** a single ledger post, the booking consumed, pest/disease movement, and the standing gain.
- Attempting to spray without a booking shows "Book a spray crew first" and links to the market, without charging anything.
- Attempting to book when a booking already exists shows the existing window instead of double-booking.
- **In-dialog receipt:** the application ends with a receipt listing each gate and its value (label, PHI/REI date, wind, humidity, pollinator buffer), the booking consumed, the pest/disease change, the single ledger post and the standing change; a refused application ends with the failed gate and the next valid action, keeping the booking.
- **Deal visible before commitment:** the final review repeats booked week and field, product and rate, total cost, the gates that will be checked and the withdrawal window that starts after application, so the consequence is on screen before Submit.

## Progression and unlocks

- Appears when the player first faces a pest or disease without a qualified owned sprayer. The first cycle is guided through both steps; later the player manages multiple fields, product choice and pollinator windows.
- Reputation and certification (applicator) grow as long-term constraints.

## Failure and recovery

- **No booking:** explain and link to booking; nothing is applied.
- **Window missed:** the booking shows expired with options to rebook (booking cost handled by the rules) and no silent loss.
- **Label or PHI violation:** the gate explains the product, the interval and the earliest date.
- **Weather block:** show the current values, the required range and a forecast hint.
- **Pollinator hazard:** warn with hive proximity and offer a low-drift window or another product.
- **External labour disallowed:** the booking is disabled with the enabling rule.
- **Cancellation:** preview penalty and standing loss; confirm explicitly.
- Every refusal is non-destructive and keeps the booking recoverable.

## Workers and automation

- The hired crew substitutes for an owned sprayer and operator; the crew panel shows the booked crew and the application task.
- Batch staging can book several fields in one round; the batch preview lists each field's cost and week.
- The AI cockpit shows the model's booking and application calls with every gate result, so a viewer can see whether it respected the label and weather.

## Accessibility and comfort

- The two-step card uses text states ("Done", "Next", "Blocked: no booking") rather than colour alone.
- Gate states are icon + label + reason; the checklist is a real list with headings.
- Weather values carry units and acceptable ranges.
- The planner is keyboard operable with focus management across panels.
- Charts have data tables; reduced motion removes transitions.
- At 360 px the two-step card and planner panels stack (each gate as a labelled row) with no horizontal overflow; Book crew and Apply spray stay 44 px targets, and axe reports no serious or critical violations with the planner open.
- Names match visible content: a gate is announced as "Pollinator buffer - amber - hive 120 metres from field, minimum 60 metres", matching its visible label and reason.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a pest or disease and knows a spray needs a product and a window.
- **Likely misconception:** "booking the spray crew sprays the field." The two-step card says it plainly: hiring secures capacity, then the player runs the application.
- **First success:** book a crew window, then complete the "Apply spray" task with all gates green and see the pest/disease state move.
- **Teaching order:** why a spray is needed, booking capacity, reading label and weather gates, then submitting the application.
- **Safe practice:** the gate checklist shows green/amber/red before submission, so a student can fix a red gate without spending anything.

## Usability risks

- **Stopping after booking** - prevention: the "Apply spray" task persists with field and window after the booking; recovery: the task card links straight to the planner and the booking stays until used.
- **Submitting with a PHI/REI violation** - prevention: the gate panel shows the product interval and the earliest date; recovery: the planner names the failing gate and keeps the booking for another product or date.
- **Spraying a blooming field near hives** - prevention: the pollinator card shows hive proximity before submit; recovery: the warning offers a low-drift window or another product.
- **Double-booking the same field** - prevention: an existing booking is shown instead of a second form; recovery: the player is sent to the existing window.
- **A red gate blocks Submit with no visible reason** - prevention: every gate row states its rule and the exact failing value; recovery: the row links to the fix (another product, a later date, log certification, another week).
- **The PHI is read as safe because the spray happened today** - prevention: the countdown reads "Earliest harvest day 18 (PHI 7 days)" and harvest stays blocked until then; recovery: the planner keeps the booking for another product or date.

## Emotional experience and pacing

- **Before:** responsibility - a pest is spreading and a spray is a real decision.
- **During:** careful checklist work at the planner, where each gate is a reason, not a colour.
- **After:** competence when the application receipt shows the gates that passed and the treatment result.
- **Peak and ending:** the moment all gates turn green before submission is the peak; the application receipt is the ending. Remove any feeling that a booking alone solved the problem.

## Juice and feedback moments

- **Two-step card progress** (level 1): step 1 checks off and step 2 enables with its reason; reduced motion: same text states; sound: none.
- **Gate checklist** (level 1): each gate flips with an icon, label and reason; reduced motion: same; sound: none.
- **Application receipt** (level 2): the receipt lists passed gates, the booking is consumed and cost posts once; reduced motion: final receipt with a highlight; sound: soft spray hiss, opt-in.
- **Pollinator hazard** (level 1): the hive marker pulses once in amber with the hazard text before submit; reduced motion: static amber card; sound: none.

## Open questions

- Do students book a crew and then wander off, or is the persistent task enough?
- Is the gate checklist (up to eight gates) too heavy before the first spray, and should it collapse?
- Should a missed window refund part of the booking, and does the current copy make that clear?

## Acceptance criteria

- [ ] A student understands that hiring a crew does not spray the field.
- [ ] The "Apply spray" task is always visible and linked after a booking.
- [ ] The label, PHI/REI, weather and pollinator gates are explained before submission.
- [ ] The cost is posted once and the settlement shows the application, not just the booking.
- [ ] The quote, total and cancellation penalty are previewed.
- [ ] Every block names the exact gate and a next action.
- [ ] Standing changes are shown and the capacity multiplier is explained.
- [ ] Field, week, offer, product and rate are pickered or bounded controls with units and defaults; weather gates show values and ranges.
- [ ] The application ends in an in-dialog receipt with each gate's value, the booking consumed and one ledger post; a refusal keeps the booking.
- [ ] Every blocked gate names its rule, the failing value and a next valid action - never a bare disabled Submit.
- [ ] PHI/REI is shown as an earliest date, not a duration the player must compute.
- [ ] At 360 px the planner does not overflow, and axe is clean with the planner open.

## Core dependencies (out of scope)

- Crew pools, quote curves, reputation and settlement are core-owned; the UI reads the published market.
- Label, residue, weather and pollinator rules are engine-owned; the UI presents their decisions and never bypasses them.
