# Custom drilling - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-09-custom-drilling.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported: drilling is still quoted alongside planting with its own lower base rate and a visibly smaller crew pool - now shown as real Pool / Booked / Left columns in the quote table, with cheapest and peak badges and a next-week-with-capacity summary - and the engine still redirects an immediate drill hire to `plant_field`. But the dashboard still never explains drilling versus planting, there is no drill hand-off or seeding-rate bound, the 8-week quote table is the only pool view, and an unpublished capacity still collapses to 0% at the protocol boundary.

## What the prompt asks for

- A field card shows a "Drill window" for small-grain or cover fields, with seed, soil temperature, residue and the short window.
- The Contractor Board carries a "Custom drilling" card with promise, price range, next week and a capacity pill noting the small pool.
- A service comparison drawer puts drilling and planting side by side: best crops, base price, typical pool size, what each is for.
- The wizard (Field -> Week -> Review) includes the seed and soil-temperature checklist and defaults to the first week with crew-days.
- The drill hand-off card has a seed picker, soil thermometer, a "Drill field" button and a note that the crew does not supply seed.
- The hand-off's deal block shows acres x rate = seed used, seed cost, crew cost, and soil temperature against the gate before Confirm.
- A residue-too-heavy warning appears before Confirm; a rate is bounded by the schema and defaulted from the variety.
- Rejections ("no seed", "soil too cold", "immediate use") are announced, keep the contract card, seed and cash intact, and point to the next action.
- The full week scan is shown when the tight pool pushes the next available week far out.
- The stand report shows drilled population, emergence outlook, residue note and seed used; both cost lines are inspectable.
- Booking and drilling end in separate in-dialog receipts, and the hand-off stays until the stand exists.
- An unpublished crew-day count reads "not published", never 0 or "open".

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = the desk or raw data is reachable but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field card drill window with seed, temp, residue | partial | partial | no | Soil temperature is a field chip (`crop-plan.ts:123-133`), residue is a separate chip (`:366-375`), and the stand card shows soil water/conditions (`field-stand-card.tsx:322-396`); no drill-window state groups them. |
| Drilling crew card with promise, price, small-pool pill | partial | no | no | "Drilling" is one service row with a blurb and Book button (`contractor-desk.tsx:45-55,359-372,409-436`); the quote table shows its weekly rate and Pool/Left (`:505-620`) but there is no promise, price range or per-service pill. |
| Service comparison drawer (drill vs plant) | no | no | no | The board lists both as rows in one table (`contractor-desk.tsx:505-620`); the engine has the labels, enabling tools, base rates and pools (`contractor-capacity.ts:40-52,58-70,80-90,109-120`) but the UI never puts them side by side. |
| Wizard with seed and soil-temperature checklist | partial | partial | no | The wizard is Field -> Service -> Week with a ticket preview (`contractor-booking-wizard.tsx:96-146`); it shows rate, capacity and crew-days per week (`:219-247`) but no seed or soil-temperature checklist. |
| Drill hand-off with seed picker, thermometer and rate | no | no | no | No hand-off exists; Confirm closes into the generic dialog (`contractor-booking-wizard.tsx:74-94`), and `plant_field` carries variety, seed lot, population factor and depth (`action-fields.ts:540-564`) with no drill rate. |
| Deal block before Confirm | partial | partial | no | The estimate is acres, week, rate, capacity and crew cost (`contractor-plan.ts:49-71`); seed used, seed cost and the soil gate are not beside it. |
| Residue-too-heavy warning before Confirm | partial | partial | no | Residue kg/ha is a field chip (`crop-plan.ts:366-375`); the wizard never reads it and no residue gate is shown. |
| Immediate-use redirect to the plant action | partial | partial | partial | The engine rejects immediate drill with `ENABLING_TOOL_REQUIRED` and `enablingTool: plant_field` (`hire-contractor.ts:262-280`), and the booking projection carries `nextEnablingTool` (`observe-views.ts:5439-5453`); the plant-booking alert names `plant_field` with the booking id (`observe-alerts.ts:2943-2975`) and appears as a notices chip (`journal-panel.tsx:958-971`). The player-facing `ENABLING_TOOL_REQUIRED` copy stays generic (`language.ts:576-577`), and the desk does not show the booking's next step. |
| Small-pool warning and full week scan | partial | partial | no | The quote table prints Pool, Booked and Left per week (`contractor-desk.tsx:587-599`) and a next-week-with-capacity line (`:610-617`); engine weeks are limited to 8 (`observe-views.ts:5509-5510`; `contractor-plan.ts:17-41`) and there is no pool-low chip or 9-week scan. |
| Stand report with population, emergence, residue, seed used | partial | partial | no | The stand card shows population vs target and the replant verdict (`field-stand-card.tsx:426-622`, numbers `:504-541`); it is not linked from the booking and does not report seed used. |
| Unpublished capacity reads "not published" | no | no | no | The protocol still defaults a missing `remainingCapacityPct` and `quotedRateCents` to 0 (`observation.ts:1515-1516`), so an unpublished week can read "0% left" at "$0.00/acre". |
| Booking and drilling receipts, hand-off persists | partial | partial | no | The action dialog has a receipt stage (`action-dialog.tsx:115,476-499,1043-1090`); the contractor wizard has no receipt and no hand-off persists. |
| Cancellation with penalty/standing preview | partial | partial | no | `cancel_contractor_booking` exists in the engine (`machinery.ts:1986-2035`) and settles a 25% penalty with -3 standing (`coop-system.ts:740-807`); the wizard shows the 25% estimate (`contractor-booking-wizard.tsx:131-134`) but there is no cancel action, standing preview or receipt in the UI. |

## Gaps

- The central teaching contrast - drilling is cheaper but the pool is smaller, and both end in the same plant action - is still never written down in the UI, even though the engine now publishes both labels and enabling tools (`contractor-capacity.ts:40-52,58-70`), a base rate of $28 vs $32 (`:88-89`) and a pool of 20 vs 30 crew-days (`:118-119`); the frontend service blurbs are hand-written (`contractor-desk.tsx:45-55`).
- (partly fixed) The small pool is now visible as Pool / Booked / Left columns and a next-week summary (`contractor-desk.tsx:587-599,610-617`), but there is no per-service strip or pool-low framing, and the table stops at 8 weeks (`observe-views.ts:5509-5510`).
- Missing capacity is still coerced to 0% and $0.00 (`observation.ts:1515-1516`), which inverts the meaning of an unpublished week.
- The wizard does not show the field's soil temperature, residue or seed status even though `fieldChoices` collects soil temperature, soil water and trafficability (`contractor-booking-wizard.tsx:148-174`; `entity-choices.ts:39-81`).
- No hand-off keeps `plant_field` visible after booking, and the seeding rate is not bounded or defaulted from the variety anywhere in the drill flow (`action-fields.ts:540-564`).
- No service comparison drawer exists to prevent choosing drilling for a row crop.
- Bookings are locked at `status: 'locked'` (`observe-views.ts:5477`) and cannot be cancelled from the UI (`machinery.ts:1986-2035`).
- (new) The drill-vs-plant crop-fit distinction is only in the hire tool description (`hire-contractor.ts:208`), not in the board, so a student must read a long tool description to learn that drilling is for small grain and cover crops.

## Proposed UX

- **Field card drill line:** "Drill window · soil 11 °C · cover-crop seed 3 bags · residue heavy" with "Book drill crew" and "Drill field" as separate verbs.
- **Drilling board card:** drill glyph, "Custom drilling", "Small-grain and cover-crop seeding crew", "$28-$70/acre by demand" (base $28, 2.5x ceiling), next week, and a capacity pill with a "small pool" note and the number ("4 crew-days left").
- **Service comparison drawer:** a two-column table with row headers - best crops, base price, typical pool size, what each is for, enabling action - using the visible names "Custom drilling" and "Custom planting"; it opens the first time both are visible and stays one click away.
- **Drilling drawer:** base rate, peak week 6, the weekly strip with rate, booked share and crew-days left, the full scan when the pool is tight, "What this does / does not do" (reserves a drill crew; does not supply seed, does not guarantee emergence), and the standing meter.
- **Wizard:** Field (crop fit inline: "cover crop fits drilling; corn fits planting"), Week (strip plus available crew-days), Review (seed on hand, soil temperature against the gate, acres x rate = total, crew-days, cash after, 25% penalty).
- **Confirm receipt:** week, crew-days, cost, "drill not done", with "Drill field" and "Done"; it stays until dismissed.
- **Drill hand-off:** seed picker by crop and variety, soil thermometer, acres prefilled and bounded, seeding rate bounded by the schema and defaulted from the variety, a live population and seed-used preview, a residue-too-heavy warning, and a "Drill field" button disabled only with a written reason.
- **Deal block:** acres x rate = seed used, seed cost, crew cost, soil temperature against the gate.
- **Drill receipt:** stand established, seed used, crew and seed cost lines, with "Drill another field".
- **Stand report:** drilled population, emergence outlook, residue note and seed used, linked from the receipt.
- **Pool-low chip:** amber with a book-now hint and a keyboard-reachable week scan when the next week with room is far out.

## Data and server needs

- Stop defaulting missing quote fields to 0 (`observation.ts:1515-1516`); keep `remainingCapacityPct`, `quotedRateCents` and crew-day counts absent so the UI can say "capacity not published".
- Surface `poolCrewDays`, `bookedCrewDays`, `availableCrewDays` and `baseRateCents` per week in the drill strip and the comparison drawer - they are already in `ContractorWeekQuoteView` (`protocol.ts:1667-1677`) and the quote table (`crew-plan.ts:99-154`).
- Surface `nextEnablingTool`/`recordedOnly` from `ContractorBookingView` (`observation.ts:1480-1501`) and give the immediate-use rejection a specific message (`hire-contractor.ts:262-280`; `language.ts:576-577`).
- Project seed bags on hand, variety price, soil temperature and residue into the field/hand-off view (`entity-choices.ts:39-81`; `crop-plan.ts:123-133,366-375`).
- Add a drill-result stand projection (population, emergence, residue note, seed used) from the plant settlement.
- Expose `cancel_contractor_booking` (`machinery.ts:1986-2035`) with a penalty and standing preview.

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
- **Missing the small pool in a peak week** - prevention: the capacity pill notes "small pool" and the strip shows crew-days left; recovery: the full scan shows the next week with room, even if far.
- **Treating the booking as drilling done** - prevention: the hand-off stays with the "Drill field" button; recovery: an immediate-use attempt is redirected to the drill action (`hire-contractor.ts:262-280`).
- **Drilling without seed or into cold soil** - prevention: the hand-off shows seed status and the thermometer; recovery: an inline "Buy seed" keeps the booking.
- **A week that looks open because crew-days are unpublished** - prevention: "not published", never 0 or "open" (`observation.ts:1515-1516`); recovery: the scan shows the next week with a published count (`contractor-desk.tsx:610-617`).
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
- [ ] At 360 px there is no horizontal overflow, the week strip is keyboard-scrollable, and targets meet 44 px.
- [ ] Axe is clean for serious/critical and a test names the smaller-pool trade-off and the no-crop-without-drill rule.

## Core dependencies (out of scope)

- Drilling-versus-planting agronomy, emergence and residue handling are engine-owned; the UI translates their outcomes.
- Cover-crop benefits (erosion, nutrients, grazing) are separate core systems; this prompt only shows what exists.
- Whether drilling and planting should share one crew pool or two is a simulation design question; the UX reflects the configured pool.
