# Harvest-logistics farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/33-harvest-logistics-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — the booking side is real, the radio-operator side is not.** The current tree has a genuine contractor workflow: a guided three-step booking wizard with field/service/week selection and an estimate-only crew cost (`src/_astro/src/components/game/contractor-booking-wizard.tsx:30-90`; `src/_astro/src/game/contractor-plan.ts:17-49`), a contractor desk with quote table, capacity days, standing and an explicit overlap note (`src/_astro/src/components/game/contractor-desk.tsx:331-373`, `623-651`, `702-703`), and a work-orders desk with fairness/wait telemetry and paused orders (`src/_astro/src/components/game/work-orders-desk.tsx:248-268`). What is absent is the harvest *board* this fantasy lives on: no harvest strip of combines cutting/waiting, no grain-cart entity or cart assignment, no per-field straw-fate drawer, and no harvest ledger that reconciles crew, contractor, fuel and wear against bushels. The contractor is bookable; the combine is not visibly "kept fed."

## What the prompt asks for

- A Harvest desk on the farmstead map with a board of field cards (ready, cutting, waiting, cart assigned), a crew calendar and a straw-fate drawer.
- Always-visible harvest strip: day, weather window, combines cutting vs waiting, carts assigned, crew bookings this week, cash spent.
- Assign/move grain carts to a combine/field, naming the wait removed or an honest "no measured effect yet".
- Book a fixed-price custom crew and hire a regional contractor with quote, window, fields, expected acres/day and cash timing; refuse overlapping bookings with the conflict named.
- Cancel a booking showing the penalty; set straw fate (bale/chop/graze) with residue, nutrient and erosion consequences in numbers.
- Read contractor standing and how it affects terms; a harvest ledger reconciling crew, contractor, fuel, wear, repair and harvested value.
- Season recap comparing a coordinated harvest with a starved one; unlock the calendar after the first self-harvest.
- Pickers for cart, field, crew and contractor (never ids); bounded contractor-days, book-only toggle explained.
- In-dialog receipt for cart/booking/straw with "Do another"; deal visible before commitment; plain-language refusals kept in the journal.
- Keyboard board navigation, list view of the calendar, non-colour bottleneck states, tabular units, reduced motion, 360 px and axe-clean dialogs.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic form, a flat fact or a raw slice; **no** = nothing in the dashboard; **n/a** = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Harvest desk / board of field cards | no | partial | no | No harvest board component; field cards live in `field-desk.tsx`; passes in `src/_astro/src/components/game/field-pass-planner.tsx:203-267`. |
| Harvest strip (cutting/waiting/carts/week cash) | no | partial | no | No aggregate strip; capacity pips in `src/_astro/src/components/game/work-orders-desk.tsx:184-185`. |
| Grain-cart assignment / move | no | no | no | No cart entity or action in `src/_astro/src/game/action-catalog.ts`. |
| Starvation badge with reason | partial | partial | no | Dispatch fairness `starvationWaitTicks` `src/_astro/src/components/game/work-orders-desk.tsx:248-250`, `343`, `363`; not cart starvation. |
| Crew calendar / booking wizard | yes | yes | no | `contractor-booking-wizard.tsx:30-90`; `contractor-desk.tsx:331-373`, `402-421`. |
| Contractor quote, week rate, capacity | yes | yes | no | `contractorWeekChoices` `src/_astro/src/game/contractor-plan.ts:17-42`; quote table `src/_astro/src/components/game/contractor-desk.tsx:354-356`. |
| Overlap refused with conflict named | partial | partial | no | "Booked days overlap an active booking" `src/_astro/src/components/game/contractor-desk.tsx:702-703`; wizard selects one open week `contractor-booking-wizard.tsx:56-57`. |
| Booking cost is estimate-only | yes | yes | no | `contractorBookingEstimate` groups acres, week, rate/acre, capacity, crew cost `src/_astro/src/game/contractor-plan.ts:43-65`; wizard states engine settles `contractor-booking-wizard.tsx:118`. |
| Cancellation penalty | partial | partial | no | Forfeited penalty/standing noted in `contractor-desk.tsx:647-651`; no cancel-with-preview flow. |
| Contractor standing / reputation | yes | yes | no | Band and score with a "not published" delta note `src/_astro/src/components/game/contractor-desk.tsx:623-651`. |
| Straw fate per field (bale/chop/graze) | no | partial | no | `bale-forage` action `src/_astro/src/game/action-catalog.ts:306-314`; no per-field straw drawer or residue math. |
| Harvest ledger reconciliation | partial | partial | no | Settlement receipts `src/_astro/src/components/game/settlement-desk.tsx:412-413`; no crew/fuel/wear-to-bushels ledger. |
| Haul / delivery slots | partial | partial | no | `deliveryStage`, `haulEstimate`, `destinationBoard` `src/_astro/src/game/haul-plan.ts:10`, `37`, `154`; `haul-settle-wizard.tsx:34-40`. |
| In-dialog receipt with "Do another" | partial | partial | no | `SettlementTicket` in the booking wizard `contractor-booking-wizard.tsx:4`; shared `Do another` `action-dialog.tsx:1129`; no cart/straw receipt. |
| AI harvest view (calls, deltas, codes) | no | no | partial | Decision trace `src/_astro/src/components/game/decision-trace-panel.tsx:122-160`. |
| Keyboard / list view / non-colour / 360 px | partial | partial | n/a | Native controls and tabular figures throughout; board/calendar list view absent. |

## Gaps

- **No harvest board.** There is no component that shows, per field, readiness, cutting state and a cart link; the fantasy's central "one machine you keep fed" has no surface (`field-pass-planner.tsx:203-267` covers stone/weed/cover, not harvest logistics).
- **Carts do not exist as entities.** No cart picker, assignment or move action in `src/_astro/src/game/action-catalog.ts`, so the first success ("assign a cart to a waiting combine") is impossible.
- **Starvation is the wrong kind.** `work-orders-desk.tsx:248-250` measures dispatch fairness wait ticks, not combine starvation; the UI even admits the threshold may be "the published threshold" (`work-orders-desk.tsx:363`). Presenting it as a harvest loss would be dishonest.
- **Straw fate is missing.** Only `bale-forage` exists (`action-catalog.ts:306-314`); there is no bale/chop/graze drawer with residue, nutrient or erosion consequences, and `field-ops-plan.ts:5-218` covers stone/weed/cover only.
- **No harvest ledger.** Crew cost, contractor expense, fuel, wear and harvested value are not reconciled in one view; the settlement desk is ticket-centric (`settlement-desk.tsx:195-223`).
- **Booking overlap is descriptive, not blocking.** The desk explains overlap (`contractor-desk.tsx:702-703`) but the wizard simply defaults to a week (`contractor-booking-wizard.tsx:56-57`); there is no conflict dialog with the named conflicting booking and penalty preview.
- **IDs in UI.** Booking and field ids are rendered in `font-mono` in the contractor surfaces.

## Proposed UX

Reuse the contractor desk, work-orders desk, field cards, plan tray and settlement desk; add a **Harvest board** as a view inside the existing Farm Office shell, not a new desk.

- **Harvest strip** above the board: day, weather window, combines cutting/waiting, carts assigned, crew bookings this week, cash spent this harvest — each a worded chip with a number, never colour alone.
- **Field card** on the board: crop/readiness, moisture, acres, machine and cart chips, a starvation badge that says "alert only — lost bushels are not measured yet" when the engine publishes no throughput effect, a straw-fate chip and one enabling verb. Sorting by bottleneck with a "waiting" filter; no more than three bottlenecks visible at once.
- **Cart actions:** assign/move from an entity picker showing each cart's current field; the receipt names the combine wait removed, or honestly says "no measured effect yet". Keep the refusal on the card ("already assigned to another combine — Move here").
- **Crew calendar:** keep the existing `contractorWeekChoices`/booking wizard; add a two-week grid plus an equivalent list view. A conflicting week stays in the picker, struck through with "booked Sep 14–16 — Northside Crew" under it; confirm opens a conflict dialog naming the booking and the cancellation penalty before it can be confirmed.
- **Straw drawer:** three choices (bale/chop/graze) each with one-line residue consequence; show "nutrient/erosion accounting not published" where the engine does not publish it, never a guessed number. Reuse `field-ops-plan.ts`/`field-desk.tsx` context.
- **Harvest ledger:** a single table of crew, contractor, fuel, wear, repair, bushels and value, each line with a source and a link to its journal entry — reusing the settlement receipt board (`settlement-desk.tsx:412-413`).
- **Season recap:** "coordinated vs starved" side-by-side using only *measured* differences; if the engine has no throughput delta, the card says so.
- **Mode fit:** Guided Farm gets board + receipts at juice 2 (harvest complete at 3); Manual gets booking/assignment at level 1; AI cockpit stays 0–1 with a trace row of call, field, state delta and rejection code.

## Data and server needs

- Publish cart entities, assignments and any measured arrival/wait effect; where none exists, send an explicit "alert only" marker the UI can show instead of inventing a percentage.
- Publish per-field straw-fate consequences (residue, nutrient, erosion) or an unavailable state.
- Publish booking penalty and conflict identity before confirm; carry standing effects into the ledger.
- Project harvest ledger lines (crew, contractor, fuel, wear, bushels, value) from settlement records so the UI can reconcile without recomputing.
- `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:269`) keeps seeds private; crew names, bookings and costs are not sensitive and survive redaction.

## Accessibility

Keyboard path: map → Harvest desk → board row → dialog → confirm, focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:166`). Waiting/ready/booked each carry an icon and a word; the calendar has a list view with the same booking data for screen readers. Units with tabular figures: acres, bushels, $/acre, crew-days. Reduced motion stops board reordering; the new order appears instantly (`src/_astro/src/styles/global.css:216`). At 360 px the calendar falls back to its list view, field cards stack in one column, no horizontal overflow, and blocks/row verbs are 44 px targets. Axe-clean on the board and booking dialog; each booking row's accessible name matches its visible text ("Northside Crew, Sep 14–16, $2,400").

## Player mental model and learnability

- **Prerequisites:** a combine cuts only while moving; a cart carries grain away; a crew is people and machines you pay; straw is what remains after grain.
- **Likely misconception:** assigning a cart is enough. The board must show that the cart must be there before the combine fills, and that a booked crew is not a harvested acre until the window is worked.
- **First success:** assigning a cart to a waiting combine and watching the wait badge clear (or an honest "no measured effect yet").
- **Teaching order:** readiness → cart assignment → crew booking → straw fate → ledger.
- **Safe practice:** practice mode with a two-field harvest; a booking can be cancelled before its window with the penalty shown; straw fate can be rehearsed before it posts.

## Usability risks

- **A cart is assigned but never arrives** - prevention: show the link and any published arrival estimate, or "arrival time unavailable"; recovery: reassign with the reason kept.
- **Two crews booked into one window** - prevention: calendar refuses overlap and highlights the conflict before confirm; recovery: cancel one with its penalty shown.
- **Fixed crew price read as the whole cost** - prevention: dialog separates crew price, fuel and wear and labels exclusions; recovery: ledger reconciles every line.
- **Starvation alert trusted as measured loss** - prevention: "alert only" badge; recovery: season recap reports only measured differences.
- **Disabled booking option with no reason** - prevention: keep it in the picker with "booked Sep 14–16"; recovery: calendar opens at the next open window.
- **Cart-wait estimate dressed as settled** - prevention: "(estimate)" label and "no measured effect yet" badge; recovery: post-harvest board shows what happened.

## Emotional experience and pacing

- **Before:** pressure of a ripe field and a short window.
- **During:** radio-operator calm — one bottleneck at a time, each choice visibly removing a wait.
- **After:** satisfaction when the last field is in and the ledger balances; a sober note when a penalty posts.
- **Peak and ending:** the peak is a combine that never stopped because you kept it fed; the ending is the ledger and straw map. Remove spinning-plates anxiety: never more than three bottlenecks on the board.

## Juice and feedback moments

- **Cart connects** (level 2): wait badge drains, cart chip locks to combine; reduced motion: 150 ms highlight flip; sound: short radio click, opt-in.
- **Crew booked** (level 2): calendar block fills, cost line settles; reduced motion: static block; sound: one confirm tone, opt-in.
- **Harvest complete** (level 3): last field turns to stubble, ledger totals count to settled values; reduced motion: final totals; sound: combine winding down, opt-in.

## Open questions

- Does a starvation minute need a visible cost, or is an "alert only" badge enough for a first harvest when the engine publishes no throughput effect?
- Should crew bookings be days or half-days — does the existing week-based calendar need shifts?
- Is straw fate best taught on the field drawer or in a single after-harvest review screen?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Expensive actions have preview and confirmation; result in journal/inbox.
- [ ] The board names each bottleneck and offers the enabling action.
- [ ] A cart assignment shows the wait removed or an honest "no measured effect yet".
- [ ] Crew bookings cannot overlap without a conflict warning and penalty preview naming the booking.
- [ ] Straw fate shows its residue consequence and says when nutrient/erosion accounting is unavailable.
- [ ] The harvest ledger reconciles crew, contractor, fuel and wear against the journal.
- [ ] No raw tool name, engine id or JSON on board/calendar/dialog; entities are named.
- [ ] Booking numbers are bounded and unit-labelled; fixed price separated from fuel/wear.
- [ ] "Alert only" is never rendered as a measured percentage; current cart/crew state sits next to the choice.
- [ ] A booking ends in an in-dialog receipt; a test names it: an overlapping window is refused with the conflicting booking named.
- [ ] The board and dialog are axe-clean with no 360 px overflow.

## Core dependencies (out of scope)

- Scheduler capacity and work-order execution are engine authority; the UI reads their state.
- Cart starvation effects on throughput, straw residue and nutrient return are engine models; the UI must not compute them.
- Contractor capacity, reputation pricing and Night settlement of bookings are engine rules.
- Harvest yield, machine wear and fuel settlement are engine truth.
