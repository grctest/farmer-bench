# Custom combine harvest - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-01-custom-combine-harvest.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"My corn is ready and I don't own a combine, but the custom crew gets it off the field." The player feels the relief of a real harvest through a hired service, and the satisfaction of reading the quote curve well enough to book the right week instead of the most expensive one.

## Goals

- Let the player discover the combine harvest service, read its 8-week quote curve, find a week with crew capacity and book a real field.
- Make the seasonal rhythm legible: peak week 30 with a three-week spread means demand is highest exactly when harvest is ready; booking early into a lower-share week saves money and secures crew-days.
- Guarantee the hire is real work, not a receipt: the crew only settles a harvest on a mature stand, and the player sees grain delivered and the ledger cost reconciled.
- Teach the reputation loop: honouring a booking raises standing (+2) and expands effective capacity (0.8–1.2×); cancelling costs 25% of the locked cost and drops standing (−3).
- Keep every refusal specific and recoverable: peak exhaustion, wrong phase, immature stand, below-quote offer, missing field, external labour disallowed.

## Where it appears

- **Guided Farm:** a "Harvest ready" task card when a crop is mature and no adequate combine is owned; a guided first booking (read quote → scan weeks → pick field → confirm); a "Harvest booked" card with week and field; a settlement card comparing cost and grain.
- **Manual:** Market → Contractors → Combine harvest; More Tools index entries for contractor market, machinery status and hire contractor; the field detail harvest action; My Bookings table; Reputation panel; Work order detail.
- **AI cockpit:** the model's quote read, week scan, booking call, maturity wait, settlement and standing change in the timeline.

## Core loop

1. The player notices a mature crop and no combine of their own.
2. They open the contractor market and read the quote chart: 3,500¢/acre base, rising with booked share, capped at 8,750¢/acre, peak week marked.
3. They scan nine weeks ahead for remaining crew-days and pick a week and field.
4. They review acreage, crew-days (at least one per ten acres), offered rate versus quote and total locked cost, then confirm.
5. They wait for the stand to be mature, the crew completes the harvest work order, and the settlement card compares grain delivered with cost. They honour the booking (+2 standing) or cancel (25% penalty, −3 standing).

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View quotes | Contractor Market | Service, week range | 8-week quote table and chart with booked share |
| Scan for capacity | Booking dialog → "Find a week" | Service, start week | Next weeks with remaining crew-days |
| Book harvest | Hire form | Field, acres, week, offer ≥ quote | Booking persisted with locked cost; capacity reserved |
| View booking | My Bookings | None | Week, field, acres, service, locked cost, status |
| Honour booking | Work order completion | None | Harvest settled; +2 standing; ledger settled once |
| Cancel booking | My Bookings → Cancel | Confirmation with penalty | 25% penalty charged; −3 standing; capacity released |
| View standing | Reputation panel | None | Score 0–100, band and capacity multiplier |

- The booking form is bounded at every number: field is a picker of phase M/A/E fields (crop and maturity shown), acres are prefilled from the field and whole-numbered, crew-days are derived (at least one per ten acres) and read-only, week comes from the capacity calendar, and the offer starts at the quote with a ¢/acre unit and a floor of the minimum accepted value - no free-text field id or rate.

## Screens and panels

- **Contractor market card:** service name, base rate, peak week, crew-day pool size, current quote range and a one-line "best booked early" hint.
- **Quote chart:** weeks on the x-axis, ¢/acre on the y-axis, the ceiling line, the peak marker and the current week highlighted; a data table beneath.
- **Capacity calendar:** weeks as rows with remaining crew-days, booked share and a "you have booked" marker; unavailable weeks are disabled with a reason.
- **Booking dialog:** field picker (phase M/A/E only) with crop and maturity status, acres, computed crew-days, quote per acre, offer input with the minimum accepted value, total cost and cancellation penalty preview.
- **My Bookings table:** status chips (booked / in progress / settled / cancelled), week, field, acres, cost, standing effect.
- **Settlement card:** costs paid, tonnes delivered, grade and moisture, NAV effect, and a "was it worth it?" line comparing the cost to the grain value.
- **Maturity panel:** the stand's stage with a "Wait for maturity" state; the harvest cannot settle early.

## Feedback and consequences

- **Before commitment:** quote, minimum offer, total cost, crew-days, cancellation penalty, maturity state and the effect on standing. The player never sees a total only after booking.
- **After booking:** a calendar reservation, a work order, and a journal line. No grain has moved yet.
- **At settlement:** one ledger posting at the locked rate × acres, grain inventory and the harvest quality results; the standing gain is shown once.
- **On cancellation:** the 25% penalty is charged, standing drops, and the capacity is released; the dialog states both before confirmation.
- If the stand is not mature when the window arrives, the player sees "Waiting for maturity" and the next action (wait, or rebook if the crop will miss the crew window).
- **In-dialog receipt:** booking ends with a receipt (week, field, acres, crew-days reserved, quote × acres = locked cost, cancellation penalty) that stays until dismissed; at settlement the card is the receipt - tonnes, grade, moisture, the cost posted once and the standing change.

## Progression and unlocks

- Appears when the player first runs out of combine capacity. The first booking is guided; later the player learns to pre-book before peak week and to weigh hiring versus buying a combine.
- Reputation bands unlock more effective capacity over seasons, making the relationship a long-term asset.

## Failure and recovery

- **Peak week exhausted:** "No crew-days left in week 30" with the next available week and a book-early tip.
- **Below quote:** the form shows the minimum accepted offer and explains the quote floor.
- **Wrong phase or field missing:** the field picker explains the phase rule and keeps the dialog open.
- **Immature stand:** the booking may be allowed but settlement waits; the UI says so plainly.
- **External labour disallowed:** the hire form is disabled with the rule that would enable it.
- **Cancellation:** penalty and standing loss are previewed; cancelling is confirmed, never silent.
- Every refusal changes no cash, grain or work orders.

## Workers and automation

- The hired crew substitutes for an owned combine and operator; the crew panel shows "Hired crew: combine harvest, week 30, Field 4" and does not double-count owned labour.
- Batch staging lets several fields be booked in one round; the batch preview lists each field's cost and week.
- The AI cockpit shows the model's booking rationale beside the quote and capacity it saw, and the later settlement.

## Accessibility and comfort

- The quote chart has a full data table; peak and current week are text labels, not colour alone.
- Weeks are written as "Week 30" with dates, not bare numbers.
- Cost fields show units (¢/acre, ¢ total) and tabular figures.
- The booking dialog is keyboard operable with focus management and inline errors tied to fields.
- Cancellation is a real dialog with the consequence text, and the confirm button is not the default focus.
- Reduced motion disables chart and calendar transitions.
- At 360 px the quote chart's table scrolls inside its labelled region (not the page), the field picker and offer stepper stack with no horizontal overflow, Confirm and Cancel stay 44 px targets, and axe reports no serious or critical violations with the booking dialog open.
- Names match visible content: the offer field is named "Offer per acre, cents, minimum 3,500" and a capacity row reads "Week 30 - 2 crew-days left", matching the table.

## Player mental model and learnability

- **Prerequisites:** the student has a mature crop, no adequate combine, and knows a work order needs a machine and crew.
- **Likely misconception:** "booking the crew harvests the field." The booking reserves crew-days; the harvest settles only when the stand is mature and the crew completes the work order.
- **First success:** read the quote chart, pick a week with remaining crew-days, and see the booking appear in the calendar with locked cost.
- **Teaching order:** read the quote curve, scan capacity, book a week and field, wait for maturity, then read the settlement.
- **Safe practice:** the guided first booking walks quote → week scan → field → confirm, and the cancellation penalty is previewed before the player commits.

## Usability risks

- **Booking peak week 30 at the highest quote** - prevention: the peak marker and the "best booked early" hint sit beside the chart; recovery: the booking dialog shows the quote per week so the player can switch before confirming.
- **Expecting grain before maturity** - prevention: the booking card shows the stand stage and a "Wait for maturity" state; recovery: the settlement waits with a clear reason and the option to rebook if the window will be missed.
- **Offering below the quote floor** - prevention: the form shows the minimum accepted offer inline; recovery: the offer field explains the floor and keeps every entered value.
- **Trusting a crew cost as the whole story** - prevention: the settlement card compares cost with grain value delivered; recovery: the ledger posts once and the "was it worth it?" line reconciles both.
- **An unavailable week is disabled with no visible reason** - prevention: each unavailable week states "Fully booked - 0 crew-days left" and who holds the share; recovery: "Find a week" lists the next weeks with capacity.
- **The pre-settlement harvest value looks settled** - prevention: the estimated harvest value is labelled "estimate" and kept apart from the posted ledger line; recovery: the settlement card replaces it with the actuals and notes the difference.

## Emotional experience and pacing

- **Before:** urgency - the corn is ready and the machine is missing.
- **During:** planning focus while reading the quote curve and weighing weeks against maturity.
- **After:** relief at settlement when grain is delivered and the cost reconciles; a sting when the price was peak.
- **Peak and ending:** the combine finishing the work order is the peak; the settlement card is the ending. Remove the fear that the hire is a receipt with no work.

## Juice and feedback moments

- **Quote week selected** (level 1): the week row highlights with rate, booked share and crew-days left; reduced motion: same highlight, no slide; sound: none.
- **Booking confirmed** (level 2): the calendar fills the reserved crew-days and the work order chip appears; reduced motion: instant chips; sound: calendar stamp, opt-in.
- **Settlement** (level 3): tonnes delivered count up, the grade and moisture settle, and the cost line reconciles; reduced motion: final values with a highlight; sound: grain pour, opt-in.
- **Standing change** (level 1): the +2 or −3 shows once beside the capacity multiplier; reduced motion: same; sound: none.

## Open questions

- Do students read the quote curve as a price or as scarcity, and does the chart need a scarcity label?
- Should the maturity wait be a hard block for booking, or only for settlement?
- Is the 25% cancellation penalty enough to make students plan, or too punishing for a first booking?

## Acceptance criteria

- [ ] A student can book a combine crew without reading JSON or a tool name.
- [ ] The quote curve, peak week and remaining capacity are visible before choosing a week.
- [ ] The total cost and cancellation penalty are previewed before confirming either action.
- [ ] The harvest only settles on a mature stand and the player sees grain delivered.
- [ ] The ledger posts once and the settlement reconciles cost with grain value.
- [ ] Standing changes (+2/−3) and the capacity multiplier are explained.
- [ ] Every refusal names the cause and a next valid action.
- [ ] Peak-week scarcity is a lesson, not a dead end.
- [ ] Field, week and offer are pickered or bounded with units and defaults; crew-days are derived rather than typed.
- [ ] Booking ends in an in-dialog receipt with the locked cost and penalty; settlement ends with the actuals posted once.
- [ ] Unavailable weeks are disabled with the crew-day count and owner attribution, never a bare disabled control.
- [ ] Estimates are labelled until settlement, and an immature stand reads "waiting", not "ready".
- [ ] At 360 px the booking dialog and quote table do not overflow, and axe is clean with the booking dialog open.

## Core dependencies (out of scope)

- Seeded crew-day pools, Gaussian demand, rate curve, reputation math and settlement are core-owned; the UI presents the published quotes, capacity and results.
- Harvest quality and moisture rules are engine-owned; the UI reflects them in the settlement rather than recomputing them.
