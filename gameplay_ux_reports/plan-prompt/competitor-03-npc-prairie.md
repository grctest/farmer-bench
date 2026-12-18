# Neighbour Prairie (NPC competitor) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/competitor-03-npc-prairie.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the Contractor desk still publishes an eight-week quote table with the cheapest and peak weeks marked, crew-day pools, remaining capacity, the next week with capacity, a capacity calendar, a guided three-step booking wizard with a crew-cost estimate and the 25% cancellation note, and a standing panel that explains the multiplier never adds crew-days; no gap from the previous report is fully retired. Prairie's projected contractor demand is still never drawn even though `npcContractorCapacityPct` travels through both `ContractorDeskView` and the published `desks.competitors` summary (`observe-views.ts:5818-5819`, `observation.ts:3747-3751`), owner attribution is still a declared percentage rather than booked units (`competitor-arena.ts:219-235`), there is still no capacity heatmap or named refusal panel with alternatives, and the booking wizard still lets a fully booked week be selected without explanation (`contractor-plan.ts:17-41`, `contractor-booking-wizard.tsx:219-246`). Newly identified this audit: the quote table's booked share and base rate are still unit- and owner-less; the wizard week step drops the peak/cheapest context the table has; and the desk's standing panel now admits the per-booking standing delta is unpublished.

## What the prompt asks for

- Make Prairie's scale tangible: a large operation (about 1,120 acres) taking a big share of contractor capacity and elevator slots.
- Keep pressure fair and bounded: never a permanent lock-out, and every refusal shows an enabling alternative.
- Show contention honestly with attributed capacity, not a vague "busy".
- Report relative NAV as unofficial context separate from the official board.
- Preserve determinism: the same seed reproduces Prairie's behaviour in a replay.
- Guided Farm: a Neighbours card with Prairie as the large rival, a "Crews are tight this week" tip at peak, and a "Book earlier next time" lesson card after a refusal.
- Manual: Contractor Market capacity calendar, Elevator slot view, Market -> Neighbours table, More Tools entry.
- A booking form bounded at every number: field picker, acres prefilled, week from the capacity calendar with zero-crew weeks disabled and their owner breakdown shown, an offer at or above the quote in ¢/acre, and the reputation multiplier read-only beside the base pool - no typed service or neighbour id.
- Screens: a rival card (name, description, size band, contractor-share indicator, enterprises, relative NAV), a capacity heatmap with owner breakdown on focus and remaining units always visible, a refusal panel naming Prairie and offering next week / elevator / owned equipment, an unofficial relative NAV strip, and a dismissible lesson card.
- Feedback: booked share, remaining crew-days, quote and the effect of a higher offer (access, not capacity) before commitment; the confirmed week and locked cost after; no cash or work-order change on refusal; reputation expands effective capacity but creates no crew-days.
- In-dialog receipts: a booking receipt with week, crew-days, locked cost and the share drawn in the calendar; a refusal receipt naming Prairie's share, changing nothing and listing alternatives with remaining units.
- Accessibility: heatmap table alternative with keyboard focus per week, refusals as readable text with one primary action, size bands and shares in words as well as numbers, units and tabular figures, reduced motion without heatmap transitions, a 360 px one-week-per-row table with 44 px cells, axe-clean with the refusal panel open, and cells announced as "Week 30: 3 of 4 crew-days booked - Prairie 2, you 1".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Eight-week quote table with rate, booked, pool, left, capacity | yes | yes | no | `contractor-desk.tsx:505-620`; rows from `crew-plan.ts:99-154` |
| Peak week marked | yes | yes | no | `peak` badge beside the week (`contractor-desk.tsx:570-574`) |
| Next week with capacity | yes | yes | no | `contractor-desk.tsx:610-617` |
| Capacity calendar | yes | yes | no | `contractor-desk.tsx:670-707`; `crew-plan.ts:174-215` |
| Guided booking wizard | yes | no | no | `contractor-desk.tsx:392-405`; `contractor-booking-wizard.tsx:30-252` |
| Booking estimate with total and 25% penalty | yes | partial | no | `contractor-plan.ts:48-71`; wizard preview `contractor-booking-wizard.tsx:114-146` |
| Standing multiplier explained, not crew-days | yes | yes | no | `contractor-desk.tsx:638-649`; wizard line `:136-143` |
| Prairie's contractor share drawn | no | no | no | `npcContractorCapacityPct` projected (`observe-views.ts:5818-5819`), typed (`protocol.ts:1734`, `:2723`), published (`observation.ts:3747-3751`) and never rendered in `_astro` |
| Owner breakdown per week | no | no | no | weeks carry only pct/crew-days (`protocol.ts:1667-1677`); owner rows exist only for elevator slots (`protocol.ts:1285-1290`) and only in the Neighbours desk (`neighbours-desk.tsx:576-623`) |
| Fully booked week disabled with a reason | no | no | no | `contractorWeekChoices` filters only past weeks (`contractor-plan.ts:17-41`, filter `:39`); the wizard lists 0% weeks and lets them be picked (`contractor-booking-wizard.tsx:219-246`) |
| Offer floor and bounded offer | no | partial | no | the wizard has no offer input (`contractor-booking-wizard.tsx:74-94`); the full `hire_contractor` form opens with a prefill (`action-fields.ts:703-706`) |
| Field picker with crop and maturity | partial | partial | no | field step `contractor-booking-wizard.tsx:148-175` shows crop and acres, not stand stage |
| Refusal names Prairie and offers alternatives | partial | partial | no | disabled action reasons via `title` (`contractor-desk.tsx:425-434`); next-week text `:610-617`; no refusal panel |
| Rival card with size band and enterprises | no | partial | no | Neighbours table shows kind, standing, band (`not reported`), NAV (`neighbours-desk.tsx:407-486`); acres and crops absent |
| Relative NAV labelled unofficial | yes | yes | no | `neighbours-desk.tsx:407-410`; `competitor-plan.ts:77-78` |
| Lesson card after a refusal | no | no | no | no contractor or neighbour objective in `tutorial.ts:99-175` |
| Empty arena shown honestly | yes | yes | no | `neighbours-desk.tsx:411-412` |
| Determinism visible | partial | partial | no | seeded note `neighbours-desk.tsx:624-627`; arena seeding `competitor-arena.ts:153-169` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

No gap from the previous report is fully retired: every prior item is still open at its relocated reference. New findings are marked (new).

- **Prairie's demand is invisible.** `npcContractorCapacityPct` is projected (`observe-views.ts:5818-5819`) and typed (`protocol.ts:1734`, `:2723`), and the whole arena summary is published to the client (`observation.ts:3747-3751`), but no component reads it - the player cannot see that a large neighbour holds half the pool.
- **Weeks are not gated by capacity in the wizard.** `contractorWeekChoices` keeps every future week (`contractor-plan.ts:17-41`, filter `:39`), so a student can pick a 0% week, fill the form, and only be refused at submit (`contractor-booking-wizard.tsx:219-246`).
- **No owner attribution in the contractor calendar.** `contractorCapacityDays` marks booked/open from the farm's own bookings plus the max remaining percentage (`crew-plan.ts:174-215`), never who else holds the pool.
- **The elevator owner table exists only in the Neighbours desk and its heading is wrong.** "NPC contractor shares (declared)" sits over `sales.elevator.bookedUnitsByOwner` (`neighbours-desk.tsx:582`, `:286-291`).
- **The share is declared, not booked.** `bookedUnitsByOwner` derives from each competitor's `contractorCapacityPct` and normalises to 100% (`competitor-arena.ts:219-235`); `ownerCapacityAttribution` says so in small text (`competitor-plan.ts:248-268`), and the wire comment still calls it "share of the pooled elevator bookings" (`protocol.ts:1285-1290`).
- **The multiplier is explained but not shown beside the base pool.** The standing panel has `×N pool allocation` (`contractor-desk.tsx:638-643`) and the wizard only a band and score (`contractor-booking-wizard.tsx:136-143`); no base-pool number sits beside it.
- **The booking receipt is only an estimate ticket.** The wizard preview is an estimate (`contractor-booking-wizard.tsx:114-146`) and confirming closes the wizard into a generic action dialog (`:74-94`; `action-dialog.tsx:1043-1105`) without drawing the player's share in the calendar, even though bookings carry `lockedCostCents` and `crewDays` (`protocol.ts:1689-1704`).
- **No guided tip at peak weeks and no lesson card.** `suggestions.ts` has no contractor or neighbour entry and `tutorial.ts:99-175` has no contractor objective.
- **A refusal is a disabled button with a `title`** (`contractor-desk.tsx:425-434`), invisible on touch and unreliable for screen readers.
- (new) **The quote table's Booked cell has no unit and no owner.** It prints `bookedCrewDays (bookedSharePct%)` (`contractor-desk.tsx:587-593`) while Pool and Left beside it are bare numbers; only the caption says crew-days (`:514-517`), and nothing says which neighbour holds them.
- (new) **The wizard week step drops the table's context.** The quote table marks peak and cheapest weeks (`contractor-desk.tsx:565-574`), but the wizard rows show only percent left, crew-days and rate (`contractor-booking-wizard.tsx:219-246`) - the one screen where the week is committed has less context than the table.
- (new) **The wizard's "Capacity left" row duplicates the week badge.** `contractorBookingEstimate` adds the same `remainingCapacityPct` the week button already shows (`contractor-plan.ts:60-67`; `contractor-booking-wizard.tsx:232-234`) and never shows pool or booked crew-days.
- (new) **The standing panel now admits a missing number but nothing fills it.** "Standing delta per booking: not published" (`contractor-desk.tsx:650-654`) is honest, yet no projected standing effect exists anywhere in the booking flow.

## Proposed UX

- **Contractor capacity heatmap** replacing the day strip's top-level role: one row per week with a stacked bar `You · NPC pool · Unbooked` and the numbers beside it (`Week 30 · 2 of 5 crew-days left · NPC pool 3`). If per-owner attribution stays unavailable, the NPC segment reads `NPC pool (attribution not reported)` and is never painted as Prairie alone. The NPC pool figure already exists in `desks.competitors` (`protocol.ts:2717-2728`).
- **Rival card** in the Neighbours desk: `Prairie Grain Partners`, "Large grain operation", size chip `Large · 1,000+ ac` from the published 1,120 acres (`competitors.json:31-43`), enterprise words `Corn · Soybean`, a share indicator `Large regional demand`, and the relative NAV row. Informative, not a taunt.
- **Booking wizard week step** with each week as a row: rate ¢/acre, `N crew-days left`, capacity bar, peak/cheapest marks, and a disabled state `Fully booked - 0 crew-days left` plus `Next week with capacity: week 31`. The primary button in a refusal is always the next available week.
- **Refusal panel** after a capacity refusal: `No crew-days left in week 30. Prairie and other neighbours hold the remaining bookings.` with three buttons - next week, elevator alternative, owned equipment - and a line `No cash changed and no work order was created.`
- **Standing block** with `Base pool 5 crew-days · your standing ×1.1 · effective access 5.5` and the sentence `This expands access, it adds no crew-days`. When the multiplier is 1.0, say `no change`.
- **Lesson card** after the first refusal: "Peak weeks fill first - book earlier or use your own machine", dismissible and re-openable from the desk.
- **Primary flow:** notice a tight week -> open the capacity view -> read the owner breakdown -> try to book -> read the refusal and its alternatives -> pick next week or owned equipment -> confirm and see the share in the calendar.

## Data and server needs

- Render `npcContractorCapacityPct` beside the farm's allocation and the base pool (`protocol.ts:1734`; `observation.ts:3747-3751`).
- Publish per-owner booked crew-days per week, or an explicit `attribution: 'not_reported'` with the aggregate pool. Today only elevator slots carry `bookedUnitsByOwner` (`protocol.ts:1285-1290`).
- Publish the base pool and the effective pool separately so the multiplier can sit beside its base; the quote already has `poolCrewDays` (`protocol.ts:1667-1677`).
- Expose a competitor size band and an enterprise list (or derive a labelled range from `acres`, `competitor-arena.ts:81-101`).
- Carry the booking receipt and the player's calendar share back into the wizard's final stage instead of closing it (`contractor-booking-wizard.tsx:74-94`; `protocol.ts:1689-1704` already carries locked cost and crew-days).
- Gate wizard weeks on `remainingCapacityPct`/`availableCrewDays` and publish the owner breakdown beside a disabled week (`contractor-plan.ts:17-41`).

## Accessibility

- The heatmap has a table alternative (week, owner breakdown, remaining) and every week row is keyboard focusable; the stacked bar is `aria-hidden` with the text table as the source.
- A cell is announced as `Week 30: 3 of 4 crew-days booked - Prairie 2, you 1`, matching visible text - never as a colour.
- Refusals are plain sentences with one primary button; the disabled week's reason is visible text, not a `title` only (`contractor-desk.tsx:425-434`).
- Shares and bands appear in words as well as numbers; rates use ¢/acre with tabular figures.
- At 360 px the heatmap becomes one week per row with 44 px cells and no horizontal overflow; the refusal panel stacks its three alternatives. The quote table already has a scroll wrapper (`contractor-desk.tsx:512`).
- Reduced motion removes bar transitions; axe must be clean with the refusal panel open.

## Player mental model and learnability

- **Prerequisites:** the student has tried to book crew capacity or an elevator slot and met a limit, or has seen a fully booked week in the quote table.
- **Likely misconception:** "Prairie has locked me out for the season." The refusal panel and the bounded-pressure design must show a path in the same breath.
- **First success:** book a week where capacity remains, or switch to owned equipment after a refusal.
- **Teaching order:** read capacity -> see who holds it -> meet a refusal with alternatives -> learn to book earlier.
- **Safe practice:** the heatmap and the alternatives list are read-only, so a student can study peak weeks before making an offer.

## Usability risks

- **Reading "busy" without knowing who holds the slots** - prevention: the owner breakdown on the week row; recovery: the refusal names Prairie and others and offers next week, another outlet or owned equipment.
- **Offering more money to get crew-days** - prevention: the dialog states a higher offer buys access, not capacity; recovery: the offer field shows the quote and never adds crew-days.
- **Over-reading the reputation multiplier** - prevention: `expands access, adds no crew-days` beside the base pool; recovery: the calendar keeps showing the same physical units.
- **Expecting Prairie rows when the arena is inactive** - prevention: "No neighbours in this run" with capacity still explained; recovery: no fake attribution appears.
- **A refusal looks like a dead end because alternatives sit below the fold** - prevention: the primary button *is* the next available week; recovery: "Show options" keeps the service and lists every week with room.
- **Picking a disabled week anyway** - prevention: the row is disabled with text; recovery: focus moves to the next enabled week and the reason stays announced.

## Emotional experience and pacing

- **Before:** mild anxiety at a tight week during peak season.
- **During:** competitive resolve - comparing next week, another outlet and owned equipment.
- **After:** satisfaction when a smart counter (earlier booking, own machine) wins the slot.
- **Peak and ending:** the refusal that turns into a plan is the peak; the confirmed booking or owned-equipment work order is the ending. Remove the dead-end feeling and any sense that Prairie is unbeatable.

## Juice and feedback moments

- **Heatmap week row** (level 1): on focus the row expands to show owner breakdown and remaining crew-days as text; reduced motion: no expansion animation; sound: none.
- **Refusal with options** (level 1): the panel names the held share and reveals three alternatives in sequence; reduced motion: all three appear at once; sound: none.
- **Booking confirmed** (level 2, Guided Farm; level 1 Manual): the player's block appears in the calendar and the locked cost settles; reduced motion: static block; sound: calendar stamp, opt-in.
- **Lesson card** (level 1): a short explainer after the first refusal; reduced motion: same; sound: none.

## Open questions

- Is the peak-week refusal the best first lesson, or should the game teach pre-booking before any refusal?
- Does naming a single rival create motivation or resentment in students?
- How large can the reputation multiplier grow before the capacity story stops being believable?

## Acceptance criteria

- [ ] A student can see Prairie's scale and its share of contention, or the UI says the share is not attributed.
- [ ] Every capacity refusal offers at least one concrete alternative in the same panel.
- [ ] A fully booked week is disabled with a visible reason and its owner breakdown, never a bare "busy".
- [ ] The reputation multiplier is displayed beside the base pool and described as expanding access, not creating crew-days.
- [ ] Relative NAV stays outside the official board and result card.
- [ ] The booking wizard cannot select a zero-capacity week without an explicit explanation.
- [ ] The same seed reproduces the arena, and an absent arena is shown honestly.
- [ ] Field, week and offer are pickered or bounded with units; no service or neighbour id is typed.
- [ ] A booking ends in a receipt with the share drawn in the calendar; a refusal ends with named alternatives and no cash change.
- [ ] The quote table's booked/pool/left figures carry a unit and an owner note.
- [ ] At 360 px the heatmap table does not overflow and each week cell is a 44 px target; axe is clean with the refusal panel open.
- [ ] A test names the bounded-pressure rule: a refusal always offers at least one concrete alternative.

## Core dependencies (out of scope)

- Prairie's seeded behaviour, its contractor share and the shared-capacity math are core/runner-owned (`competitor-arena.ts:153-169`, `:266-334`); the UI can only present what the arena publishes.
- Per-owner booked crew-days require a core attribution projection before the heatmap can name a neighbour rather than the pool.
- The official-versus-neighbour board separation is a scoring-server concern.
