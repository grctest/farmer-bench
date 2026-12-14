# Custom combine harvest - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-01-custom-combine-harvest.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the Contractor desk reads quotes, a three-step booking wizard computes a crew cost and standing is shown, but the quote curve, peak marker, maturity state, settlement reconciliation and standing consequences are still missing.

## What the prompt asks for

- Discover the combine harvest service, read its eight-week quote curve, find a week with crew capacity and book a real field.
- Make the seasonal rhythm legible: peak week 30 with a three-week spread; booking early into a lower-share week saves money and secures crew-days.
- Guarantee the hire is real work, not a receipt: the crew settles a harvest only on a mature stand, and the player sees grain delivered and the ledger reconciled.
- Teach the reputation loop: honouring raises standing (+2) and effective capacity (0.8-1.2×); cancelling costs 25% and drops standing (-3).
- Keep every refusal specific and recoverable: peak exhaustion, wrong phase, immature stand, below-quote offer, missing field, external labour disallowed.
- Guided Farm: a "Harvest ready" task, a guided first booking, a "Harvest booked" card and a settlement card.
- Manual: Contractor market, More Tools entries, field harvest action, My Bookings, Reputation panel, work-order detail.
- AI cockpit: the model's quote read, week scan, booking call, maturity wait, settlement and standing change.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = the desk or raw data is reachable but not taught or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Discover the combine service | yes | yes | no | `Contractor services` lists Combine with a Book button (`contractor-desk.tsx:39-49,295-341`) |
| Eight-week quote curve with peak week | partial | partial | no | A quote table exists (`contractor-desk.tsx:387-471`) but shows no chart, peak marker, base rate or ceiling; only the cheapest week is badged (`:419-440`), while `PEAK_WEEK` stays engine-only (`contractor-capacity.ts:73-85`) |
| Capacity calendar with booked share | partial | partial | no | `CalendarStrip` marks booked/open days (`contractor-desk.tsx:477-514`, `crew-plan.ts:135-176`) but shows no booked share, no "you have booked" marker and no crew-day pool |
| Book a field and week | partial | partial | no | `ContractorBookingWizard` pre-fills field/service/startDay/acres (`contractor-booking-wizard.tsx:67-87`); the generic action dialog commits and the plan tray can batch |
| Maturity state legible | no | no | no | `standStage` is computed in the engine booking row (`observe-views.ts:4755-4809`) but dropped by `CONTRACTOR_BOOKING_KEYS` (`observation.ts:517-534`); the wizard's field list omits the stage it already has (`contractor-booking-wizard.tsx:152-157`, `entity-choices.ts:50-60`) |
| Grain delivered and ledger reconciled | partial | partial | no | The action review can itemize the hire ticket (`action-dialog.tsx:240-360`, `settlement-preview.ts:148-190`); no contractor-specific settlement card compares cost with grain |
| Reputation (+2/-3) and capacity multiplier | partial | partial | no | Band and score appear in the preview (`contractor-booking-wizard.tsx:124-131`); the 0.8-1.2× factor is engine-only (`contractor-capacity.ts:499-517`) and the standing effects are hidden (`hire-contractor.ts:1139-1153`, `coop-system.ts:609,1252`) |
| Cancellation penalty preview | partial | partial | no | The wizard previews the 25% penalty (`contractor-booking-wizard.tsx:119-122`); cancelling uses a specialist form (`machinery.ts:1994-2040`) with no dedicated dialog |
| Specific refusals with a next action | partial | partial | no | `OutcomeBanner` shows a headline, code text and an enabling tool when present (`outcome-banner.tsx:193-237`); `nextAvailableWeek` remains a raw detail (`hire-contractor.ts:550-570`) and `language.ts:3-38` has no contractor-specific wording |
| AI booking and settlement reasoning | no | no | partial | The cockpit streams logs (`AIScreen.tsx:170-208`); the decision trace lives only on the evidence page (`RunDetail.tsx:553`) |

## Gaps

- The quote view publishes a rate and remaining percentage but not the pool, booked share or base rate (`crew-plan.ts:79-115`), so the player cannot see why the rate climbs or where week 30 is.
- The peak marker, base rate and ceiling multiple exist in the engine (`contractor-capacity.ts:18-19,73-85`) and nowhere in the client.
- Maturity is invisible before booking. A booking on an immature stand is accepted, then deferred at Night with a notice (`coop-system.ts:890-920`) that never reaches the dashboard; only the immediate hire path refuses `CROP_NOT_MATURE` (`hire-contractor.ts:833-847`).
- The booking projection drops `standStage`, `enablingTool`, `nextEnablingTool` and `recordedOnly` (`observation.ts:517-534`) even though the engine computes them (`observe-views.ts:4755-4809`).
- No standing-effect preview or receipt: +2 is applied on immediate hire and at settlement (`hire-contractor.ts:1139-1153`, `coop-system.ts:1252`), -3 on forfeiture (`coop-system.ts:609`), and the multiplier formula is never explained.
- No settlement card for a booking: the selected record only says `Settled` or `Open / quoted` (`contractor-desk.tsx:201-209`), and grain delivered is not compared with cost.
- There is no "you have booked this week" marker and no post-booking task ("Wait for maturity", "Rebook if the window will be missed").
- Cancellation is buried in the All tools list; the confirm is a generic form submit, not a consequence dialog.
- The cheapest-week badge is the only seasonal cue; it does not say that the rate tracks scarcity or that peak demand sits at week 30.

## Proposed UX

- **Combine harvest card** at the top of the Contractor desk: base rate, peak week with a small season glyph, pool size, current quote range, and "Best booked early: rates rise as crews fill".
- **Quote chart** above the table: weeks on the x-axis, ¢/acre on the y-axis, a ceiling line, a peak marker, the current week highlighted, and the player's booked weeks flagged; the existing table stays as the data equivalent.
- **Capacity rows**: week, rate, booked share, crew-days left, and a disabled reason when a week is exhausted; a "You have 2 crew-days booked" chip on matching rows.
- **Booking dialog**: field picker with crop, acres, stage and a maturity chip; computed crew-days (`ceil(acres/10)`); quote per acre; a minimum accepted offer; total locked cost; the 25% cancellation penalty; the standing effect; and the plain sentence "This reserves crew capacity. The harvest settles when the stand is mature."
- **My Bookings** as a real table: status chip (booked / in progress / settled / cancelled / forfeited), week, field, acres, crew-days, locked cost, standing effect, and row actions (wait, rebook, cancel).
- **Settlement card** when the booking resolves: cost paid, tonnes delivered, grade and moisture, and a "was it worth it?" line comparing cost with grain value.
- **Standing card**: score, band, base pool, multiplier and effective crew-days, with "Standing expands your share; it does not create crews."
- **Refusal panel**: cause, next available week as a button, and the enabling tool when one applies.
- Primary flow: harvest-ready task → open the combine card → scan weeks → pick a field and week → review cost, penalty and standing → confirm → wait for maturity → read the settlement.

## Data and server needs

- `ContractorWeekQuoteView`: add `baseRateCents`, `poolCrewDays`, `bookedCrewDays`, `farmBookedCrewDays` and `peakWeek` (all derivable from `contractorWeekQuote`, `contractor-capacity.ts:311-344`).
- `ContractorBookingView`: add `standStage`, `enablingTool`, `nextEnablingTool` and `recordedOnly`; keep the existing `cancellationPenaltyCents` (`protocol.ts:893-911`).
- `ContractorDeskView`: add `capacityMultiplier` and `basePoolCrewDays` beside `contractorScore`/`contractorBand` (`protocol.ts:912-924`).
- A typed refusal result with `nextAvailableWeek`, `service`, `weekIndex` and `enablingTool` instead of free-form details (`hire-contractor.ts:550-570`).
- Settlement delta for a completed booking: grain quantity, value cents, cost cents and the standing delta, so the card can reconcile without recomputing engine rules.
- Redaction: crew pools and shares are public; the seeded demand curve stays server-side.

## Accessibility

- The quote chart has a full data table; peak and current week are text labels, not colour alone.
- Weeks are written as "Week 30 (days 204-210)", not bare numbers.
- Cost fields show units (¢/acre, ¢ total) with tabular figures and right alignment.
- The booking dialog is keyboard operable with focus management and inline errors tied to fields.
- Cancellation is a real dialog with consequence text, and the confirm button is not the default focus.
- `prefers-reduced-motion` disables chart and calendar transitions (`juice.ts:8-22`).

## Player mental model and learnability

- **Prerequisites:** the student has a mature crop, no adequate combine, and knows a work order needs a machine and crew.
- **Likely misconception:** "booking the crew harvests the field." The booking reserves crew-days; the harvest settles only when the stand is mature and the crew completes the work order.
- **First success:** read the quote chart, pick a week with remaining crew-days, and see the booking in the calendar with its locked cost.
- **Teaching order:** read the quote curve → scan capacity → book a week and field → wait for maturity → read the settlement.
- **Safe practice:** the guided first booking walks quote → week scan → field → confirm, and the cancellation penalty is previewed before the player commits.

## Usability risks

- **Booking peak week 30 at the highest quote** - prevention: the peak marker and the "best booked early" hint sit beside the chart; recovery: the dialog shows the quote per week so the player can switch before confirming.
- **Expecting grain before maturity** - prevention: the booking card shows the stand stage and a "Wait for maturity" state; recovery: the settlement waits with a clear reason and an option to rebook if the window will be missed.
- **Offering below the quote floor** - prevention: the form shows the minimum accepted offer inline; recovery: the field explains the floor and keeps every entered value (`hire-contractor.ts:578-593`).
- **Trust risk: reading the crew cost as the whole story** - prevention: the settlement card compares cost with grain value delivered and labels the quote as a quote until the locked cost posts; recovery: the ledger posts once and the "was it worth it?" line reconciles both.
- **Cancelling by reflex** - prevention: the dialog names the 25% penalty and the standing loss before confirming; recovery: the cancel is explicit and the booking stays until confirmed.

## Emotional experience and pacing

- **Before:** urgency - the corn is ready and the machine is missing.
- **During:** planning focus while reading the quote curve and weighing weeks against maturity.
- **After:** relief at settlement when grain is delivered and the cost reconciles; a sting when the price was peak.
- **Peak and ending:** the combine finishing the work order is the peak; the settlement card is the ending. Remove the fear that the hire is a receipt with no work.

## Juice and feedback moments

- **Quote week selected** (level 1): the week row highlights with rate, booked share and crew-days left; reduced motion: same highlight, no slide; sound: none.
- **Booking confirmed** (Guided Farm 2 / Manual 1 / AI cockpit 0): the calendar fills the reserved crew-days and the work-order chip appears; reduced motion: instant chips; sound: calendar stamp, opt-in.
- **Settlement** (Guided Farm 3 at the harvest milestone / Manual 1 / AI cockpit 0): tonnes delivered count up to the settled value, grade and moisture settle, and the cost line reconciles; skippable; reduced motion: final values with a highlight; sound: grain pour, opt-in.
- **Standing change** (level 1): the +2 or -3 appears once beside the capacity multiplier; reduced motion: same; sound: none.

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
- [ ] Standing changes (+2/-3) and the capacity multiplier are explained.
- [ ] Every refusal names the cause and a next valid action.
- [ ] Peak-week scarcity is a lesson, not a dead end.

## Core dependencies (out of scope)

- Seeded crew-day pools, Gaussian demand, the rate curve, reputation math and settlement are core-owned (`contractor-capacity.ts`, `coop-system.ts`); the UI presents the published quotes, capacity and results.
- Harvest quality and moisture rules are engine-owned; the UI reflects them in the settlement rather than recomputing them.
- Header compatibility and combine settings are engine rules; the UI should surface the refusal and the enabling tool, not duplicate the check.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - contractor shelf/peak marker
- **Still open** (this report's own Gaps):
  - The quote view publishes a rate and remaining percentage but not the pool, booked share or base rate (`crew-plan.ts:79-115`), so the player cannot see why the rate climbs or where week 30 is. - _likely addressed - verify_ (wave: "contractor shelf/peak marker")
  - The peak marker, base rate and ceiling multiple exist in the engine (`contractor-capacity.ts:18-19,73-85`) and nowhere in the client. - _likely addressed - verify_ (wave: "contractor shelf/peak marker")
  - Maturity is invisible before booking. A booking on an immature stand is accepted, then deferred at Night with a notice (`coop-system.ts:890-920`) that never reaches the dashboard; only the immediate hire path refuses `CROP_NOT_MATURE` (`hire-contractor.ts:833-847`). - still open
  - The booking projection drops `standStage`, `enablingTool`, `nextEnablingTool` and `recordedOnly` (`observation.ts:517-534`) even though the engine computes them (`observe-views.ts:4755-4809`). - still open
  - No standing-effect preview or receipt: +2 is applied on immediate hire and at settlement (`hire-contractor.ts:1139-1153`, `coop-system.ts:1252`), -3 on forfeiture (`coop-system.ts:609`), and the multiplier formula is never explained. - still open
  - No settlement card for a booking: the selected record only says `Settled` or `Open / quoted` (`contractor-desk.tsx:201-209`), and grain delivered is not compared with cost. - still open
  - There is no "you have booked this week" marker and no post-booking task ("Wait for maturity", "Rebook if the window will be missed"). - still open
  - Cancellation is buried in the All tools list; the confirm is a generic form submit, not a consequence dialog. - still open
  - The cheapest-week badge is the only seasonal cue; it does not say that the rate tracks scarcity or that peak demand sits at week 30. - still open
- **Verification:** 2026-12-13 wave audit; spot-checked in source: the contractor shelf now shows per-week rate/acre, booked, pool, left and capacity-left columns with cheapest and peak badges (`contractor-desk.tsx:420-480`; `crew-plan.ts:76-126`), which covers the pool/booked-share and peak-marker gaps; maturity-before-booking was not found stated in the client.
