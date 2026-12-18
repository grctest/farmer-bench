# Shared resource contention - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/06-shared-resource-contention-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The shared pool is real and visible: `ContractorWeekQuoteView` publishes `poolCrewDays`, `bookedCrewDays`, `availableCrewDays`, a quoted rate and a next-week pointer (`src/_elysia/app/src/protocol.ts:1667-1687`), and the Contractor desk renders an eight-week per-service table with Pool and Left columns and a "next week with capacity" line (`src/_astro/src/components/game/contractor-desk.tsx:505-620`). `ContractorBookingView` carries `crewDays`, `weekIndex`, `status` and `cancellationPenaltyCents` (`src/_elysia/app/src/protocol.ts:1689-1714`). What is missing is the booking experience: no bounded crew-day stepper, no enterprise/service/week picker set, no review step showing rate, total, pool before -> after and this booking's penalty, no in-dialog receipt and no cancellation dialog with the forfeit shown first. The desk also says the standing delta per booking is not published and only a cancelled booking reports its penalty (`src/_astro/src/components/game/contractor-desk.tsx:648-652`), so penalty consistency cannot be verified before commit.

## What the prompt asks for

- **One bounded pool:** every booking draws from one weekly crew-day pool; total bookings never exceed it.
- **Visible drawdown:** remaining pool updates after each booking and is shown before the next.
- **Week independence:** each week has its own pool; looking at another week does not free committed days.
- **Consistent penalties:** cancelling forfeits the same rate whichever enterprise booked.
- **Quote before commit:** weekly rate and penalty shown in the booking preview.
- **Honest refusals:** an over-subscribing booking is refused with remaining days and the next week that can take it.
- **Surfaces:** Contractor card, booking form, week strip, booking list, cancellation dialog, in-dialog receipt.
- **Accessibility:** pool bars with numbers in text, "Week 24" labels, 360 px week strip without page overflow, 44 px week/Cancel targets.
- **Progression:** one service -> second enterprise competing -> cross-week -> cancellation cost -> peak-week planning.
- **No typed ids:** enterprise, service and week are pickers; Cancel takes the booking from its row.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" = what the agent can call or read through tools and `TurnContext`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weekly pool per service with booked/available days | yes | partial | partial | Quote table with Booked, Pool, Left and Capacity-left columns (`src/_astro/src/components/game/contractor-desk.tsx:512-608`); view fields (`src/_elysia/app/src/protocol.ts:1667-1687`) |
| Remaining pool shown before booking | partial | partial | partial | The desk shows `remainingCapacityPct`; the wizard shows `availableCrewDays` for each week (`src/_astro/src/components/game/contractor-booking-wizard.tsx:212-241`) |
| Next week with capacity | yes | partial | partial | "next week with capacity" line per service (`src/_astro/src/components/game/contractor-desk.tsx:610-617`); `nextWeekWithCapacity` in the view (`src/_elysia/app/src/protocol.ts:1682-1683`) |
| Bounded crew-day stepper with "(of N free)" | no | no | no | No `crewDays` override exists in the curated action fields (`src/_astro/src/game/action-fields.ts:1-1200`); the wizard uses a quantity input with no published maximum |
| Enterprise, service and week pickers | partial | partial | no | Week choices are buttons from the quoted weeks (`src/_astro/src/components/game/contractor-booking-wizard.tsx:56-57, 220-241`); no enterprise picker is derived from active domains |
| Rate and total quoted before commit | partial | partial | partial | Wizard shows rate per acre and remaining capacity, with "Estimate only: the engine quotes at booking and settles on..." (`src/_astro/src/components/game/contractor-booking-wizard.tsx:114-128`) |
| Cancellation penalty previewed before confirm | no | no | partial | `cancellationPenaltyCents` is published on a booking (`src/_elysia/app/src/protocol.ts:1704`), but the desk says only a cancelled or expired booking reports its forfeited penalty (`src/_astro/src/components/game/contractor-desk.tsx:648-652`) |
| Same penalty rate for every enterprise | no | no | no | No cross-enterprise rate is printed; "Standing delta per booking: not published" (`src/_astro/src/components/game/contractor-desk.tsx:651-652`) |
| In-dialog booking receipt with pool after | no | no | no | Generic ToolReceipt stage (`src/_astro/src/components/game/action-dialog.tsx:1043-1090`); no contractor-specific receipt |
| Booking list per enterprise with status | partial | no | partial | Bookings are filtered from records by a regex and shown in a table (`src/_astro/src/components/game/contractor-desk.tsx:331-376, 463-503`); `status` exists in the view (`src/_elysia/app/src/protocol.ts:1702`) |
| Week strip with independent pools | partial | no | partial | Quotes are per week (`src/_astro/src/components/game/contractor-desk.tsx:547-606`); no interactive week strip that changes the form context |
| Oversubscription refusal with days and next week | no | no | partial | The desk notes a full pool still refuses the booking (`src/_astro/src/components/game/contractor-desk.tsx:648-650`); no refusal copy names remaining days and next week in the form |
| Plain copy and text pool bars | partial | no | no | "W24" is an internal index label (`src/_astro/src/components/game/contractor-desk.tsx:560-562`), not "Week 24"; values are in a table, not a labelled bar |
| 360 px and 44 px week buttons | no | no | no | The week table has no small-screen layout (`src/_astro/src/components/game/contractor-desk.tsx:512-608`); wizard week buttons are plain `<button>` (`:220-228`) |

## Gaps

- **[Critical] No cancellation dialog with the forfeit first.** The penalty exists only as a post-hoc field on a cancelled booking (`protocol.ts:1704`), and the desk says it is reported only after cancellation (`contractor-desk.tsx:648-652`). The prompt's core safety moment - seeing the exact forfeit before confirming - cannot happen.
- **[Critical] No bounded crew-day input.** `action-fields.ts` has no `crewDays` override, so the wizard's quantity field has no maximum tied to the remaining pool and no "(of 14 free)" line. A player can type an impossible number and learn only from a refusal.
- **[High] No enterprise picker.** Bookings are read from records by a regex (`contractor-desk.tsx:331`), not attributed to an active enterprise through a served picker. The prompt needs one pool shared by several enterprises, with each booking labelled by its owner.
- **[High] No in-dialog receipt.** The receipt stage is generic (`action-dialog.tsx:1043-1090`), so booked days, week, rate, total, pool after and the forfeit never persist on a receipt.
- **[High] Penalty consistency cannot be shown.** No surface prints the same rate on every booking row, and the standing delta is explicitly unpublished (`contractor-desk.tsx:651-652`), so the prompt's "same rate for everyone" is unverifiable to the player.
- **[Medium] Week identity is internal.** The table prints `W24` (`contractor-desk.tsx:560-562`) rather than "Week 24" with a date, and there is no interactive week strip that changes the form context.
- **[Medium] Quote age is unpublished.** The wizard states "Quote age: not published - the engine quotes per week and does not..." (`contractor-booking-wizard.tsx:128`), so a quote cannot look stale.
- **[Medium] No small-screen layout or 44 px targets.** The quote table has eight columns (`contractor-desk.tsx:518-544`), and week buttons have no explicit size class (`contractor-booking-wizard.tsx:220-228`).

## Proposed UX

- **Contractor card on the Farm board.** A week strip of buttons labelled "Week 24" with a per-service pool bar showing "14 free of 24 crew days" in text plus a pattern. The existing quote table (`contractor-desk.tsx:505-620`) provides the data; the card is a summary, not a new table.
- **Booking form with pickers and a bounded stepper.** Enterprise from active domains, service from quoted services, week from the served week list (current preselected), and a whole-number crew-day stepper: minimum 1, maximum remaining pool, default the job's quoted need, with "(of 14 free)" under the field and a "crew days" unit. Enterprise, service and week are pickers; no typed id.
- **Review step and in-dialog receipt.** Reuse ActionDialog's Review and Receipt stages (`action-dialog.tsx:474-506, 1043-1090`): review shows crew days, rate per day, total quote, pool before -> after and this booking's cancellation penalty; the receipt repeats them with "Book more" and "Done". A cancel opens a dialog that shows the forfeit first and keeps a "Keep booking" option.
- **Booking list with consistent penalty.** Extend the existing list (`contractor-desk.tsx:463-503`) with enterprise, week, crew days, rate and status, and print the same penalty rate on every row. A compare action shows two bookings' forfeits side by side.
- **Honest refusals.** When the pool cannot take a booking, the form keeps its values and says "Only 3 crew days remain this week. Nothing was booked. Week 25 has 22 free." with a one-tap jump (the `nextWeekWithCapacity` field already exists at `protocol.ts:1682-1683`).
- **Empty and disabled states.** "No contractor booked. The pool for this week is full and unused."; a fully booked week is disabled with "fully booked - next free: week 25" instead of an empty list.
- **Plain copy and accessibility.** "Week 24" with a date, "crew days are per week" in a tooltip, 44 px week/Cancel targets, week strip scrolling horizontally at 360 px without page overflow.

## Data and server needs

- Keep `ContractorDeskView` (`protocol.ts:1716-1735`) as the source. The card and form need no new pool computation.
- A booking preview needs `quotedRateCents`, `totalCents`, `poolBefore`, `poolAfter`, `cancellationPenaltyCents` and `penaltyRatePct` on `PreviewResult`; currently the booking view publishes the penalty only on a recorded booking (`protocol.ts:1704`).
- Enterprise attribution needs `enterpriseId` on `ContractorBookingView`; today it has field/service ids only (`protocol.ts:1689-1713`).
- A `quoteObservedAt` day/tick is needed to label stale quotes; the wizard says quote age is unpublished (`contractor-booking-wizard.tsx:128`).
- Pool size, weekly variation, neighbour demand and rate movement are engine-owned (`contractor-plan.ts`); the UI displays them and must not recompute the pool or the forfeit.
- Redaction: booking and service ids are internal; show "Week 24 · combining · 4 crew days" and a short copyable reference.

## Accessibility

- Pool bars carry numbers in text ("14 free of 24") and a pattern for booked vs free; today the values are table cells (`contractor-desk.tsx:587-602`).
- Weeks are written "Week 24" with a date alongside, not `W24` (`contractor-desk.tsx:560-562`).
- Money and crew days use units and `tabular-nums`; the quote table already uses tabular figures (`contractor-desk.tsx:513`).
- Keyboard: the week strip is a list of buttons and the remaining-pool line is announced before the submit button. Today the week buttons exist but the pool line is not announced (`contractor-booking-wizard.tsx:220-241`).
- Reduced motion: the bar snaps with no counting animation; decisions stay at level 1 (`src/_astro/src/game/juice.ts:6-16`).
- Plain copy: "oversubscribe" is replaced by "the crew is already fully booked that week".
- At 360 px the week strip scrolls as a row while the page never overflows; the form stacks to one column; week buttons and Cancel are 44 px targets. Axe cleanliness with the booking and cancel dialogs open is `unverified static` until run.
- Names match visible content: the pool bar's accessible name repeats "14 free of 24 crew days", and Cancel reads "Cancel combining booking for Livestock, week 24".

## Player mental model and learnability

- **Prerequisites:** the student knows contractor crews are hired help shared across jobs; the Pool/Left columns teach the shared idea (`contractor-desk.tsx:533-542`).
- **Likely misconception:** each enterprise has its own contractor. The single pool bar dropping on any booking is the correction; today the table shows one shared pool but no booking-triggered update story.
- **First success:** two enterprises booking in one week while the pool total stays under the limit.
- **Teaching order:** pool -> first booking -> second booking bounded -> cross-week -> cancellation cost.
- **Safe practice:** the session-start practice flag (`src/_astro/src/islands/PlayScreen.tsx:501-507`) can host a half-empty week; no such scenario exists.

## Usability risks

- **Oversubscription by repeated booking** - prevention: remaining-pool line and stepper maximum; recovery: refusal names remaining days and next week. Today the maximum is not published in the form.
- **A later week looks like it frees this week** - prevention: explicit per-week strip and a "crew days are per week" tooltip; recovery: one-tap jump to the next free week. The data is per week (`protocol.ts:1668-1677`) but no tooltip exists.
- **Penalty surprises on cancel** - prevention: cancel dialog shows the forfeit first; recovery: keep-booking option. Today the penalty appears only after cancellation (`contractor-desk.tsx:648-652`).
- **Penalty differs by enterprise without reason** - prevention: same rate printed on every row; recovery: a compare action. The rate is unpublished per booking (`contractor-desk.tsx:651-652`).
- **The max looks arbitrary** - prevention: "(of 14 free)" under the stepper; recovery: the refusal repeats the remaining days so the player can re-enter a legal value without leaving.
- **A fully booked week looks like a broken picker** - prevention: disabled with "fully booked - next free: week 25"; recovery: one-tap jump.

## Emotional experience and pacing

- **Before:** the pressure of a peak week; the pool table makes the constraint real.
- **During:** the pleasure of balancing enterprises against one honest pool; the review step stays at level 1 (`juice.ts:6-16`).
- **After:** relief the plan fit, or a clear-eyed accept of the cancellation cost.
- **Peak and ending:** the peak is a full week where every booked day is used and no enterprise was shorted; the ending is the season booking history with no unexplained penalty. Remove the suspicion of hidden overselling.
- **Today:** the desk's own "not published" notes create that suspicion in an operator, even though the data is honest.

## Juice and feedback moments

- **Booking committed** (level 2): the pool bar shortens and the enterprise badge lights with the crew-day count; reduced motion: instant change; sound: short stamp, opt-in.
- **Pool exhausted** (level 1): the bar reaches zero and the next-week button appears; reduced motion: static; sound: none.
- **Cancellation settled** (level 2): the penalty posts as a single line and the pool segment stays greyed for the week; reduced motion: static; sound: one low note, opt-in.

## Open questions

- Should the player see the neighbour-driven booked share, or only their own bookings plus the free remainder? The table currently shows a combined `bookedCrewDays` (`contractor-desk.tsx:587-592`).
- Is a 25% cancellation rate understandable without a worked example, and should the dialog show one? No rate is published per booking (`contractor-desk.tsx:651-652`).
- Should a full week's refusal offer an automatic "book next week instead" or require the player to choose (`protocol.ts:1682-1683`)?
- Does an enterprise picker built from active domains match how bookings are actually attributed in the engine (`contractor-desk.tsx:331`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Partial** - week labels are `W24` and bookings come from record regexes.
- [ ] Every expensive or irreversible action has a preview and confirmation. **Unmet** - no penalty preview before cancel.
- [ ] The result is visible in the journal/inbox and inspectable. **Partial** - bookings are listed in the desk (`contractor-desk.tsx:463-503`), no receipt.
- [ ] The sum of bookings across enterprises for a week never exceeds the pool. **Unmet on the surface** - pool is shown but not reconciled per booking.
- [ ] Each week's remaining pool is shown before and after a booking. **Partial** - before only (`contractor-desk.tsx:512-608`).
- [ ] Cancelling shows the penalty before confirm and applies the same rate to every enterprise. **Unmet** - penalty reported only after cancel (`contractor-desk.tsx:648-652`).
- [ ] A refused booking names remaining days and the next week. **Partial** - next-week line exists (`contractor-desk.tsx:610-617`), refusal copy does not.
- [ ] Crew-day input is bounded, unit-labelled, defaulted; week and enterprise are pickers. **Unmet** - no `crewDays` field override (`action-fields.ts`).
- [ ] Review shows rate, total, pool before -> after and this booking's penalty; receipt appears in-dialog. **Unmet** - generic dialog (`action-dialog.tsx:474-506, 1043-1090`).
- [ ] At 360 px the week strip scrolls without page overflow, targets are 44 px and axe is clean. **Unmet** - eight-column table (`contractor-desk.tsx:518-544`).
- [ ] No raw booking id or tool name on a player surface. **Unmet** - bookings are record ids (`contractor-desk.tsx:331`).
- [ ] A test would fail if two enterprises booking in one week exceeded the pool. **Unmet on the client** - no joined view to assert against.

## Core dependencies (out of scope)

- Pool size, weekly variation, neighbour demand and rate movement are engine-owned; the UI displays them (`contractor-plan.ts`).
- The booking acceptance rule and cancellation penalty are engine-owned; the UI mirrors the quote and receipt.
- Contractor work orders entering the scheduler are engine state; the UI only tags them as external.
- A penalty preview, enterprise attribution and quote timestamp must be published before the form can be honest (`protocol.ts:1689-1714`; `contractor-desk.tsx:648-652`).
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
