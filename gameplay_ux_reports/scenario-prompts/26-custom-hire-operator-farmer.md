# Custom-hire operator (selling field services) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/26-custom-hire-operator-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - three of the persona's four pillars have real readouts. The People desk's Side income card shows buyer standing, a season cap left, published off-farm offers with rate/units/licence-required and a Record the job button (`src/_astro/src/components/game/people-desk.tsx:796-882`); the Equipment desk shows machine condition, repair days, fuel headroom, service due/downtime and a refuel action (`src/_astro/src/components/game/equipment-desk.tsx:256-290`, `:422-483`, `:721-777`); the Contractor desk shows service quotes, a capacity calendar, bookings and a cancellation penalty with standing loss (`src/_astro/src/components/game/contractor-desk.tsx:408-450`, `:506-704`). Missing: there is no Service desk with offer board/fleet strip/booking calendar/standing card/job ticket, and critically no separate "accepted / delivered / paid" chips on a booking - the misconception the prompt most wants corrected.

## What the prompt asks for

- A Service desk on the farmstead map with offer board, fleet strip, booking calendar, standing card and job ticket.
- Reading published neighbour offers, owner-hour requirements, deadlines, regional capacity and standing without inventing demand.
- Keeping the fleet fit: buy/lease, refuel, maintain, repair, with downtime and cost before a job is booked.
- Quote then accept, knowing acceptance is not completed field work; deliver the pass with real field effect.
- Get paid once: published rate × units, caps, direct costs, late liability and one balanced posting.
- Protect standing: timely work helps, late/failed work hurts, effect visible before acceptance.
- In-dialog receipts for accepting and delivering with margin lines marked estimate/settled, standing change and field effect.
- Warnings: double-booked, machine down, travel too far, cap reached, late liability accruing.
- Accessibility: keyboard week grid with text agenda, word-only condition, units, reduced motion, 8th-grade copy.

## Current UX support

Legend: yes = complete; partial = reachable but missing the service frame, preview or recovery; no = absent; n/a = no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Service desk with offer board/fleet strip/calendar/ticket | no | n/a | partial | No Service desk in `office-dialog.tsx:76-242`; the pieces live in People, Equipment and Contractors. |
| Browse published neighbour offers with terms | partial | yes | partial | Side income card lists offers with rate/units/licence (`people-desk.tsx:833-861`) but no deadline or owner-hour line. |
| Owner hours and machine class checked before acceptance | partial | yes | partial | Owner's day ring (`people-desk.tsx:721-776`); machine header loss/power check (`equipment-desk.tsx:624-639`); no combined pre-accept check. |
| Fleet condition, fuel, service, downtime, repair cost | yes | yes | partial | Condition gauge, repair days, fuel headroom, service due, repair total and downtime (`equipment-desk.tsx:721-777`, `:884-894`). |
| Quote then accept as distinct steps | partial | yes | partial | `quote-job`/`accept-job` actions (`action-catalog.ts:1293-1307`); no two-stage booking surface. |
| Accepted / delivered / paid as separate states | no | partial | partial | No booking chip set exists; contractor rows show "Settled" or "Open / quoted" only (`contractor-desk.tsx:214`). |
| Deliver the pass with field effect | partial | yes | partial | Delivery is a work order on the queue (`GameScreen.tsx:1116-1121`); no service-specific delivery receipt. |
| Get paid once within caps with late liability | partial | yes | partial | `record-side-income` action with cap description (`action-catalog.ts:1310-1317`); season cap left text (`people-desk.tsx:824-830`); no balanced job ticket. |
| Margin estimate with cost lines labelled estimate/settled | partial | yes | partial | Sale estimate uses `state` labels (`sale-estimate.ts:44-140`); no job-ticket margin table. |
| Standing changes with cause | partial | partial | partial | Buyer standing on offers and contractor desk (`people-desk.tsx:824`, `contractor-desk.tsx:625-653`); delta "not published". |
| Booking calendar with conflict warning | partial | partial | n/a | Contractor capacity calendar (`contractor-desk.tsx:676-704`) is for capacity you buy, not your own booked jobs. |
| Cancellation penalty shown before confirm | partial | yes | partial | Penalty/standing loss reported on expired/cancelled bookings (`contractor-desk.tsx:648-653`); no pre-cancel dialog line. |
| In-dialog receipt with repeat action | partial | yes | n/a | Shared receipt stage and "Do another" (`action-dialog.tsx:115`, `:1065-1137`). |
| Accessibility: keyboard calendar + text agenda | partial | partial | n/a | No service calendar; contractor capacity calendar has a labelled grid (`contractor-desk.tsx:698-704`). |

## Gaps

- **No Service desk and no offer board with deadlines.** Offers on the Side income card show rate/units but not field size, deadline, required machine class or owner hours (`people-desk.tsx:839-860`).
- **Accepted/delivered/paid are not separate.** This is the core learning gap: no control renders the three chips, and a revenue posting can be read as completed work.
- **No job ticket.** Margin, travel, fuel, wear, labour, late liability and standing effect have no itemised surface; `sale-estimate.ts` is for lots, not jobs.
- **No fleet strip across jobs.** Machine cards exist per machine (`equipment-desk.tsx:256-290`) but there is no one-card-per-machine strip with current booking and next service together.
- **No service booking calendar with conflicts.** The capacity calendar is for hired contractors (`contractor-desk.tsx:676-704`), not for your own accepted jobs.
- **Standing delta not published.** The build explicitly says "Standing delta per booking: not published" (`contractor-desk.tsx:651-652`); the effect before acceptance cannot be shown.
- **Raw ids as labels.** Offer ids, booking ids and machine ids print in `font-mono` (`people-desk.tsx:844`, `equipment-desk.tsx:271`).
- **Small touch targets.** Side-income buttons are `h-6` (`people-desk.tsx:850-879`), under 44 px.
- **Disabled reason hidden.** Machine/offer buttons use `title={action.reason}` (`equipment-desk.tsx:236-240`), invisible on touch.
- **AI cockpit generic.** No quote/accept/deliver/standing call view with rejection codes (`AIScreen.tsx:633-645`).

## Proposed UX

- **Service workspace** in the Home tray (no new office desk needed - the brief says no new desks unless required): an offer board with neighbour, service, field size, rate, units, deadline, required machine class and owner hours with an expiry chip; a fleet strip of one card per machine with condition, fuel range, location, next service and current booking; a week booking calendar with a text agenda; a standing card with last three changes and causes; a job ticket.
- **Quote/accept flow:** reuse the shared ActionDialog (`action-dialog.tsx:115`) so Quote returns the published terms with no invented price, and Accept books the job with revenue terms attached. The booking card then renders **three separate chips** - Accepted, Delivered, Paid - with the pending delivery action first in the work queue.
- **Fleet actions:** refuel litres bounded by tank capacity and defaulting to the range gap, maintenance date defaulting to the next free shop day; preview shows fuel range now → after and condition now → after with downtime, using the existing `PreviewPanel` pattern.
- **Job ticket:** rate × units, travel, fuel, wear, labour, late liability and margin with each line marked estimate or settled, plus the standing effect if late; end on a receipt with "Quote another job" (`action-dialog.tsx:1129`).
- **Booking calendar:** keyboard week grid with Enter opening a booking, conflict warning when two jobs overlap, and a text agenda of the same data. Cancellation shows the penalty before confirm.
- **Season P&L:** service revenue, ancillary income within caps, machinery, fuel, upkeep, cancellations and late costs in the existing season recap.
- **Empty state:** "No offers yet. The board refreshes as neighbours post; a well-maintained machine is required before you can quote."
- Progressive disclosure: offer board and fleet strip always; calendar and ticket one layer; raw forms in More tools.

## Data and server needs

- Type `desks.contractor` and the custom-hire slice (consumed at `people-desk.tsx:805-830`, `contractor-desk.tsx:355-359`) to publish your own offers, bookings with accepted/delivered/paid states, owner hours, required machine class, deadline, travel, fuel/wear and margin lines with estimate/settled basis.
- Publish standing deltas with cause for timely, late and cancelled work; when the engine does not publish a per-booking delta, say "not published" rather than infer one.
- Publish cancellation penalty and late liability before confirm, not only after the event.
- Publish fleet condition, fuel capacity/headroom, service due and downtime from the existing equipment projection (`equipment-desk.tsx:422-483`, `:721-777`).
- Keep RNG-seed redaction (`observation.ts:255-268`); neighbour, job and machine identity stay visible with context, not bare ids.
- Any value the engine does not publish stays "unavailable" (`people-desk.tsx:820-828` already models this), never a guess.

## Accessibility

- Week calendar is a keyboard grid reachable by arrow keys with Enter opening a booking, Escape closing with a discard guard and focus returning to the slot; text agenda is the same data in reading order.
- No colour-only condition: machine states carry words ("needs service", "down", "booked").
- Units everywhere: acres, hours, litres, dollars per acre, tabular figures.
- Margin line is a table with a summary sentence, not only a bar.
- Reduced motion removes the calendar slide; booking appears immediately.
- 8th-grade copy; add handbook entries for header width, wear, standing and ancillary cap.
- 360 px: calendar becomes agenda list, chips stack, fleet strip one card per machine, 44 px actions (replace the current `h-6` buttons), axe-clean, names by neighbour/service/machine matching visible text.

## Player mental model and learnability

- **Prerequisites:** a service business sells time and machine work; a machine has limits.
- **Likely misconception:** accepting a job means delivering it, or the posted rate is profit. The three chips and the itemised ticket correct both.
- **First success:** completing one small job and reading the ticket.
- **Teaching order:** browse, quote, accept, deliver, get paid, then maintenance and standing.
- **Safe practice:** practice mode; quotes are free, and a booking can be cancelled before the penalty window with the cost shown.

## Usability risks

- **Revenue mistaken for completed work** - prevention: booking card shows Accepted/Delivered/Paid as separate chips; recovery: pending delivery is first in queue.
- **Machine capacity assumed** - prevention: offer states required class and fleet shows gap (`equipment-desk.tsx:624-639`); recovery: refusal names header/horsepower/implement.
- **Cancellation penalty a surprise** - prevention: penalty on booking and in cancel dialog; recovery: receipt reconciles.
- **Trust risk - margin read as guaranteed** - prevention: every ticket line labelled estimate or settled, late liability shown; recovery: season P&L reconciles actuals.
- **Offer disabled with no visible reason** - prevention: offer says "needs a 12-row combine" or "owner hours short" on the card; recovery: links to fleet strip/calendar.
- **Queue estimate read as promise** - prevention: travel/queue times marked estimates with a range; recovery: delivered receipt shows actual hours.

## Emotional experience and pacing

- **Before:** pride in the fleet and the calendar.
- **During:** logistics pressure - fuel, travel, weather, a machine that needs attention.
- **After:** satisfaction when the neighbour's field is done and the ticket settles; caution when standing drops.
- **Peak and ending:** a fully booked week delivered on time; ending is the season P&L. Remove the feeling of being a taxi service - every job should teach capacity or margin.

## Juice and feedback moments

- **Job accepted** (level 1): booking takes its calendar slot and ticket appears; reduced motion: static; sound: none.
- **Pass delivered** (level 2): field tile updates and delivery chip turns done; reduced motion: final tile; sound: short engine wind-down, opt-in.
- **Machine repaired** (level 2): condition bar fills and paused booking flips to ready; reduced motion: final values; sound: warm mechanical click, opt-in.
- **Season P&L** (level 3): revenue and cost columns settle, then net; reduced motion: final table; sound: quiet page turn, opt-in.

## Open questions

- Should the game auto-schedule deliveries within a booked week, or make every slot a choice? The current work-order queue auto-binds resources where available.
- How much shop detail is fun before the operator becomes a mechanic? The equipment dossier is already deep (`equipment-desk.tsx:721-777`).
- Does standing need to be a number, or is a tier and a cause enough? The build currently says the delta is not published.

## Acceptance criteria

- [ ] No JSON/tool names or raw job/machine ids on player surfaces; ids only in booking disclosures.
- [ ] Expensive/irreversible actions have preview and confirmation (`action-dialog.tsx:115`, `:476-506`).
- [ ] Results visible in journal/inbox and inspectable via Records.
- [ ] Offer board shows only published neighbour work with terms.
- [ ] Owner hours and machine class checked before acceptance.
- [ ] Accepted, delivered and paid are three separate chips on the booking.
- [ ] Revenue posts at most once per job within caps, late liability visible.
- [ ] Standing changes after timely/late/cancelled work with cause shown.
- [ ] Cancelling shows penalty before confirm.
- [ ] Unpublished values show "unavailable", never a guess (`people-desk.tsx:820-828`).
- [ ] Fuel litres, maintenance date and job fields bounded, unit-labelled and defaulted.
- [ ] Quote/accept/cancel dialogs show terms and margin estimate beside the choice, ending in a receipt.
- [ ] Service workspace axe-clean, 360 px no overflow, Escape returns focus to booking slot.
- [ ] A test names the behaviour: a booking renders three separate chips, never one.

## Core dependencies (out of scope)

- The custom-job market, published rates/terms, owner hours, machine qualification, wear and fuel, contractor capacity/booking/cancellation, standing/reputation multipliers, ancillary cap, ledger/NAV/tax are engine, catalog and scoring authority (`src/farmbench/...`). The UI displays published offers, bookings, machine state and receipts; it never invents demand or a price.
- Typing the custom-hire/contractor slices (`protocol.ts:2735-2839`) is a server data need listed above, not an engine change.
