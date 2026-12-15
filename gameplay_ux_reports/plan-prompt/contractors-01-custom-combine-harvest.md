# Custom combine harvest - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-01-custom-combine-harvest.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Contractor desk already publishes an eight-week quote table with the cheapest and peak weeks marked, crew-day pools, remaining capacity, the next week with capacity, a capacity calendar, a three-step guided booking wizard with a crew-cost estimate and a 25% cancellation note, plus a standing panel that explains the multiplier never adds crew-days; but there is no quote chart, no maturity gate or stand stage in the booking, no settlement card comparing cost with grain delivered, no standing delta, and no receipt that draws the reserved crew-days.

## What the prompt asks for

- Let the player discover the combine harvest service, read its eight-week quote curve, find a week with crew capacity and book a real field.
- Make the seasonal rhythm legible: peak week 30 with a three-week spread, so booking early into a lower-share week saves money and secures crew-days.
- Guarantee the hire is real work, not a receipt: the crew only settles a harvest on a mature stand, and the player sees grain delivered and the ledger cost reconciled.
- Teach the reputation loop: honouring a booking raises standing (+2) and expands effective capacity (0.8-1.2x); cancelling costs 25% of the locked cost and drops standing (-3).
- Keep every refusal specific and recoverable: peak exhaustion, wrong phase, immature stand, below-quote offer, missing field, external labour disallowed.
- Guided Farm: a "Harvest ready" task card when a crop is mature and no adequate combine is owned, a guided first booking (quote -> weeks -> field -> confirm), a "Harvest booked" card with week and field, and a settlement card comparing cost and grain.
- Manual: Market -> Contractors -> Combine harvest, More Tools entries, the field-detail harvest action, My Bookings, Reputation and Work order detail.
- Screens: contractor market card with base rate, peak week, pool size and quote range; quote chart with a data table; capacity calendar; booking dialog with field picker (phase M/A/E only), crop and maturity, acres, derived crew-days, quote, minimum offer, total and cancellation penalty preview; My Bookings status chips; settlement card with costs, tonnes, grade, moisture, NAV effect and a "was it worth it?" line; a maturity panel.
- Feedback: quote, minimum offer, total, crew-days, penalty, maturity and standing effect before commitment; a calendar reservation and journal line after booking; one ledger posting at settlement; penalty and standing loss previewed on cancellation; "Waiting for maturity" with the next action when the window arrives early.
- In-dialog receipts: booking ends with week, field, acres, reserved crew-days, quote x acres = locked cost and penalty; settlement is its own receipt with tonnes, grade, moisture, the cost posted once and the standing change.
- Accessibility: quote chart with a full data table, peak and current week as text not colour, weeks written as "Week 30" with dates, units and tabular figures, keyboard-operable dialog with inline errors, cancellation confirmed with the consequence text and the confirm button not the default focus, reduced motion, a 360 px layout with the table scrolling inside its region and Confirm/Cancel at 44 px, and field names that match visible content ("Offer per acre, cents, minimum 3,500", "Week 30 - 2 crew-days left").

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Discover the combine service and read quotes | yes | yes | no | services list `contractor-desk.tsx:300-351`; quote table `:397-512`; rows `crew-plan.ts:98-153` |
| Peak week and cheapest week marked | yes | yes | no | badges `contractor-desk.tsx:457-466`; caption `:406-409` |
| Quote chart | no | no | no | the desk renders a table only; no chart component is imported |
| Scan weeks for remaining crew-days | yes | yes | no | `Left`, `Pool`, `Capacity left` columns `contractor-desk.tsx:479-494`; wizard week list `contractor-booking-wizard.tsx:219-246` |
| Book a field and week | yes | partial | no | wizard `contractor-booking-wizard.tsx:96-250`; field step `:148-175`; week step `:209-248` |
| Field picker restricted to phase M/A/E with crop and maturity | partial | partial | no | `fieldChoices` supplies id, crop and acres (`contractor-booking-wizard.tsx:42`, `:165-169`); no phase filter or stand stage; `standStage` is projected (`protocol.ts:1538`) and only rendered in the field desk (`field-desk.tsx:826`) |
| Offer bounded to the quote with ¢/acre | no | partial | no | the wizard has no offer input; the full form opens with a prefill (`contractor-booking-wizard.tsx:82-93`); `hire_contractor` fields `action-fields.ts:667-670` |
| Crew-days derived from acres | no | no | no | estimate ticket lists acres, week, rate, capacity and crew cost only (`contractor-plan.ts:55-68`) |
| Maturity wait state | no | no | no | no maturity check in the wizard; the stand stage is not shown |
| My Bookings table with status chips | partial | partial | no | bookings list with `status · cap · day` text (`contractor-desk.tsx:353-395`, `metaFor` `:113-121`) |
| Settlement card comparing cost and grain | no | no | no | "Quote vs settled" is a two-word status plus hint rows (`contractor-desk.tsx:206-214`) |
| Standing change +2/-3 shown | no | no | no | explicitly not published (`contractor-desk.tsx:542-546`) |
| Capacity multiplier explained | yes | yes | no | `contractor-desk.tsx:537-541`; wizard line `contractor-booking-wizard.tsx:136-143` |
| Cancellation penalty previewed | yes | partial | no | wizard note `contractor-booking-wizard.tsx:131-134`; no dedicated cancel dialog |
| Refusal names the cause and next action | partial | partial | no | disabled action `title` (`contractor-desk.tsx:321-325`); next-week text `:502-509` |
| Estimate clearly labelled | yes | yes | no | `Estimate only...` `contractor-booking-wizard.tsx:121-124`; `SettlementTicket` `state='estimate'` (`game-flows.tsx:103-143`) |
| In-dialog receipt with locked cost and penalty | no | no | no | the wizard has no receipt stage; `ChoreWizard` closes into the generic action dialog |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- No quote chart and no current-week highlight; the peak and cheapest badges live in a dense table a student must parse (`contractor-desk.tsx:439-499`).
- The booking wizard never shows maturity: `standStage` is projected for bookings (`protocol.ts:1538`) but not drawn in the wizard, so a student can book a field that cannot settle.
- Crew-days are never derived or shown as "at least one per ten acres"; the estimate has acres and a total but no crew-day line (`contractor-plan.ts:55-68`).
- The offer is not bounded in the wizard; the minimum accepted offer appears only inside the full form, and a below-quote error arrives after the wizard has closed.
- No settlement card: the desk cannot compare the locked cost with tonnes, grade, moisture or grain value, and there is no "was it worth it?" reconciliation.
- The standing delta is not published (`contractor-desk.tsx:542-546`), so the +2/-3 lesson cannot be shown at all.
- The booking receipt is an estimate ticket, not a receipt with the reserved crew-days drawn in the calendar (`contractor-booking-wizard.tsx:113-120`).
- The availability calendar marks booked/open days but does not distinguish the player's own booking from a neighbour's, and no week row shows who holds the pool (`crew-plan.ts:184-213`).
- There is no Guided "Harvest ready" task card; `suggestions.ts` has no harvest/hire entry, and `tutorial.ts` has no contractor objective.
- Cancellation has no real dialog with consequence text; a quick action can open the irreversible-ish form with no preview of the standing loss.

## Proposed UX

- **Harvest-ready task card** in Guided Farm when a stand is mature and no adequate combine is owned: `Field 4 corn is ready - book a combine crew`, with two buttons, `Book a crew` and `Use my machine if it fits`.
- **Quote chart** above the existing table: week on x, ¢/acre on y, the peak marker, the ceiling line when the quote reaches the cap, and the current week highlighted; the table stays as the accessible twin.
- **Booking wizard** keeps three steps and adds the missing facts: field step shows crop, acres and a maturity chip (`Ready` / `Not ready - harvest waits`); week step shows `Week 30 - 2 crew-days left`, the rate and a disabled state with reason for zero-capacity weeks; the preview shows `crew-days 2 (1 per 10 acres)`, `offer floor $35.00/ac`, `locked cost`, and `cancel now loses $X (25%)`.
- **Receipt stage** after confirm: week, field, acres, crew-days reserved, quote x acres = locked cost, penalty, and a small calendar with the reserved block.
- **Settlement card** when the work order resolves: cost paid, tonnes delivered, grade and moisture, NAV effect, and one line `Grain value $X - crew cost $Y = $Z` with the estimate it replaces.
- **Standing line** when the engine publishes it: `+2 standing - pool allocation now x1.02`; while unpublished, say `Standing change not published` and never invent it.
- **Primary flow:** notice a mature crop -> open the contractor market -> read the quote curve -> pick a lower-share week -> pick the field -> review crew-days, offer, total and penalty -> confirm -> wait for maturity -> read the settlement.

## Data and server needs

- Publish the standing delta for honouring and cancelling a booking (`contractor-desk.tsx:542-546` says it is missing).
- Publish the settlement comparison (grain tonnes/value delivered against locked cost) to the contractor view, not only to the elevator ticket.
- Include stand stage and harvest readiness in the booking record the wizard reads (`protocol.ts:1538` already carries `standStage`).
- Publish the base offer floor per service and week, and the derived crew-day requirement, so the form can bound the offer and display crew-days.
- Split `bookedUnitsByOwner`-style attribution for contractor weeks so the calendar can show the player's block versus the NPC pool.

## Accessibility

- The quote chart has a full data table and text labels for peak and current week; colour is never the only carrier.
- Weeks are written as `Week 30 (day 205-211)`, not bare numbers.
- Costs show units (¢/acre, $ total) with tabular figures; the offer input is labelled `Offer per acre, cents, minimum 3,500`.
- The booking dialog is keyboard operable, traps focus, closes on Escape and returns focus to the button that opened it; inline errors are tied to fields.
- Cancellation is a real dialog with consequence text and `Keep booking` focused by default.
- At 360 px the quote table scrolls inside its labelled region, the field picker and offer stepper stack with no horizontal overflow, and Confirm/Cancel stay 44 px.
- Reduced motion removes chart and calendar transitions; axe must be clean with the booking dialog open.

## Player mental model and learnability

- **Prerequisites:** the student has a mature crop, no adequate combine, and knows a work order needs a machine and crew.
- **Likely misconception:** "booking the crew harvests the field." The wizard must say the booking reserves crew-days and the harvest settles only when the stand is mature and the work order completes.
- **First success:** read the quote chart, pick a week with crew-days, and see the booking appear in the calendar with its locked cost.
- **Teaching order:** read the quote curve -> scan capacity -> book a week and field -> wait for maturity -> read the settlement.
- **Safe practice:** the guided first booking walks quote -> week -> field -> confirm, and the cancellation penalty is previewed before the commit.

## Usability risks

- **Booking peak week 30 at the highest quote** - prevention: the peak marker and "best booked early" hint sit beside the chart; recovery: the week step shows each week's rate so the player can switch before confirming.
- **Expecting grain before maturity** - prevention: the booking card shows the stand stage and a `Wait for maturity` state; recovery: the settlement waits with a clear reason and a rebook path if the window will be missed.
- **Offering below the quote floor** - prevention: the minimum accepted offer is shown inline; recovery: the offer field explains the floor and keeps every entered value.
- **Trusting crew cost as the whole story** - prevention: the settlement card compares cost with grain value delivered; recovery: the ledger posts once and the reconciliation line explains the difference.
- **An unavailable week disabled with no visible reason** - prevention: `Fully booked - 0 crew-days left` on the row; recovery: `Find a week` lists the next weeks with capacity.
- **The pre-settlement harvest value looks settled** - prevention: the estimate is labelled and kept apart from the posted ledger line; recovery: the settlement card replaces it with actuals and notes the difference.

## Emotional experience and pacing

- **Before:** urgency - the corn is ready and the machine is missing.
- **During:** planning focus while reading the quote curve and weighing weeks against maturity.
- **After:** relief at settlement when grain is delivered and the cost reconciles; a sting when the price was peak.
- **Peak and ending:** the combine finishing the work order is the peak; the settlement card is the ending. Remove the fear that the hire is a receipt with no work.

## Juice and feedback moments

- **Quote week selected** (level 1): the week row highlights with rate, booked share and crew-days left; reduced motion: same highlight, no slide; sound: none.
- **Booking confirmed** (level 2, Guided Farm; level 1 Manual): the calendar fills the reserved crew-days and the work-order chip appears; reduced motion: instant chips; sound: calendar stamp, opt-in.
- **Settlement** (level 3, only as an earned Guided milestone; level 1 Manual): tonnes count up, grade and moisture settle, and the cost line reconciles; reduced motion: final values with a highlight; sound: grain pour, opt-in.
- **Standing change** (level 1): the +2 or -3 shows once beside the capacity multiplier; reduced motion: same; sound: none.

## Open questions

- Do students read the quote curve as a price or as scarcity, and does the chart need a scarcity label?
- Should the maturity wait be a hard block for booking, or only for settlement?
- Is the 25% cancellation penalty enough to make students plan, or too punishing for a first booking?

## Acceptance criteria

- [ ] A student can book a combine crew without reading JSON or a tool name.
- [ ] The quote curve, peak week and remaining capacity are visible before choosing a week.
- [ ] The total cost and cancellation penalty are previewed before confirming either action.
- [ ] The harvest settles only on a mature stand, and the player sees grain delivered.
- [ ] The ledger posts once and the settlement reconciles cost with grain value.
- [ ] Standing changes and the capacity multiplier are shown when published and honestly marked when not.
- [ ] Every refusal names the cause and a next valid action.
- [ ] Peak-week scarcity is a lesson, not a dead end.
- [ ] Field, week and offer are pickered or bounded with units and defaults; crew-days are derived rather than typed.
- [ ] Booking ends in an in-dialog receipt with the locked cost and penalty; settlement ends with actuals posted once.
- [ ] Unavailable weeks are disabled with the crew-day count and owner attribution, never a bare disabled control.
- [ ] Estimates are labelled until settlement, and an immature stand reads "waiting", not "ready".
- [ ] At 360 px the booking dialog and quote table do not overflow, and axe is clean with the booking dialog open.

## Core dependencies (out of scope)

- Seeded crew-day pools, demand, the rate curve, reputation math and settlement are core-owned; the UI presents the published quotes, capacity and results.
- Harvest quality and moisture rules are engine-owned; the UI reflects them in the settlement rather than recomputing them.
- Per-owner crew-day attribution requires a core projection before the calendar can name a neighbour.
