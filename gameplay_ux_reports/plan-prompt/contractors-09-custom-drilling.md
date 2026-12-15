# Custom drilling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-09-custom-drilling.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: drilling is quoted alongside planting with its own lower base rate and a visibly smaller crew pool, and the engine already redirects an immediate drill hire to `plant_field`; but nothing in the dashboard explains drilling versus planting, the small pool is buried in an all-service table, and there is no drill hand-off, seeding-rate bound or stand report.

## What the prompt asks for

- A field card shows a "Drill window" for small-grain or cover fields, with seed, soil temperature, residue and the short window.
- The Contractor Board carries a "Custom drilling" card with promise, price range, next week and a capacity pill noting the small pool.
- A service comparison drawer puts drilling and planting side by side: best crops, base price, typical pool size, what each is for.
- The wizard (Field -> Week -> Review) includes the seed and soil-temperature checklist and defaults to the first week with crew-days.
- The drill hand-off card has a seed picker, soil thermometer, a "Drill field" button and a note that the crew does not supply seed.
- The hand-off's deal block shows acres x rate = seed used, seed cost, crew cost, and soil temperature against the gate before Confirm.
- A residue-too-heavy warning appears before Confirm; a rate is bounded by the schema and defaulted from the variety.
- Rejections ("no seed", "soil too cold", "immediate use") are announced, keep the contract card, seed and cash intact, and point to the next action.
- The 9-week scan is shown when the tight pool pushes the next available week far out.
- The stand report shows drilled population, emergence outlook, residue note and seed used; both cost lines are inspectable.
- Booking and drilling end in separate in-dialog receipts, and the hand-off stays until the stand exists.
- An unpublished crew-day count reads "not published", never 0 or "open".

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = the desk or raw data is reachable but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field card drill window with seed, temp, residue | partial | partial | no | Soil temperature and residue are separate chips (`crop-plan.ts:125-129,342-350`) and the stand card shows soil water (`field-stand-card.tsx:316-380`); no drill-window state groups them. |
| Drilling crew card with promise, price, small-pool pill | partial | no | no | "Drilling" is one shared service row (`contractor-desk.tsx:47,54`); no promise, price range or per-service capacity pill, and the row's Book binding is textual. |
| Service comparison drawer (drill vs plant) | no | no | no | The board lists both services but only as rows in a quote table (`contractor-desk.tsx:397-512`); no crop fit, pool size or purpose comparison exists. |
| Wizard with seed and soil-temperature checklist | partial | partial | no | The wizard has Field -> Service -> Week (`contractor-booking-wizard.tsx:95-146`); it shows acres, capacity and rate per week (`:219-247`) but no seed or soil-temperature checklist. |
| Drill hand-off with seed picker, thermometer and rate | no | no | no | No hand-off card exists; booking closes to the generic action dialog (`contractor-booking-wizard.tsx:91-92`), and `plant_field` carries variety, seed lot, population factor and depth fields (`action-fields.ts:519-540`). |
| Deal block before Confirm | partial | partial | no | The estimate is acres, week, rate, capacity and crew cost (`contractor-plan.ts:54-68`); seed used, seed cost and the soil gate are not shown beside the crew cost. |
| Residue-too-heavy warning before Confirm | partial | partial | no | Residue kg/ha is a field chip (`crop-plan.ts:342-350`); the wizard never reads it and no residue gate is shown. |
| Immediate-use redirect to the plant action | partial | partial | partial | The engine rejects immediate drill with `ENABLING_TOOL_REQUIRED` and `enablingTool: plant_field` (`hire-contractor.ts:257-279`), and the projection carries `enablingTool: plant_field` (`observe-views.ts:5461-5468`); the cockpit trace records the call but no rationale, and the language map has only a generic contractor line (`language.ts:144-147`). |
| Small-pool warning and 9-week scan | partial | partial | no | The quote table prints a Pool column (`contractor-desk.tsx:426-432,486-491`) and the projection publishes eight weeks per service (`observe-views.ts:5711-5828`); the wizard shows only `availableCrewDays` when defined (`contractor-booking-wizard.tsx:235-239`) and there is no scan. |
| Stand report with population, emergence, residue, seed used | partial | partial | no | The stand card shows population vs target and the replant trigger (`field-stand-card.tsx:505-570`); it is not linked from the booking and does not report seed used. |
| Unpublished capacity reads "not published" | no | no | no | The protocol defaults a missing `remainingCapacityPct` to 0 and `quotedRateCents` to 0 (`observation.ts:1321-1350`), so an unpublished week reads as full at $0.00/acre. |
| Booking and drilling receipts, hand-off persists | partial | partial | no | The action dialog has a receipt stage (`action-dialog.tsx:86,443-449`); the contractor wizard has no receipt and no hand-off persists. |
| Cancellation with penalty/standing preview | no | no | no | `cancel_contractor_booking` exists in the engine (`machinery.ts:2006`) but not in the Astro catalog. |

## Gaps

- The central teaching contrast - drilling is cheaper but the pool is smaller, and both end in the same plant action - is never written down anywhere in the UI (`contractor-capacity.ts:67-81,89-129`; `hire-contractor.ts:794` maps drill to `plant`).
- The small pool is only a column in a dense all-service table; no per-service strip or scan frames it as scarcity (`contractor-desk.tsx:397-512`).
- Missing capacity is coerced to 0% and $0.00, which inverts the meaning of an unpublished week (`observation.ts:1321-1350`).
- The wizard does not show the field's soil temperature or seed status even though `fieldChoices` collects them (`entity-choices.ts:44-70`).
- No hand-off keeps `plant_field` visible after booking, and the seeding rate is not bounded or defaulted from the variety anywhere in the drill flow (`action-fields.ts:519-540`).
- No service comparison drawer exists to prevent choosing drilling for a row crop.
- Bookings are locked at `status: 'locked'` (`observe-views.ts:5475`) and cannot be cancelled.

## Proposed UX

- **Field card drill line:** "Drill window · soil 11 °C · cover-crop seed 3 bags · residue heavy" with "Book drill crew" and "Drill field" as separate verbs.
- **Drilling board card:** drill glyph, "Custom drilling", "Small-grain and cover-crop seeding crew", "$28-$70/acre by demand" (base $28, 2.5x ceiling), next week, and a capacity pill with a "small pool" note and the number ("4 crew-days left").
- **Service comparison drawer:** a two-column table with row headers - best crops, base price, typical pool size, what each is for, enabling action - using the visible names "Custom drilling" and "Custom planting"; it opens the first time both are visible and stays one click away.
- **Drilling drawer:** base rate, peak week 6, the 8-week strip with rate, booked share and crew-days left, the 9-week scan when the pool is tight, "What this does / does not do" (reserves a drill crew; does not supply seed, does not guarantee emergence), and the standing meter.
- **Wizard:** Field (crop fit inline: "cover crop fits drilling; corn fits planting"), Week (strip plus available crew-days), Review (seed on hand, soil temperature against the gate, acres x rate = total, crew-days, cash after, 25% penalty).
- **Confirm receipt:** week, crew-days, cost, "drill not done", with "Drill field" and "Done"; it stays until dismissed.
- **Drill hand-off:** seed picker by crop and variety, soil thermometer, acres prefilled and bounded, seeding rate bounded by the schema and defaulted from the variety, a live population and seed-used preview, a residue-too-heavy warning, and a "Drill field" button disabled only with a written reason.
- **Deal block:** acres x rate = seed used, seed cost, crew cost, soil temperature against the gate.
- **Drill receipt:** stand established, seed used, crew and seed cost lines, with "Drill another field".
- **Stand report:** drilled population, emergence outlook, residue note and seed used, linked from the receipt.
- **Pool-low chip:** amber with a book-now hint and a keyboard-reachable 9-week scan when the next week with room is far out.

## Data and server needs

- Stop defaulting missing quote fields to 0 (`observation.ts:1321-1350`); keep `remainingCapacityPct`, `quotedRateCents` and crew-day counts absent so the UI can say "capacity not published".
- Surface `poolCrewDays`, `bookedCrewDays`, `availableCrewDays` and `baseRateCents` per week (`protocol.ts:1498-1508`) in the drill strip and the comparison drawer.
- Expose `enablingTool`/`nextEnablingTool` from `ContractorBookingView` (`protocol.ts:1520-1545`) and the immediate-use rejection (`hire-contractor.ts:257-279`) as structured redirect data.
- Project seed bags on hand, variety price, soil temperature and residue into the field/hand-off view (`entity-choices.ts:44-70`; `season-plan.ts:134-148`).
- Add a drill-result stand projection (population, emergence, residue note, seed used) from the plant settlement.
- Expose `cancel_contractor_booking` (`machinery.ts:2006`) with a penalty preview.

## Accessibility

- The drill-versus-plant comparison is a real two-column table with row headers, not a colour-coded diagram.
- Soil temperature and seed quantities have units and text bands; the pool-low chip carries its number in the accessible name ("2 crew-days left").
- The hand-off receives focus after booking; confirmations announce both costs.
- Money is in dollars, rates per acre, seed in bags and population in plants/acre.
- Reduced motion removes seed-row animation; the stand report carries the result.
- The long quote strip scrolls with the keyboard and has a text summary; at 360 px it becomes labelled vertical rows with no horizontal overflow and 44 px targets.
- Axe is clean for serious/critical, and the comparison's headers use the services' visible names.

## Player mental model and learnability

- **Prerequisites:** the student knows what a seedbed is and has seen the planting crew, or can compare the two from the board.
- **Likely misconception:** "drilling is just cheaper planting." The comparison drawer shows a different crop fit, a smaller pool and the same plant action.
- **First success:** book a drill week for a cover-crop field, drill it with seed, and read the stand report.
- **Teaching order:** drilling versus planting, the tight spring pool, seed and soil temperature, then the drill action.
- **Safe practice:** the comparison drawer and the quote strip are read-only, so the choice can be studied before booking.

## Usability risks

- **Choosing drilling for a row crop** - prevention: the comparison drawer lists best crops and the field card shows crop fit; recovery: the wizard explains the mismatch and points to planting.
- **Missing the small pool in a peak week** - prevention: the capacity pill notes "small pool" and the strip shows crew-days left; recovery: the full 9-week scan shows the next week with room, even if far.
- **Treating the booking as drilling done** - prevention: the hand-off stays with the "Drill field" button; recovery: an immediate-use attempt is redirected to the drill action.
- **Drilling without seed or into cold soil** - prevention: the hand-off shows seed status and the thermometer; recovery: an inline "Buy seed" keeps the booking.
- **A week that looks open because crew-days are unpublished** - prevention: "not published", never 0 or "open"; recovery: the scan shows the next week with a published count.
- **The quote strip overflowing on a phone** - prevention: vertical rows at 360 px, not a horizontal table; recovery: every week stays keyboard reachable because nothing is clipped.

## Emotional experience and pacing

- **Before:** a short window and a smaller crew than planting - mild scarcity.
- **During:** deliberate comparison, since the cheaper service may be the tighter one.
- **After:** confidence in the stand report, with both cost lines clear.
- **Peak and ending:** the choice justified by price and capacity is the peak; the stand report is the ending. Remove any feeling that the two services are interchangeable.

## Juice and feedback moments

- **Service comparison** (level 1): the two-column table highlights the chosen service's row; reduced motion: same; sound: none.
- **Booking confirmed** (level 2): the hand-off card takes focus and shows the drill window; reduced motion: instant focus; sound: none.
- **Drilling** (level 3): drill rows appear and the population count settles; reduced motion: final stand values; sound: seed metering tick, opt-in.
- **Pool-low warning** (level 1): the remaining crew-days chip turns amber with a book-now hint; reduced motion: static chip; sound: none.

## Open questions

- Can a student articulate why drilling is cheaper yet may be the wrong choice in the best week?
- Should the comparison drawer open automatically the first time both services are visible?
- Is the smaller pool always a fair trade for the lower price, or should the UI say so explicitly?

## Acceptance criteria

- [ ] A student can tell drilling from planting and justify the cheaper service.
- [ ] Booking then drilling is two clear steps, with the hand-off never lost.
- [ ] The smaller crew pool is visible as remaining crew-days before booking.
- [ ] Seed and soil temperature gate the drilling action with plain-language messages.
- [ ] The stand report and both cost lines are inspectable in the journal.
- [ ] A full week offers the next available week across the full scan.
- [ ] Cancelling previews penalty and standing and leaves seed intact.
- [ ] The comparison drawer names both services by their visible names and no raw tool name appears on the hand-off.
- [ ] Booking and drilling each end in an in-dialog receipt, and the hand-off stays until the stand exists.
- [ ] Acres and seeding rate are bounded, unit-labelled and defaulted; an unpublished crew-day count reads "not published", never 0.
- [ ] At 360 px there is no horizontal overflow, the 9-week strip is keyboard-scrollable, and targets meet 44 px.
- [ ] Axe is clean for serious/critical and a test names the smaller-pool trade-off and the no-crop-without-drill rule.

## Core dependencies (out of scope)

- Drilling-versus-planting agronomy, emergence and residue handling are engine-owned; the UI translates their outcomes.
- Cover-crop benefits (erosion, nutrients, grazing) are separate core systems; this prompt only shows what exists.
- Whether drilling and planting should share one crew pool or two is a simulation design question; the UX reflects the configured pool.
