# Custom-hire operator (selling field services) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/26-custom-hire-operator-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - buying contractor crew capacity is a real, honest surface (quote table, capacity calendar, three-step booking wizard with an estimate ticket), but the sell side of the business - quoting neighbour work, delivering the pass, protecting standing and reading a season P&L - is one Side income card, a generic offer list and a cap counter, with no desk of its own.

## What the prompt asks for

- A Service desk on the farmstead map with an offer board, fleet strip, booking calendar, standing card, job ticket and season P&L.
- Offers that publish only real neighbour work: rate, units, deadline, required machine class, owner hours and an expiry, with no invented demand.
- Quote -> accept -> deliver -> paid as four visibly separate states, each a separate journal event.
- Fleet fitness before a booking: buy or lease, refuel, maintain and repair, with downtime and cost shown first.
- A booking preview with rate x units, travel, fuel, wear, labour, margin estimate, deadline and the standing effect of a late job.
- Owner hours as a real constraint, and machine qualification checked before accept.
- One balanced revenue posting per job, within the ancillary cap and dominance guard, with late liability visible.
- Cancellation with its penalty shown before confirm.
- Standing that changes after timely, late or cancelled work, with the cause shown.
- An in-dialog receipt for accept and delivery, with a repeat action, and a deal visible before commitment.
- Warnings for double-booking, a machine down, travel too far, cap reached and accruing late liability.
- Empty state, 8th-grade copy, units, non-colour states, keyboard grid plus text agenda, 360 px layout and axe-clean dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Offer board of published neighbour work with rate, units, deadline, machine class, owner hours, expiry | partial | partial | no | Side income lists `offerId`, rate, units and a licence badge only `people-desk.tsx:839-863`; CustomHireBoard repeats it `market-depth.tsx:620-685`; offer shape `protocol.ts:1376-1382` |
| Quote a job without inventing a price | partial | yes | no | "Quote a custom job" button `people-desk.tsx:865-872`; catalog entry `action-catalog.ts:1290-1296`; server quote `market-channels.ts:1391-1393` |
| Accept a job | partial | yes | no | "Accept a custom job" catalog entry `action-catalog.ts:1297-1304`; no accept verb on the Side income card |
| Deliver the pass (field work actually runs) | no | no | no | No frontend action ties an offer to a delivery work order; the engine requires a completed harvest order bound to a machine `language.ts:164-165` |
| Get paid once, at the published rate x units, within caps | partial | yes | no | "Record the job" per offer `people-desk.tsx:846-861`; cap left `people-desk.tsx:823-832`; `record_ancillary_income` enforces offer, licence, cap and work evidence `finance.ts:2746-2810` |
| Keep the fleet fit: buy/lease, refuel, maintain, repair, downtime | partial | partial | no | Machine care wizard `machine-care-wizard.tsx:56-160`; equipment desk hosts it `equipment-desk.tsx:800`; nothing links a machine to a custom-hire booking |
| Owner hours checked before accepting | partial | partial | no | Owner's day card `people-desk.tsx:708-795`; the cap is described in copy `action-catalog.ts:1305-1313`; no hours figure in the offer |
| Standing card with recent changes and causes | partial | no | no | Buyer standing is a bare number `market-depth.tsx:633-638`; contractor standing panel explains the pool multiplier but says the per-booking delta is not published `contractor-desk.tsx:514-548` |
| Booking calendar with booked, travel, shop blocks and conflicts | partial | no | no | Capacity calendar strip `contractor-desk.tsx:555-592`; `crew-plan.ts:173-214` marks only booked/open days |
| Job ticket: rate x units, travel, fuel, wear, labour, late liability, margin estimate/settled | no | no | no | Only a generic "Quote vs settled" two-state block `contractor-desk.tsx:206-214`; the buy-side estimate rows are acres/week/rate/capacity `contractor-plan.ts:48-69` |
| Season P&L for service revenue, ancillary, machinery, fuel, upkeep, cancellations, late costs | no | no | no | No service P&L; People desk shows payroll and obligations `people-desk.tsx:898-1168` |
| Accepted / delivered / paid as distinct chips | no | no | no | `SelectedRecord` collapses records to `done` from `settled` or a status word `contractor-desk.tsx:178,207-213` |
| Cancellation penalty before confirm | partial | partial | no | The buy-side wizard prints the 25% penalty `contractor-booking-wizard.tsx:131-134`; `cancellationPenaltyCents` is projected `protocol.ts:1535`; no sell-side cancel surface |
| Warnings: double-booked, machine down, travel too far, cap reached, late liability | partial | partial | no | Availability and reasons on buttons `contractor-desk.tsx:317-343`; licence and cap `people-desk.tsx:839-863`; no double-booking or late-liability warning |
| Empty state that teaches the business | partial | partial | n/a | "No off-farm hours today. Your owner hours are all in the farm." `people-desk.tsx:836-839`; "Post one to sell idle equipment and crew time." `market-depth.tsx:640-643` |
| AI service view with quotes, acceptances, deliveries, standing changes and rejection codes | no | no | partial | Decision trace groups calls by domain and marks rejections with code and explanation `decision-trace-panel.tsx:163-238,273-294`; no service view |
| Keyboard, units, non-colour states, reduced motion, 360 px | partial | partial | n/a | Native buttons and `aria-pressed` `contractor-desk.tsx:374-378`; captioned quote table `contractor-desk.tsx:406-409`; no calendar grid/agenda; shared reduced motion `global.css:216` |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The sell-side business has no home. Custom hire appears as a card inside the People desk (`people-desk.tsx:797-895`) and again as a small board in the Market desk's depth column (`market-depth.tsx:620-685`); there is no Service desk, no tabs, no fleet strip and no season view.
- The offer is thin. `CustomHireOfferView` carries only `offerId`, `rateCents`, `units`, `licenceRequired` and `enablingTool` (`protocol.ts:1376-1382`). Neighbour, service, deadline, required machine class, owner hours and expiry are not projected, so the card cannot show them - and `customHireView` returns `undefined` whenever there are no offers, erasing the empty state's context (`observation.ts:1827-1857`).
- Delivery is unrepresentable. No frontend action turns an accepted offer into a field pass, and no record view binds the offer to the machine/operator work order the engine demands (`language.ts:164-165`). The player can accept and be paid but cannot see the work that earns it.
- Accepted, delivered and paid collapse. The contractor desk derives one `done` boolean from `settled` or a status word (`contractor-desk.tsx:178`) and prints "Settled" or "Open / quoted" (`contractor-desk.tsx:206-213`); the three contract states the prompt insists on never appear together.
- Machine capacity is never checked against an offer. The buy-side desk shows service availability, but the sell-side card does not name a required class, and the machine care wizard (`machine-care-wizard.tsx:98-130`) has no notion of a booked job.
- Owner hours stay in a different card. `OwnerDayCard` (`people-desk.tsx:708-795`) is not linked from the offer, and the offer does not say how many owner hours it needs, so "accept" can silently overdraw the day.
- Standing has no history. The only number is `buyerStanding` (`market-depth.tsx:633-638`); the contractor panel explicitly says the standing delta per booking is not published (`contractor-desk.tsx:542-546`). There is no "last three changes and their causes".
- The buy-side quote table (`crew-plan.ts:98-153`) is excellent for choosing a contractor but does not rank *your* services or show your margin.
- No receipt for a job. The shared `ActionDialog` receipt lists at most four cents fields (`action-dialog.tsx:883-930`); there is no terms/margin/standing/field-effect receipt and no "Quote another job" repeat.
- Late liability and the ancillary dominance guard are engine facts with no UI line; only the cap remainder is shown (`people-desk.tsx:826-830`).
- No season P&L reconciles service revenue against machinery, fuel, upkeep, cancellations and late costs.
- The empty copy is one sentence and does not teach the first job ("a well-maintained machine is required before you can quote" is absent).

## Proposed UX

- **People desk -> Custom work, or a Service desk on the farm map.** Header chips: open offers, active bookings, owner hours left today, standing tier, cash. One primary verb: "Find work".
- **Board tab:** offer rows grouped by service. Each row: neighbour, service, field size, rate/unit, units, deadline chip, required machine class, owner hours, expiry. Two verbs, "Quote" and "Not now". An offer you cannot take keeps its reason on its face - "needs a 12-row combine", "owner hours short 3 h" - and links to the fleet or the calendar.
- **Quote dialog:** terms as published, rate x units, travel estimate, fuel estimate, wear estimate, labour, margin range marked estimate, deadline and "if late: penalty $X, standing -Y". Confirm is "Accept job"; the dialog ends on a receipt with the terms and "Quote another job".
- **Booking card:** three chips in a row - Accepted (contract), Delivered (field effect), Paid (ledger line). The next pending action is first. A machine/operator binding line, the week, the cancellation penalty and a Cancel verb with a confirm.
- **Calendar tab:** week grid with booked, travel and shop blocks; conflicts outlined and named; a text agenda of the same bookings in reading order. Shop jobs and jobs cannot share a day.
- **Fleet tab:** one card per machine - condition, fuel range, location, next service, current booking. Verbs: Add machine, Refuel, Schedule maintenance, Repair. Every form shows now -> after and the downtime before confirm.
- **Standing tab:** tier, score, what it changes (which offers are published, pool allocation), and the last three changes with day and cause.
- **Season tab:** revenue, ancillary income within caps, machinery, fuel, upkeep, cancellations, late costs, net. Each line settled or estimate, and the cap line says how much room is left.
- **Empty state:** "No offers yet. Neighbours post work through the week; a well-maintained machine is required before you can quote."
- **Primary flow:** Service desk -> offer -> Quote -> Accept (receipt) -> Booking card -> Deliver -> Delivery receipt (field effect, actual hours, standing) -> Paid -> Season.
- **Progressive disclosure:** the board shows rate, deadline and fit; the quote dialog shows the full ticket; the season shows the ledger. Nothing opens as a wall of panels.

## Data and server needs

- Extend `CustomHireOfferView` (`protocol.ts:1376-1382`) with neighbour label, service, field id, units/acreage, deadline day, expiry day, required machine class or horsepower, owner hours and a per-offer refusal reason. Keep ids in a disclosure.
- Project a custom-hire booking record with accepted, delivered and paid days, work-order id, machine/operator, rate, units, penalty, standing delta and cap consumed; the engine already tracks offers and settlements (`finance.ts:2693-2810`).
- Surface the delivery work order (or a Deliver action) in the frontend catalog so the pass can be run and its actual hours read; today only the quote/accept/record verbs exist (`action-catalog.ts:1290-1313`).
- Publish standing history rows (day, delta, cause) instead of one score; the contractor panel already has to say the delta is not published (`contractor-desk.tsx:542-546`).
- Reuse `context.machines` for the fleet strip and add booking overlap so a machine in the shop is visibly unavailable.
- Add owner-hours remaining to the offer or the quote preview, from the same owner-day projection as `OwnerDayCard` (`people-desk.tsx:708-795`).
- Expose the season P&L as ledger categories, not a new calculation; if a category is not published, say unavailable.
- Keep redaction: neighbour names and rates survive, raw ids do not.

## Accessibility

- Keyboard path: People desk -> Custom work -> offer row -> Quote dialog -> Confirm; the shared dialog already traps and returns focus (`action-dialog.tsx:143`, `hooks/use-focus-trap.ts`).
- The calendar is a grid reachable by arrow keys with Enter opening a booking and Escape closing with a discard guard; the text agenda is the same data in reading order.
- Accepted, delivered and paid carry icons and words, never colour alone; so do booked, travel and shop blocks.
- Units everywhere with tabular figures: acres, hours, litres, $/acre, $/unit; the quote table keeps its caption (`contractor-desk.tsx:406-409`).
- At 360 px the calendar becomes the agenda, the fleet strip is one card per machine, and every action is at least 44 px tall with no horizontal overflow.
- Reduced motion removes calendar slides and count-ups; the values remain (`global.css:216`).
- Machine and job controls are named by neighbour, service and machine, matching the visible card text (`contractor-desk.tsx:320,354`).

## Player mental model and learnability

- **Prerequisites:** a service business sells time and machine work; a machine has limits; a contract is a promise, not a result.
- **Likely misconception:** "Accepting the job is delivering it, and the posted rate is profit." The three chips and the ticket correct both.
- **First success:** one small job delivered and paid, with the receipt read end to end.
- **Teaching order:** browse, quote, accept, deliver, get paid, then maintenance, then standing.
- **Safe practice:** practice mode; quotes are free; a booking can be cancelled before the penalty window with the cost shown.

## Usability risks

- **Revenue is mistaken for completed work** - prevention: accepted/delivered/paid as three chips on the booking and in the journal; recovery: the pending delivery action sorts first.
- **Machine capacity is assumed** - prevention: the offer states the required class and the fleet shows the gap; recovery: the refusal names the header, horsepower or implement.
- **The cancellation penalty is a surprise** - prevention: the penalty sits on the booking card and in the cancel dialog; recovery: the receipt reconciles it.
- **Trust risk: the margin is read as guaranteed** - prevention: every ticket line is labelled estimate or settled, late liability is shown, and the season P&L reconciles actuals; recovery: the settled receipt.
- **An offer is disabled with no visible reason** - prevention: the reason is printed on the offer and links to the fleet or the calendar; recovery: fix the machine or the hours and re-quote.
- **The queue estimate is read as a promise** - prevention: travel and queue times are estimates with a range until the job arrives; recovery: the delivery receipt shows actual hours.

## Emotional experience and pacing

- **Before:** pride in the fleet and the calendar - "the neighbour everyone calls".
- **During:** logistics pressure - fuel, travel, weather, a machine that needs attention.
- **After:** satisfaction when the field is done and the ticket settles; caution when standing drops.
- **Peak and ending:** the peak is a fully booked week delivered on time; the ending is the season P&L. Remove the feeling of being a taxi service: every job should teach something about capacity or margin.

## Juice and feedback moments

- **Job accepted** (level 1): the booking takes its calendar slot and the ticket appears; reduced motion: static slot; sound: none.
- **Pass delivered** (level 2): the field tile updates and the Delivered chip turns done; reduced motion: final tile; sound: a short engine wind-down, opt-in.
- **Machine repaired** (level 2): the condition bar fills and the paused booking chip flips to ready; reduced motion: final values; sound: one warm mechanical click, opt-in.
- **Season P&L** (level 3): the revenue and cost columns settle, then the net; reduced motion: final table; sound: a quiet page turn, opt-in.

## Open questions

- Should the game auto-schedule deliveries inside a booked week, or should every slot be a choice?
- How much shop detail is fun before the operator becomes a mechanic?
- Does standing need a number, or is a tier plus a cause enough?
- Should custom-hire offers live in the People desk, the Market desk or their own Service desk on the map?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The offer board shows only published neighbour work with its terms.
- [ ] Owner hours and machine class are checked before a job is accepted.
- [ ] Accepted, delivered and paid are distinct states on the booking.
- [ ] Revenue posts at most once per job, within caps, with late liability visible.
- [ ] Standing changes after timely, late or cancelled work, and the cause is shown.
- [ ] Cancelling a booking shows its penalty before confirm.
- [ ] Any value the engine does not publish shows "unavailable", never a guess.
- [ ] No raw job, machine or tool id is shown on the Service desk; ids live only in the booking disclosure.
- [ ] Fuel litres, maintenance date and job fields are bounded, unit-labelled and defaulted where safe.
- [ ] The quote, accept and cancel dialogs show the terms and margin estimate next to the choice, and end on an in-dialog receipt.
- [ ] The Service desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the booking slot.
- [ ] A test names the behaviour: a booking renders accepted, delivered and paid as three separate chips, never one.

## Core dependencies (out of scope)

- The custom-job market, published rates and acceptance terms are engine and catalog authority; the UI displays them.
- Owner hours, machine qualification, wear and fuel are engine rules; the UI shows the constraints.
- Contractor capacity, booking and cancellation terms are engine authority; the UI displays the week and the cost.
- Standing, reputation multipliers and the ancillary cap are engine rules; the UI shows the changes.
- Ledger, NAV and tax obligations are engine authority; the UI reconciles the P&L.
