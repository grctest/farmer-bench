# Harvest logistics - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/33-harvest-logistics-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - contractor booking is a real guided wizard with week rates, capacity, a cancellation-penalty note and a capacity calendar, and the delivery/haul flow is guided; but grain-cart assignment, straw fate and the per-field harvest board exist only as one generic `manage_harvest` specialist form, and no screen reconciles the harvest ledger or compares a coordinated harvest with a starved one.

## What the prompt asks for

- Keep the combine cutting: assign and move grain carts to the right combine, with starvation risk visible before it costs a pass.
- Book crews honestly: compare a fixed-price custom crew with a regional contractor booking on non-overlapping dates, with the cash impact shown.
- Decide straw fate per field: bale, chop or graze, with residue, nutrient and erosion consequences in plain numbers before commit.
- Reconcile the harvest: one ledger view of crew cost, contractor expense, fuel, wear and harvested value.
- Learn the trade-off: a season recap that compares a coordinated harvest with a starved one.
- Screens: a Harvest desk, a field-card harvest board (ready, cutting, waiting, cart assigned), a crew calendar, a straw-fate drawer, suggestion cards, journal and inbox lines.
- Feed-back: the wait a cart assignment removes, a crew price with what is not included, an honest "alert only" note when starvation has no measured throughput effect.
- Failure states: cart already assigned, crew window taken, field not ready, booking cancelled with penalty - each with preserved inputs and a next valid action.
- Accessibility: full keyboard path, no colour-only bottleneck, units with tabular figures, calendar list view, reduced motion, explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Harvest desk and per-field harvest board | no | no | partial | No harvest desk; `office-dialog.tsx:191-221` maps desks without one; the AI cockpit only streams calls (`AIScreen.tsx:774-857`) |
| Assign or move a grain cart with starvation risk | partial | partial | partial | `manage_harvest` action `cart` (`tools/registry/harvest-logistics.ts:36-59`), `assignGrainCart` (`harvest-logistics.ts:80-115`); the only UI is the generic specialist form (`action-catalog.ts:1250-1264`) |
| Crew calendar with booked windows, open windows and conflicts | yes | partial | partial | `contractor-desk.tsx:430-518` capacity calendar and booking spans; `contractor-plan.ts:16-40` week choices; overlap is refused by the engine (`hire-contractor.ts:430-460`) |
| Crew booking dialog: price, window, fields, acres/day, exclusions, cash | partial | partial | partial | `contractor-booking-wizard.tsx:16-21` services, `:34-65` field/service/week steps, `:106-134` estimate, penalty note and standing; no acres/day or "not included" line |
| Hire regional contractor with quote and cash timing | partial | yes | partial | `hire-contractor` guided action (`action-catalog.ts:510-518`); quotes from `ContractorDeskView` (`protocol.ts:912-925`); no dedicated market board |
| Cancel a booking with the penalty shown first | partial | yes | partial | `cancel_contractor_booking` (`registry/machinery.ts:1994`), 25% term (`hire-contractor.ts:462-473`); mentioned in the wizard but not a guided verb |
| Straw fate per field with residue consequence | no | partial | partial | `setStrawFate` (`harvest-logistics.ts:207-225`); no UI; baled forage appears in `equipment-desk.tsx:1493` |
| Harvest ledger reconciling crew, contractor, fuel, wear and value | partial | partial | partial | `finance-desk.tsx:1089-1171` loans and `settlement-desk.tsx:674-700` recap are general; no harvest line grouping |
| Honest "alert only" when starvation is not a measured loss | no | no | partial | `harvestLogisticsAlerts` (`harvest-logistics.ts:227-250`) feeds alerts (`observe-views.ts:4421`); the estimate basis is never explained in the UI |
| Season recap comparing a coordinated and a starved harvest | no | no | no | `season-recap.ts:139-163` is generic money plus score |

Legend: yes = directly supported by a player-facing surface; partial = the data or a fragment exists but the surface is incomplete; no = absent.

## Gaps

- `manage_harvest` is one generic specialist tool whose `action` is a free-text enum (`tools/registry/harvest-logistics.ts:31-36`); nothing groups cart, crew and straw into a board, and the Guided Farm renders it as an unlabeled form, not a harvest desk.
- No field card shows readiness, machine, cart, starvation badge, straw chip or the next enabling action; the contractor desk lists bookings, not fields.
- No cart chip or move-cart control. `assignGrainCart` stores one record per assignment (`harvest-logistics.ts:80-115`) but nothing reads it back into a surface.
- Starvation risk is a derived estimate (`harvest-logistics.ts:96-99`); the UI neither shows it nor distinguishes an alert from a measured throughput loss.
- Straw fate has no drawer, residue meter or honest unavailable state; `setStrawFate` (`harvest-logistics.ts:207`) is reachable only inside the generic form.
- The crew calendar is a 14-day strip of booking spans (`contractor-desk.tsx:430-518`), not a two-week grid with open windows and a conflict state; `WINDOW_OVERLAP` is explained only after refusal.
- The booking wizard's estimate is crew cost only (`contractor-plan.ts:48-70`); it does not separate fuel and wear or say what the crew price excludes.
- No harvest ledger groups the lines by source; no season view compares a coordinated and a starved harvest.
- The per-field/crop-year harvest summaries returned by `manage_harvest status` (`harvest-summary.ts:95-160`) are not projected anywhere in the dashboard.

## Proposed UX

- **Harvest desk (Office -> Contractor desk tab or its own entry):** a harvest strip of day, weather window, combines cutting, combines waiting, carts assigned, crew bookings this week and cash spent this harvest.
- **Harvest board:** one row per field sorted by bottleneck, with a readiness chip, machine, cart chip, crew chip, straw chip and a starvation badge. The badge carries its basis - "measured" or "alert only - lost bushels are not measured yet" - never an invented percentage.
- **Field card:** crop and readiness, moisture, acres, machine assigned, cart assigned, starvation reason, straw-fate chip and the next enabling action as a button.
- **Cart dialog:** pick a cart by capacity, show the combine wait it should remove, and state plainly when the engine only raises an alert.
- **Crew calendar:** a two-week grid with booked windows as solid blocks, open windows as outlines and a conflict state before confirm; a list toggle carries the same data for screen readers.
- **Crew booking dialog:** crew, fixed price, window, fields, expected acres per day, a "what this does not include" note (fuel, wear, weather idle), the cash line and the 25% cancellation term.
- **Straw drawer:** three choices with one-line consequences, a residue meter, and a note when nutrient or erosion accounting is unavailable.
- **Harvest ledger tab:** crew, contractor, fuel, wear, repair, harvested bushels and value, each line linking to its journal or ticket source.
- **Season card:** coordinated versus starved windows, reporting only measured differences.
- **Primary flow:** Harvest desk -> board -> waiting field -> assign cart -> book crew -> set straw -> ledger -> season card.

## Data and server needs

- Add a typed `HarvestDeskView` under `DeskViews` (`protocol.ts:931-962`) with carts, crews, straw fates, per-field readiness and the starvation basis (`measured` or `alert-only`).
- Project `HarvestLogisticsState` (`harvest-logistics.ts:52-64`) and the bounded harvest summaries (`harvest-summary.ts:95-160`) instead of leaving them inside a tool response.
- Expose `manage_harvest` operations as guided verbs in `action-catalog.ts` (cart, crew, straw, status), and `cancel_contractor_booking`, rather than one free-text `action` field.
- Carry `WINDOW_OVERLAP` details (conflicting booking id, next open window) on the refusal so the calendar can jump to it.
- Group ledger lines by harvest source in the finance projection so the harvest ledger reconciles against journal entries.
- Keep `redactSeeds`; field, machine, cart and booking ids must survive redaction.

## Accessibility

- Keyboard path: farm map -> Harvest desk -> board row -> action -> dialog -> confirm; `useFocusTrap` covers the action dialog (`action-dialog.tsx:64`).
- No colour-only bottleneck: waiting, ready, cutting and booked each carry an icon and a word.
- Units everywhere with tabular figures: acres, bushels, $/acre, crew-days, days.
- The crew calendar has a list view with the same booking data; the harvest board is a table with headers when read by a screen reader.
- Reduced motion stops the board reorder and badge drain; the new order and final badge appear instantly.
- Explain "starvation", "custom crew" and "straw fate" on first use; only "Crew day" exists in `glossary.ts:381-386`, so the rest need entries.

## Player mental model and learnability

- **Prerequisites:** a combine cuts only while moving, a cart carries grain away, a crew is people and machines you pay, and straw is what remains after grain.
- **Likely misconception:** "Assigning a cart is enough." The board must show that the cart has to arrive before the combine fills, and that a booked crew is not a harvested acre until the window is worked.
- **First success:** assigning a cart to a waiting combine and watching the wait badge clear.
- **Teaching order:** readiness -> cart assignment -> crew booking -> straw fate -> ledger -> season comparison.
- **Safe practice:** practice mode with a two-field harvest; a crew booking can be cancelled before its window with the penalty shown, and straw fate can be rehearsed before it posts.

## Usability risks

- **A cart is assigned but never arrives** - prevention: the field card shows the cart link and any arrival estimate the engine publishes, or says "arrival time unavailable"; recovery: reassign or add a second cart with the reason kept on the card.
- **Two crews are booked into one window** - prevention: the calendar refuses overlap and highlights the conflict before confirm; recovery: cancel one with its penalty shown.
- **A fixed crew price is read as the whole cost** - prevention: the dialog separates crew price from fuel and wear and labels what is not included; recovery: the harvest ledger reconciles every line.
- **Trust risk: a starvation alert is trusted as a measured loss** - prevention: the badge says "alert only" when the engine has no throughput effect; recovery: the season card reports only measured differences.

## Emotional experience and pacing

- **Before:** the pressure of a ripe field and a short window.
- **During:** focused radio-operator calm - one bottleneck at a time, each choice visibly removing a wait.
- **After:** satisfaction when the last field is in and the ledger balances; a sober note when a booking penalty posts.
- **Peak and ending:** the first combine that never stopped because you kept it fed is the peak; the harvest ledger and straw map are the ending. Remove the feeling of spinning plates - never more than three bottlenecks on the board at once.

## Juice and feedback moments

- **Cart connects** (level 2): the wait badge drains and the cart chip locks to the combine; reduced motion: the badge flips with a short highlight; sound: a short radio click, opt-in.
- **Crew booked** (level 2): the calendar block fills and the cost line settles to its exact value; reduced motion: static block and final cost; sound: one confirm tone, opt-in.
- **Harvest complete** (level 3): the last field turns to stubble and the ledger totals count to their settled values, skippable; reduced motion: final totals; sound: a combine winding down, opt-in.

## Open questions

- Does a starvation minute need a visible cost, or is the alert enough for a first harvest?
- Should crew bookings be days or half-days - does the calendar need shifts?
- Is straw fate best taught on the field drawer or in a single after-harvest review screen?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The harvest board names the bottleneck on each field and offers the enabling action.
- [ ] A cart assignment shows the wait it removes, or an honest "no measured effect yet" state.
- [ ] Crew bookings cannot overlap without an explicit conflict warning and a penalty preview.
- [ ] Straw fate shows its residue consequence before commit, and says when nutrient or erosion accounting is unavailable.
- [ ] The harvest ledger reconciles crew, contractor, fuel and wear against the journal.

## Core dependencies (out of scope)

- Scheduler capacity and work-order execution are engine authority; the UI reads their state.
- Cart starvation effects on throughput, straw residue and nutrient return are engine models; the UI must not compute them.
- Contractor capacity, reputation pricing and Night settlement of bookings are engine rules.
- Harvest yield, machine wear and fuel settlement are engine truth.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; field-card primitive; workspace tabs.
- **Still open:**
  - `manage_harvest` is one generic specialist tool whose `action` is a free-text enum (`tools/registry/harvest-logistics.ts:31-36`); nothing groups cart, crew and straw into a board, and the Guided Farm renders it as an unlabeled form, not a harvest desk.
  - No field card shows readiness, machine, cart, starvation badge, straw chip or the next enabling action; the contractor desk lists bookings, not fields. - likely addressed - verify
  - No cart chip or move-cart control. `assignGrainCart` stores one record per assignment (`harvest-logistics.ts:80-115`) but nothing reads it back into a surface.
  - Starvation risk is a derived estimate (`harvest-logistics.ts:96-99`); the UI neither shows it nor distinguishes an alert from a measured throughput loss.
  - Straw fate has no drawer, residue meter or honest unavailable state; `setStrawFate` (`harvest-logistics.ts:207`) is reachable only inside the generic form.
  - The crew calendar is a 14-day strip of booking spans (`contractor-desk.tsx:430-518`), not a two-week grid with open windows and a conflict state; `WINDOW_OVERLAP` is explained only after refusal.
  - The booking wizard's estimate is crew cost only (`contractor-plan.ts:48-70`); it does not separate fuel and wear or say what the crew price excludes.
  - No harvest ledger groups the lines by source; no season view compares a coordinated and a starved harvest.
  - The per-field/crop-year harvest summaries returned by `manage_harvest status` (`harvest-summary.ts:95-160`) are not projected anywhere in the dashboard.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
