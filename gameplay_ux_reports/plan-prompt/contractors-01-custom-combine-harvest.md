# Custom combine harvest - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-01-custom-combine-harvest.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported, with no material movement since the previous audit: the Contractor desk still publishes an eight-week quote table with the cheapest and peak weeks badged, crew-day pools, booked share, remaining capacity, the next week with capacity, a 14-day capacity calendar, a three-step guided booking wizard with an estimate ticket and the 25% cancellation note, and a standing panel that explains the 0.8-1.2x allocation multiplier never adds crew-days. Every gap the previous report listed is still open: there is no quote chart or current-week highlight, no stand stage or maturity gate in the wizard, no crew-day derivation, no bounded offer in the wizard, no settlement card comparing cost with grain, no standing delta, no receipt stage, no per-owner capacity attribution, no Guided harvest-ready card and no cancellation dialog. New findings this run: a fully booked week is still selectable (the wizard's `canNext` ignores capacity), the wizard confirm is a silent no-op when no hire action exists, the estimate ticket prints "Crew cost" twice, the engine's 32-term booking cap is unsurfaced, and weeks carry no date range.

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
| Discover the combine service and read quotes | yes | yes | no | service list `contractor-desk.tsx:45-55`; service rows `:359-372`, rendered `:408-459`; quote table `:505-620`; rows built in `crew-plan.ts:99-154` |
| Peak and cheapest week marked | yes | yes | no | `cheapest`/`peak` badges `contractor-desk.tsx:565-574`; caption `:514-517`; both computed from published weeks `crew-plan.ts:134-150` |
| Quote chart with current week highlighted | no | no | no | the desk renders a table only (`contractor-desk.tsx:505-620`); no chart component is imported |
| Scan weeks for remaining crew-days | partial | partial | no | week rows show `% left`, crew-days and rate `contractor-booking-wizard.tsx:220-245`; zero-capacity weeks are not disabled and `canNext` ignores capacity `:67-72` |
| Book a field and week | yes | partial | no | wizard `contractor-booking-wizard.tsx:96-250`; field step `:148-175`; week step `:209-249`; confirm/prefill `:74-94` |
| Field picker restricted to phase M/A/E with crop and maturity | partial | partial | no | `fieldChoices` supplies crop `entity-choices.ts:43-50` and stage `:51-61`, but the wizard renders only crop and acres `contractor-booking-wizard.tsx:164-170`; no phase filter |
| Offer bounded to the quote with ¢/acre | no | partial | no | the wizard has no offer input; `action-fields.ts:703-706` styles only `service` and `bookOnly`; the engine floors the offer at the quote `hire-contractor.ts:584-611` |
| Crew-days derived from acres | no | no | no | estimate rows are acres, week, rate, capacity, crew cost `contractor-plan.ts:56-68`; the engine derives `Math.max(1, ceil(acres/10))` `hire-contractor.ts:501` |
| Maturity wait state | no | no | no | no stand stage in the wizard; `standStage` is projected on bookings `protocol.ts:1706-1707` but rendered only in the field desk `field-desk.tsx:827` |
| My Bookings table with status chips | partial | partial | no | bookings list `contractor-desk.tsx:461-503`; `metaFor` renders `status · cap · day/week` `:119-127` |
| Settlement card comparing cost and grain | no | no | no | "Quote vs settled" is a two-word status plus hint rows `contractor-desk.tsx:212-220` |
| Standing change +2/-3 shown | no | no | no | explicitly not published `contractor-desk.tsx:650-654` |
| Capacity multiplier explained | yes | yes | no | `contractor-desk.tsx:645-649`; wizard line `contractor-booking-wizard.tsx:136-143` |
| Cancellation penalty previewed | yes | partial | no | wizard note `contractor-booking-wizard.tsx:131-134`; no cancel action in the Astro catalog |
| Refusal names the cause and next action | partial | partial | no | disabled Book `title` `contractor-desk.tsx:425-434`; next-week text `:610-617` |
| Estimate clearly labelled | yes | yes | no | wizard notes `contractor-booking-wizard.tsx:123-126`; `SettlementTicket` estimate footer `game-flows.tsx:104-138` |
| In-dialog receipt with locked cost and penalty | no | no | no | the wizard passes no `receipt` to `ActionWizard` (`game-flows.tsx:223-324`); it closes into the generic action dialog `contractor-booking-wizard.tsx:74-94` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- None of the previous report's ten gaps is fixed; each is re-verified below with current evidence.
- No quote chart and no current-week highlight; the peak and cheapest badges live in a dense table a student must parse (`contractor-desk.tsx:505-620`).
- The booking wizard never shows maturity: `standStage` is projected for bookings (`protocol.ts:1706-1707`) but not drawn in the wizard, so a student can book a field that cannot settle (`contractor-booking-wizard.tsx:148-175`).
- Crew-days are never derived or shown as "at least one per ten acres"; the estimate has acres and a total but no crew-day line (`contractor-plan.ts:56-68`).
- The offer is not bounded in the wizard; the hire form only styles service and book-only (`action-fields.ts:703-706`), so the below-quote floor is only learned from the engine refusal (`hire-contractor.ts:584-597`).
- No settlement card: the desk cannot compare the locked cost with tonnes, grade, moisture or grain value, and there is no "was it worth it?" reconciliation (`contractor-desk.tsx:212-220`).
- The standing delta is not published (`contractor-desk.tsx:650-654`), so the +2/-3 lesson cannot be shown at all.
- The booking receipt is an estimate ticket, not a receipt with the reserved crew-days drawn in the calendar (`contractor-booking-wizard.tsx:114-146`).
- The availability calendar marks booked/open days but does not distinguish the player's own booking from a neighbour's, and no week row shows who holds the pool (`crew-plan.ts:174-215`).
- There is no Guided "Harvest ready" task card; the only harvest nudge is the generic suggestion when `harvest_field` is available (`suggestions.ts:119-133`), and `tutorial.ts:119-125` has no contractor objective.
- Cancellation has no real dialog with consequence text; no cancel action exists in the Astro catalog, so the penalty is only a note (`contractor-booking-wizard.tsx:131-134`).
- (new) A fully booked week stays selectable: the week list has no disabled state and `canNext` only checks that a week is chosen (`contractor-booking-wizard.tsx:67-72`, `:219-245`).
- (new) "Open booking form" is a silent no-op when no `hire_contractor` action is present - `confirm` returns without feedback while the button stays enabled (`contractor-booking-wizard.tsx:74-82`, `:67-72`).
- (new) The estimate ticket prints "Crew cost" twice: once as a total row (`contractor-plan.ts:68`) and once as the ticket's net line (`contractor-booking-wizard.tsx:119-121`; `game-flows.tsx:122-125`).
- (new) The engine caps a farm at 32 contractor terms (`foundation-seams.ts:16`; `hire-contractor.ts:489-495`) but no surface shows how many are used, so the refusal arrives as a surprise.
- (new) Weeks are bare numbers with a start day: `week N · day N` in the wizard (`contractor-booking-wizard.tsx:228-231`) and `day N` in the table (`contractor-desk.tsx:576-578`), with no date range.
- (new) The capacity calendar takes the maximum capacity across all nine services (`crew-plan.ts:185-195`), so a day can read "open" while the combine pool is full.

## Proposed UX

- **Harvest-ready task card** in Guided Farm when a stand is mature and no adequate combine is owned: `Field 4 corn is ready - book a combine crew`, with two buttons, `Book a crew` and `Use my machine if it fits`.
- **Quote chart** above the existing table: week on x, ¢/acre on y, the peak marker, the ceiling line when the quote reaches the cap, and the current week highlighted; the table stays as the accessible twin.
- **Booking wizard** keeps three steps and adds the missing facts: field step shows crop, acres, stage from `fieldChoices` and a maturity chip (`Ready` / `Not ready - harvest waits`); week step shows `Week 30 (days 205-211) - 2 crew-days left`, the rate and a disabled state with reason for zero-capacity weeks; the preview shows `crew-days 2 (1 per 10 acres)`, `offer floor $35.00/ac`, `locked cost`, and `cancel now loses $X (25%)`.
- **Receipt stage** after confirm (the `ActionWizard` already accepts `receipt`, `game-flows.tsx:223-324`): week, field, acres, crew-days reserved, quote x acres = locked cost, penalty, and a small calendar with the reserved block.
- **Settlement card** when the work order resolves: cost paid, tonnes delivered, grade and moisture, NAV effect, and one line `Grain value $X - crew cost $Y = $Z` with the estimate it replaces.
- **Standing line** when the engine publishes it: `+2 standing - pool allocation now x1.02`; while unpublished, say `Standing change not published` and never invent it.
- **Primary flow:** notice a mature crop -> open the contractor market -> read the quote curve -> pick a lower-share week -> pick the field -> review crew-days, offer, total and penalty -> confirm -> wait for maturity -> read the settlement.

## Data and server needs

- Publish the standing delta for honouring and cancelling a booking; the desk already says it is missing (`contractor-desk.tsx:650-654`).
- Publish the settlement comparison (grain tonnes/value delivered against locked cost) to the contractor view, not only to the elevator ticket.
- Keep `standStage` in the booking record the wizard reads - it is already projected (`protocol.ts:1706-1707`) - and expose it on the field choices rather than only the field desk.
- Publish the base offer floor per service and week, and the derived crew-day requirement, so the form can bound the offer and display crew-days (`hire-contractor.ts:501`, `:584-611`).
- Split contractor-week attribution per owner so the calendar can show the player's block versus the NPC pool.
- Publish the booking-term count against `maxContractorTerms` (`foundation-seams.ts:16`).

## Accessibility

- The quote chart has a full data table and text labels for peak and current week; colour is never the only carrier (`contractor-desk.tsx:505-620`).
- Weeks are written as `Week 30 (days 205-211)`, not bare numbers.
- Costs show units (¢/acre, $ total) with tabular figures (`contractor-desk.tsx:160-168`); the offer input is labelled `Offer per acre, cents, minimum 3,500`.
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
- **Settlement** (level 3, only as an earned Guided milestone; level 1 Manual): tonnes delivered count up, the grade and moisture settle, and the cost line reconciles; reduced motion: final values with a highlight; sound: grain pour, opt-in.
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
