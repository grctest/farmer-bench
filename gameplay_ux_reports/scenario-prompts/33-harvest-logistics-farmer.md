# Harvest logistics - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/33-harvest-logistics-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Contractor booking, work-order queues and hauling already have real screens, but the harvest board, grain-cart assignment, straw fate and the harvest ledger the prompt centers on have no Guided Farm surface at all, even though the engine ships a `manage_harvest` tool for them.

## What the prompt asks for

- **Keep the combine cutting:** assign grain carts to the right combine and show starvation risk before it costs a pass.
- **Book crews honestly:** compare a fixed-price custom crew with a regional contractor, on non-overlapping dates, with the cash impact shown.
- **Decide straw fate per field:** bale, chop or graze with the residue consequence in plain numbers.
- **Reconcile the harvest:** one ledger of crew cost, contractor expense, fuel, wear and harvested value.
- **Learn the trade-off:** a season recap comparing a coordinated harvest with a starved one.
- A harvest strip, field cards with bottleneck badges, a crew calendar with a list view, a straw drawer, in-dialog receipts and an honest "alert only" state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Harvest board / bottleneck per field | no | no | no | No harvest desk; orders are grouped by status at `work-orders-desk.tsx:60` |
| Assign / move a grain cart | no | partial | no | `manage_harvest` supports `cart` at `harvest-logistics.ts:36`; no catalog entry in `action-catalog.ts` |
| Book custom crew | partial | partial | no | Contractor wizard at `contractor-booking-wizard.tsx:99`; custom-hire board at `market-depth.tsx:620` and `people-desk.tsx:806` |
| Book regional contractor | yes | yes | no | `contractor-desk.tsx:285` wizard; `:397` quote comparison; `:555` capacity calendar |
| Non-overlap and conflict state | partial | partial | no | Capacity shown per week at `contractor-plan.ts:16`; no conflict row naming the other booking |
| Cancel with penalty preview | no | partial | no | Only a standing note at `contractor-desk.tsx:543`; the engine settles the penalty |
| Straw fate per field | no | partial | no | `manage_harvest` supports `straw` at `harvest-logistics.ts:92`; no UI mentions straw fate |
| Harvest strip (day, window, cutting, waiting, carts, crew, cash) | no | no | no | Fuel and capacity live in separate cards (`equipment-desk.tsx:814`, `work-orders-desk.tsx:180`) |
| Harvest ledger | no | no | no | No combined crew/contractor/fuel/wear/bushels view |
| Season harvest recap | no | no | no | `harvestSummaries` is only in the tool status (`harvest-logistics.ts:118`); `season-recap.tsx` has no harvest section |
| In-dialog receipt | partial | partial | partial | Generic receipt at `action-dialog.tsx:883`; money lines only, no wait removed |
| Empty state | no | no | no | No harvest-specific empty state |

Legend: **Guided Farm** = the `/game` Office desks and action dialogs; **Manual** = the `/play` tool browser; **AI cockpit** = the `/ai` run view and its linked transcripts. yes = present and specific; partial = a related surface exists but a prompt requirement is missing; no = absent in the current source.

## Gaps

- **The engine tool is unreachable from the game.** `manage_harvest` (`harvest-logistics.ts:31`) handles cart, crew, straw and status, but `action-catalog.ts` never lists it, so Guided Farm cannot assign a cart or set straw fate, and Manual only reaches it as a raw schema form.
- **No harvest board.** `work-orders-desk.tsx:60` groups orders by engine status word; there is no one-row-per-field board sorted by bottleneck with a waiting filter and an enabling action.
- **No cart link or starvation badge.** The harvest suggestion (`suggestions.ts:120`) fires on a mature field but says nothing about a combine waiting for a cart.
- **No straw drawer.** Nothing in `src/_astro/src` mentions straw fate; the three-way bale/chop/graze choice and its residue meter do not exist.
- **The crew calendar is a strip.** `contractor-desk.tsx:582` renders `CalendarStrip`, not a two-week grid of solid booked and outlined open blocks with a conflict state and a list toggle.
- **Two crew surfaces are disconnected.** Regional contractors live in the Contractors desk (`contractor-desk.tsx:285`) while custom-hire offers sit in Market/People (`market-depth.tsx:620`, `people-desk.tsx:806`); neither is tied to a field window in one comparison.
- **The booking preview omits scope.** `contractor-plan.ts:48` estimates acres × quoted rate and capacity; there is no "what this does not include" line (fuel, wear, trucking) and the dialog says only "estimate only" (`contractor-booking-wizard.tsx:123`).
- **No harvest ledger reconciliation.** Crew, contractor, fuel, wear, repair and harvested bushels are never shown against the journal in one view.
- **No harvest year recap.** The engine retains per-field/crop-year summaries (`harvest-logistics.ts:118`) but the frontend never reads them.

## Proposed UX

One `Harvest` desk in the Office, opened from the map during the season, plus a single harvest dialog that stages every verb:

1. **Harvest strip (always visible):** day, window chip, combines cutting, combines waiting, carts assigned, crew bookings this week, cash spent this harvest. Never more than three bottleneck badges at once.
2. **Field rows:** crop and readiness, moisture, acres, machine, cart chip, starvation badge with a reason and the next enabling action; sorted by bottleneck with a `Waiting` filter.
3. **Cart assignment dialog:** cart picker (each cart shows its current field), target combine/field, and a line naming the wait it should remove - or `no measured effect yet` when the engine publishes none - then a receipt with the wait removed or the honest note.
4. **Crew calendar:** two-week grid, booked windows solid, open windows outlined, a conflict state that names the other booking, and a list toggle carrying the same data. `Book` opens the existing field/service/week wizard (`contractor-booking-wizard.tsx:99`) with the fixed cost, window, fields, expected acres per day and the not-included note.
5. **Straw drawer:** bale / chop / graze with one-line consequences, a residue meter, and `not yet available` where nutrient or erosion accounting is unpublished.
6. **Harvest ledger:** crew, contractor, fuel, wear, repair, bushels and value, each with its source record.
7. **Year recap:** the retained summaries as one small table, one layer down.

## Data and server needs

- Add `manage_harvest` to `action-catalog.ts` with extra fields from its schema: `action`, `orderId`, `cartId`, `cartCapacityBu`, `crewId`, `startDay`, `days`, `cropId`, `acres`, `fieldId`, `fate` (`harvest-logistics.ts:36`-`:125`).
- Project a `desks.harvest` view from `logisticsFor(state)` - carts, crews, straw fates, alerts and `harvestSummaries` - in `observation.ts`, mirroring the sprayer-hygiene slice (`protocol.ts:3985`).
- Contractor quote weeks already exist (`observation.ts:1361`); add the booking rows and their overlap identity so the calendar can name a conflict.
- Publish cart arrival or wait estimates if the engine has them; otherwise keep the badge as an alert-only string.
- Post crew cost, contractor expense and the cart/wait result on the receipt details so the dialog can repeat them.
- A season comparison of coordinated vs starved harvests needs measured throughput, which the engine may not publish; keep it unavailable rather than invented.

## Accessibility

- Keyboard path: map → Harvest desk → field row → action → dialog → confirm, with focus trapped in dialogs and restored on close.
- No colour-only bottleneck: waiting, ready and booked each carry an icon and a word; the starvation badge is never a bare percentage.
- Units on every number with tabular figures: acres, bushels, $/acre, crew-days; the calendar has a list view for screen readers.
- Reduced motion stops the board reordering animation; the new order appears instantly.
- At 360 px the calendar falls back to its list view, field cards stack in one column, blocks and row verbs are 44 px targets, and axe is clean on the board and the booking dialog.

## Player mental model and learnability

- **Prerequisites:** a combine cuts only while moving; a cart carries grain away; a crew is people and machines you pay; straw is what remains after grain.
- **Likely misconception:** assigning a cart is enough. The board must show the cart has to arrive before the combine fills, and that a booked crew is not a harvested acre until the window is worked.
- **First success:** assigning a cart to a waiting combine and watching the wait badge clear.
- **Teaching order:** readiness, cart assignment, crew booking, straw fate, then the ledger.
- **Safe practice:** practice mode with a two-field harvest; a booking can be cancelled before its window with the penalty shown; straw fate can be rehearsed before it posts.

## Usability risks

- **A cart is assigned but never arrives** - prevention: the field card shows the cart link and any arrival estimate, or says `arrival time unavailable`; recovery: reassign or add a second cart, with the reason kept on the card.
- **Two crews are booked into one window** - prevention: the calendar refuses overlap and highlights the conflict before confirm; recovery: cancel one with its penalty shown.
- **A fixed crew price is read as the whole cost** - prevention: the dialog separates crew price, fuel and wear and labels what is not included; recovery: the harvest ledger reconciles every line.
- **A starvation alert is trusted as a measured loss** - prevention: the badge says `alert only` when the engine has no throughput effect; recovery: the year recap reports only measured differences.
- **A booking option is disabled with no visible reason** - prevention: it stays in the picker with the conflict written under it; recovery: the calendar opens at the next open window.
- **A cart wait estimate is dressed as settled** - prevention: any arrival or wait figure is `(estimate)` and the badge says `no measured effect yet` when none is published; recovery: the post-harvest board shows what actually happened.

## Emotional experience and pacing

- **Before:** the pressure of a ripe field and a short window.
- **During:** focused radio-operator calm - one bottleneck at a time, each choice visibly removing a wait.
- **After:** satisfaction when the last field is in and the ledger balances; a sober note when a penalty posts.
- **Peak and ending:** the peak is the first combine that never stopped because you kept it fed; the ending is the harvest ledger and straw map. Remove the feeling of spinning plates.

## Juice and feedback moments

- **Cart connects** (level 2): the wait badge drains and the cart chip locks to the combine; reduced motion: the badge flips with a short highlight; sound: a short radio click, opt-in.
- **Crew booked** (level 2): the calendar block fills and the cost line settles; reduced motion: static block and final cost; sound: one confirm tone, opt-in.
- **Harvest complete** (level 3): the last field turns to stubble and the ledger totals count to their settled values; reduced motion: final totals; sound: a combine winding down, opt-in.

## Open questions

- Does a starvation minute need a visible cost, or is the alert enough for a first harvest?
- Should crew bookings be days or half-days - does the calendar need shifts?
- Is straw fate best taught on the field drawer or in a single after-harvest review screen?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The harvest board names the bottleneck on each field and offers the enabling action.
- [ ] A cart assignment shows the wait it removes, or an honest `no measured effect yet` state.
- [ ] Crew bookings cannot overlap without an explicit conflict warning and a penalty preview.
- [ ] Straw fate shows its residue consequence before commit, and says when nutrient or erosion accounting is unavailable.
- [ ] The harvest ledger reconciles crew, contractor, fuel and wear against the journal.
- [ ] No raw tool name, engine id or JSON appears on the board, calendar or dialog; fields, carts and crews are shown by name.
- [ ] Every number in a booking dialog is bounded and unit-labelled (days, acres, $), and the fixed crew price is visually separated from fuel and wear.
- [ ] The current cart and crew state sits next to the choice, and an `alert only` badge is never rendered as a measured percentage.
- [ ] A booking ends in an in-dialog receipt, and a test names it: booking an overlapping window is refused with the conflicting booking named.

## Core dependencies (out of scope)

- Scheduler capacity and work-order execution are engine authority; the UI reads their state.
- Cart starvation effects on throughput, straw residue and nutrient return are engine models; the UI must not compute them.
- Contractor capacity, reputation pricing and Night settlement of bookings are engine rules.
- Harvest yield, machine wear and fuel settlement are engine truth.
