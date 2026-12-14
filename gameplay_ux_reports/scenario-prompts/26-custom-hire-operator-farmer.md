# Custom-hire operator (selling field services) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/26-custom-hire-operator-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the dashboard has a real contractor desk for *buying* crew capacity (quote table, capacity calendar, booking wizard) and the engine already publishes custom-hire offers, but the *selling* side - an offer board with owner hours, a job ticket with margin, standing history, and accepted/delivered/paid states - exists only as a generic engine-facts slice.

## What the prompt asks for

- Read published neighbour offers: rate, units, deadline, required machine class, owner hours, regional capacity and your standing - without invented demand.
- Keep the fleet fit: buy or lease, refuel, maintain and repair, with downtime and cost shown before a job is booked.
- Quote, then accept, and keep "accepted" distinct from "delivered field work".
- Deliver the pass, post machine and fuel, and change the neighbour's field.
- Get paid once: published rate x units, caps, direct costs, late liability, one balanced posting.
- Protect standing: timely work helps, late or failed work hurts, and the effect is visible before accepting.
- A Service desk with offer board, fleet strip, booking calendar, standing card and job ticket, plus suggestion cards.
- Journal and inbox lines for quotes, deliveries and penalties, with plain-language codes.
- Manual parity through the market, machinery, shop and community tool groups with job and machine pickers.
- An AI cockpit service view listing quotes, acceptances, deliveries, standing changes and rejected calls with codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Published offer board with terms | partial | partial | no | `observe-views.ts:1390-1408` publishes offers (rate, units, licence, standing, cap) into `sales.customHire`; `market-desk.tsx:728` renders it as a generic `EngineSlice`; no deadline, field size, machine class or owner hours |
| Quote a job, then accept it | partial | yes | no | `quote_custom_job` and `accept_custom_job` are registered (`market-channels.ts:1389-1410`); the Guided catalog exposes only "Accept a custom job" (`action-catalog.ts:873-878`), with no quote card |
| Fleet strip (machine, condition, fuel, service, booking) | partial | partial | no | Contractor desk service rows (`contractor-desk.tsx:246-259`); machine care wizard (`machine-care-wizard.tsx:56-78`) and `machine-dossier.ts:210-363` repair/booking boards live in the Equipment desk, not beside a job |
| Booking calendar with conflicts | partial | partial | no | `contractor-desk.tsx:477-514` capacity calendar; `crew-plan.ts:135-186` marks booked/open days but never warns about two overlapping jobs |
| Job ticket with margin, fuel, wear, late liability | partial | partial | no | `contractor-plan.ts:57-70` estimates acres x rate only; `contractor-desk.tsx:202-208` separates "Quote vs settled" but has no margin, fuel, wear or liability line |
| Standing card with last changes and causes | partial | no | no | Band and score appear only inside the booking preview (`contractor-booking-wizard.tsx:124-131`); `protocol.ts:920-921` carries `contractorScore`/`contractorBand`, with no change history |
| Accepted / delivered / paid as distinct states | partial | partial | no | `ContractorBookingView.status` (`protocol.ts:893-909`) and `deliveryStage` (`haul-plan.ts:8-14`) for deliveries; no job state triad or pending-delivery queue |
| Warnings before commitment | partial | partial | no | Capacity calendar and quote capacity left (`contractor-desk.tsx:411-413`); the ancillary cap is published (`observe.ts:2104-2107`) but shown as a raw fact; no late-liability warning |
| Owner-hours check before accepting | no | partial | no | The engine refuses oversized jobs (`custom-job-market.ts:380-388`); `observation.ts:509-526` projects no owner-hours field, so the desk cannot show it |
| Machine service, repair, refuel with cost | partial | partial | no | `machine-care-wizard.tsx:56-78` (machine -> operation), `equipment-desk.tsx` repair/quote boards; downtime is not tied to a booking |
| Journal/inbox for quotes, deliveries, penalties | partial | partial | no | Local journal (`language.ts:117-153`); `CODE_TEXT` (`language.ts:3-30`) has no contractor or custom-job codes, so unknown codes degrade to underscored words (`language.ts:32-38`) |
| AI cockpit service view with rejected calls | no | no | partial | `AIScreen.tsx:98-101` offers only log/timeline views; `decision-trace-panel.tsx` groups tool calls but has no service entity or standing view |
| Teaching and empty state | partial | n/a | n/a | Per-panel empties (`contractor-desk.tsx:350-352`) but no guided empty state; `tutorial.ts:70-106` has no service-business objective |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The Contractor desk is the *buy* side. `contractor-desk.tsx:295-341` lists services to hire and `contractor-booking-wizard.tsx:67-87` opens `hire_contractor`; nothing in the desk issues a quote to a neighbour or tracks your own booked work.
- The sell-side data exists but is unshaped: `observe-views.ts:1390-1408` sends offer id, rate, units, licence, standing and cap, while `protocol.ts:809-811` types it only as `customHire?: unknown`, so the UI cannot label an amount, a unit or a cap.
- Owner hours, machine qualification and the hour-conflict refusal (`custom-job-market.ts:380-388`) never reach `ContractorBookingView` (`protocol.ts:893-910`) or the custom-hire slice, so the player cannot see the constraint before accepting.
- There is no job ticket: `contractor-plan.ts:57-70` computes only acres x rate, and `settlement-preview.ts:148-198` can itemize a settlement when the engine sends one, but no service-job preview supplies fuel, wear, travel, labour or late liability.
- Standing is one band and score (`protocol.ts:920-921`) with no last-three changes or causes; the prompt's "quiet asset that is your reputation" has no UI at all.
- `suggestions.ts:91-93` maps frost to spray and heat to irrigate, and `suggestions.ts:102-333` covers harvest, feed, pest, storage and deadlines, but no card ever says "a machine needs service" or "an offer expires today".
- `hints.ts:3-32` has no contractor, custom-job or machinery-maintenance hint, so the generic chore browser teaches none of these verbs.
- `glossary.ts` defines crew day (`glossary.ts:381-387`) but not standing, ancillary cap, header width, wear or custom hire, all of which the prompt says to explain on first use.
- The AI cockpit is a job log (`AIScreen.tsx:98-101`, `343-345`); rejected service calls are only visible as raw text, not as a coded list with the next valid action.

## Proposed UX

- **Service desk** as a farmstead-map desk (Office tab "Service") with five panels in one column: Offer board, Booking calendar, Fleet strip, Standing, Season P&L. The header carries the week, owner hours left today, active bookings and cash, each as a labelled chip.
- **Offer board:** one card per published neighbour job - neighbour, service, field with acres, published rate and unit ("$18/ac"), units, deadline chip ("closes day 96", amber under 3 days), required machine class, owner hours, and licence badge. The card's primary button is *Quote*, never *Accept*.
- **Quote dialog:** reads back the published terms unchanged (no invented price), shows a one-line "why this rate" (regional capacity, your standing tier), and offers Accept / Not now. Accepting turns the card into a booking with an "accepted" chip; the field work stays a separate pending step.
- **Job ticket:** rate x units, travel, fuel, wear, labour, late liability and margin, each row tagged `estimate` or `settled` (`settlement-preview.ts:25-33` already models this distinction). The margin row is a table with a summary sentence, not a bar.
- **Booking calendar:** keyboard grid plus a text agenda of the same bookings; each block names job, field, machine and crew, and two overlapping jobs get a conflict banner with the hours that overlap.
- **Fleet strip:** one card per machine with condition, fuel range in hours, location, next service and current booking; "Service" and "Repair" open `machine-care-wizard` prefilled with that machine, and a machine in the shop shows its calendar block.
- **Standing card:** tier, score, and the last three changes with cause ("+2 delivered on time", "−5 late delivery"). Before accepting, the quote dialog previews the standing effect of a late finish.
- **Season P&L:** service revenue, ancillary income against its cap, machinery, fuel, upkeep, cancellations and late costs, reconciled to `season-recap.tsx:100-115` settled vs estimated rows.
- **Empty state:** "No offers yet. The board refreshes as neighbours post; a well-maintained machine is required before you can quote." with a single *Open the fleet strip* action.
- **Suggestion cards:** "Combine #2 is due for service before Thursday's booking" and "Offer from Hanson closes in 2 days" - each opens the right card, never auto-accepts.

## Data and server needs

- Promote `SalesDeskView.customHire` (`protocol.ts:809-811`) from `unknown` to a typed view: offers with `offerId`, service, neighbour, fieldId, acres, rateCents, unit, units, deadlineDay, requiredMachineClass, ownerHours, licenceRequired, standingTier and `enablingTool`.
- Project `ownerHoursAvailable` and the hour-conflict reason from `custom-job-market.ts:380-388` into the same view so the desk can disable Accept with a plain reason.
- Add `standingsHistory` (delta, cause, day) next to `contractorScore`/`contractorBand` in `ContractorDeskView` (`protocol.ts:912-924`); the engine already knows the multiplier.
- Surface `seasonAncillaryRemainingCents` (`observe-views.ts:1397-1402`) as "ancillary cap: $X left" with a unit, not a raw key.
- Map engine codes for custom hire into `CODE_TEXT` (`language.ts:3-30`) so a refusal reads as a sentence with the next valid action.
- Add a service-job settlement projection (rate, units, fuel, wear, labour, late liability, margin) or reuse the existing settlement details so `settlementPreview` can itemize it (`settlement-preview.ts:148-198`).

## Accessibility

- Calendar: arrow-key grid with a parallel text agenda, `aria-label` per day, and focus restored to the booking after a dialog closes - `CalendarStrip` (`game-ui.tsx:505-558`) is a row of buttons, not yet a grid with an agenda.
- Machine state is never colour-only: "needs service", "down", "booked" are words with icons, echoing the `TONE` map (`contractor-desk.tsx:34-38`) that is currently colour-only.
- Units everywhere (acres, hours, litres, $/ac, $/h) with tabular figures; the margin ticket is also readable as a plain table.
- Reduced motion removes the calendar slide and gauge transitions; the new booking appears immediately with a static highlight.
- 8th-grade copy; "header width", "wear", "standing" and "ancillary cap" get first-use glossary entries in `glossary.ts`.
- The offer deadline is a text date, not a pulse dot; the expiry chip also changes wording ("closes in 2 days").

## Player mental model and learnability

- **Prerequisites:** the student knows a service business sells time and machine work, and that a machine has limits.
- **Likely misconception:** that accepting a job means delivering it, or that the posted rate is profit. The three state chips (accepted, delivered, paid) and the estimate/settled ticket correct both.
- **First success:** completing one small neighbour job and reading a ticket whose margin line explains the gap between the posted rate and the net.
- **Teaching order:** browse, quote, accept, deliver, get paid, then maintenance, cancel and standing.
- **Safe practice:** practice mode; quotes are free, and a booking can be cancelled with its penalty shown before the penalty window.

## Usability risks

- **Revenue is mistaken for completed work** - prevention: "accepted" and "delivered" are separate chips on the booking, and the pending-delivery action is first in the queue; recovery: the job ticket shows revenue posted while work is pending.
- **Machine capacity is assumed** - prevention: the offer states the required class and the fleet strip shows the gap; recovery: the refusal names the header, horsepower or implement.
- **The cancellation penalty is a surprise** - prevention: the penalty appears on the booking and in the cancel dialog (`contractor-booking-wizard.tsx:119-122` already documents a 25% figure); recovery: the receipt reconciles.
- **Trust risk - the margin is read as guaranteed** - prevention: every ticket line is labelled estimate or settled, and late liability is shown; recovery: the season P&L reconciles actuals.

## Emotional experience and pacing

- **Before:** pride in the fleet and the calendar; the week looks full and the machines look ready.
- **During:** logistics pressure - fuel, travel, weather, a machine that needs attention, a deadline sliding.
- **After:** satisfaction when the neighbour's field is done and the ticket settles; a wince when standing drops.
- **Peak and ending:** the peak is a fully booked week delivered on time; the ending is the season P&L. Remove the feeling of being a taxi service: every job should teach something about capacity or margin.

## Juice and feedback moments

- **Job accepted** (level 1): the offer card folds into the calendar slot and the ticket appears with its terms; reduced motion: static swap; sound: none.
- **Pass delivered** (level 2): the field tile updates and the delivery chip turns done; reduced motion: final tile; sound: a short engine wind-down, opt-in.
- **Machine repaired** (level 2): the condition gauge fills and the paused booking chip flips to ready; reduced motion: final values; sound: one warm mechanical click, opt-in.
- **Season P&L** (level 3): the revenue and cost columns settle, then the net; reduced motion: final table; sound: a quiet page turn, opt-in.

## Open questions

- Should the game auto-schedule deliveries within a booked week, or make every slot a choice?
- How much shop detail is fun before the operator becomes a mechanic?
- Does standing need to be visible as a number, or is a tier and a cause enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The offer board shows only published neighbour work with its terms.
- [ ] Owner hours and machine class are checked before a job is accepted, and a refusal says which one failed.
- [ ] Accepted, delivered and paid are distinct states on the booking.
- [ ] Revenue posts at most once per job, within caps, with late liability visible.
- [ ] Standing changes after timely, late or cancelled work, and the cause is shown.
- [ ] Cancelling a booking shows its penalty before confirm.
- [ ] Any value the engine does not publish shows "unavailable", never a guess.

## Core dependencies (out of scope)

- The custom-job market, published rates and acceptance terms are engine and catalog authority; the UI displays them.
- Owner hours, machine qualification, wear and fuel are engine rules; the UI shows the constraints.
- Contractor capacity, booking and cancellation terms are engine authority; the UI displays the week and the cost.
- Standing, reputation multipliers and the ancillary cap are engine rules; the UI shows the changes.
- Ledger, NAV and tax obligations are engine authority; the UI reconciles the P&L.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): typed infrastructure/farm-plan/negotiation/custom-hire/land-enterprise slices; desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - The Contractor desk is the *buy* side. `contractor-desk.tsx:295-341` lists services to hire and `contractor-booking-wizard.tsx:67-87` opens `hire_contractor`; nothing in the desk issues a quote to a neighbour or tracks your own booked work.
  - The sell-side data exists but is unshaped: `observe-views.ts:1390-1408` sends offer id, rate, units, licence, standing and cap, while `protocol.ts:809-811` types it only as `customHire?: unknown`, so the UI cannot label an amount, a unit or a cap.
  - Owner hours, machine qualification and the hour-conflict refusal (`custom-job-market.ts:380-388`) never reach `ContractorBookingView` (`protocol.ts:893-910`) or the custom-hire slice, so the player cannot see the constraint before accepting. - likely addressed - verify
  - There is no job ticket: `contractor-plan.ts:57-70` computes only acres x rate, and `settlement-preview.ts:148-198` can itemize a settlement when the engine sends one, but no service-job preview supplies fuel, wear, travel, labour or late liability.
  - Standing is one band and score (`protocol.ts:920-921`) with no last-three changes or causes; the prompt's "quiet asset that is your reputation" has no UI at all.
  - `suggestions.ts:91-93` maps frost to spray and heat to irrigate, and `suggestions.ts:102-333` covers harvest, feed, pest, storage and deadlines, but no card ever says "a machine needs service" or "an offer expires today".
  - `hints.ts:3-32` has no contractor, custom-job or machinery-maintenance hint, so the generic chore browser teaches none of these verbs.
  - `glossary.ts` defines crew day (`glossary.ts:381-387`) but not standing, ancillary cap, header width, wear or custom hire, all of which the prompt says to explain on first use. - likely addressed - verify
  - The AI cockpit is a job log (`AIScreen.tsx:98-101`, `343-345`); rejected service calls are only visible as raw text, not as a coded list with the next valid action.
- **Verification:** spot-checked in source: `CustomHireBoard` lives in `market-depth.tsx:620` and `customHire` is projected in `protocol.ts`/`observation.ts`.
