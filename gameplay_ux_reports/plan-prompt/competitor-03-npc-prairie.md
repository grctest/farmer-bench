# Neighbour Prairie (NPC competitor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/competitor-03-npc-prairie.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: capacity tables, a contractor quote board and a booking wizard exist, but Prairie's share is pooled under a round-robin owner, the player's own reservation is invisible, and a capacity refusal offers no next action.

## What the prompt asks for

- Make Prairie's scale tangible: a large operation (about 1,120 acres in the arena band) that takes a big share of contractor capacity and elevator slots.
- Keep the pressure fair and bounded: never a permanent lockout, and every refusal shows an enabling alternative.
- Show contention honestly with attributed capacity, not a vague "busy" message.
- Report relative NAV as unofficial context, separate from the official board.
- Preserve determinism: the same seed reproduces the same Prairie behaviour in a replay.
- Guided Farm: a Neighbours card with Prairie as the large rival, a "Crews are tight this week" tip, and a "Book earlier next time" lesson card after a refusal.
- Manual: contractor capacity calendar, elevator slot view, Market → Neighbours table, More Tools competitor view.
- AI cockpit: competitor rows in observation, the model's booking response and the capacity outcome.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = the desk or raw data is reachable but not attributed or taught; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Prairie's scale visible | partial | partial | no | The competitor record carries 1,120 ac (`competitors.json:31-43`), shown only inside a selected record's field list (`neighbours-desk.tsx:199-230`); the NAV table shows no acreage |
| Capacity attribution by owner | partial | partial | no | Each elevator slot shows one `Holder` (`neighbours-desk.tsx:529-531`), but `bookedUnits` is the pooled NPC total while `ownerId` is assigned round-robin (`competitor-arena.ts:124-150`) |
| Player's remaining share beside NPC bookings | no | no | no | `farmBookedUnits` exists in state and the engine observation (`observe-views.ts:1509-1519`) but is dropped from `ElevatorSlotView` (`protocol.ts:733-742`, `observation.ts:249-256`) |
| Stacked bar or heatmap with a table equivalent | no | no | no | No bar or heatmap component; `capacityDrawers` keeps flat scalars only (`competitor-plan.ts:118-176`) |
| Tight-week tip naming a rival | no | no | no | The tip requires `row.available <= 2` (`neighbours-desk.tsx:273-279`), and slot records never carry `available`, so the panel always says `No tight weeks` (`:598-601`) |
| Refusal names shares and offers alternatives | partial | partial | no | `SLOT_FULL` returns `npcBookedBu`, `farmBookedBu` and `nextAvailableDay` (`logistics.ts:1377-1402`); contractor refusal returns `nextAvailableWeek` (`hire-contractor.ts:550-570`); both are buried in detail rows |
| Reputation multiplier shown and explained | partial | partial | no | Band and score appear in the wizard (`contractor-booking-wizard.tsx:124-131`); the 0.8-1.2× factor is engine-only (`contractor-capacity.ts:499-517`) and never shown beside a base pool |
| Owned-equipment alternative | partial | partial | no | The Equipment desk lists machines, but no refusal links to it |
| Lesson card after a refusal | no | no | no | No lesson-card component exists |
| Relative NAV kept outside the official board | yes | yes | no | Unofficial caption and note (`neighbours-desk.tsx:398-410`, `competitor-plan.ts:71-116`) |
| Absent arena shown honestly | yes | yes | no | `No neighbours in this run.` (`neighbours-desk.tsx:402-404`) and `No elevator, contractor or broker capacity records.` (`:481-483`) |
| Determinism visible | no | no | no | No seed or replay note on any screen, though the arena is seeded (`competitor-arena.ts:1-7`) |
| AI competitor rows and booking outcome | no | no | partial | The cockpit streams logs (`AIScreen.tsx:170-208`); no structured rows or capacity outcome |

## Gaps

- The holder column misleads: every slot's `bookedUnits` is the pooled total of all four NPCs (capped at capacity) while `ownerId` rotates by day (`competitor-arena.ts:124-150`); the per-owner summary that would correct it (`competitor-arena.ts:240-260`) is not in the elevator slice.
- The elevator is effectively always full in an arena run: the four NPC shares sum to 120% of daily capacity, so `bookedUnits` hits the 5,000-unit cap on every slot (`competitor-arena.ts:106-160`), yet the UI shows a neutral `5000/5000` line with no explanation (`market-depth.tsx:337-360`).
- The player's own reservation is invisible: `farmBookedUnits` is deliberately mirrored onto the slot (`logistics.ts:300-327`) but no panel renders it.
- `npcContractorCapacityPct` is published in `ContractorDeskView` (`protocol.ts:912-924`, `observation.ts:604-607`) and never read by the desk.
- The contractor quote board shows `remainingCapacityPct` and crew-days but not the pool/booked split (`crew-plan.ts:79-115`), so Prairie's share cannot be separated from the player's own booking.
- The tight-week tip is dead code in practice because slot records have no `available` field (`neighbours-desk.tsx:273-279`).
- A capacity refusal is a dead end in the UI: `OutcomeBanner` surfaces only `enablingTool`/`nextEnablingTool` (`outcome-banner.tsx:193-237`), and the contractor refusal sets neither, while `nextAvailableWeek` stays in a raw details list (`journal-panel.tsx:200-224`).
- The capacity calendar marks only the player's bookings (`crew-plan.ts:135-176`); Prairie's draws never appear, and there is no "you have booked" marker.
- Prairie has a name collision: `Prairie Grain Partners` (competitor) and `Prairie Growers Co-op` (neighbour/co-op, `neighbours.json:73-83`) both appear in the Neighbours desk with no disambiguation.
- No fairness explanation and no determinism note, though both are design-critical in a benchmark.

## Proposed UX

- **Capacity heatmap** on the Contractor and Settlement/Sales desks: weeks as rows, a stacked segment per owner (You, Hansen, Orchard, Prairie, Willow, open) with crew-days and share as text, and a "next week with room" shortcut. Hover and focus reveal the same breakdown as a table row.
- **Refusal panel**: "No crew-days left in week 30. Prairie holds 2,750 of 5,000 booked crew-days; you hold 300; 0 open." with three buttons: "Book week 31", "Try another outlet", "Use my equipment". The same pattern for `SLOT_FULL` with the elevator day.
- **Reputation card**: base pool, the multiplier (`0.8-1.2×`), the effective crew-days, and one sentence: "Standing expands your share of the pool; it never creates crew-days." Show the score and the band together.
- **Prairie rival card** in the Neighbours table: name, "Large grain operation", a labelled size band, enterprises, contractor share indicator and relative NAV, informative rather than taunting.
- **Lesson card** after the first peak-week refusal: a short "Book early or use owned equipment" explainer with a "Show me" link to the capacity view; dismissible and reopenable from the desk.
- **Fairness popover**: "Neighbours are seeded actors. The same seed reproduces the same arena, and their band is a range, not their private ledger."
- **Determinism line** in the same popover: the run seed when visible, plus "Replaying this seed reproduces Prairie's bookings."
- Primary flow: open the capacity view → read the owner breakdown → try a booking → meet a refusal that names shares → choose the next week, another outlet or owned equipment → see the confirmed block in the calendar.

## Data and server needs

- `TurnContext.desks.sales.elevator.slots[]`: add `ownerBreakdown[]` (`ownerId`, `bookedUnits`, `sharePct`) from `competitorArenaSummary` (`competitor-arena.ts:200-268`), plus `farmBookedUnits` and `availableUnits`.
- `TurnContext.desks.contractor`: per service-week `poolCrewDays`, `bookedCrewDays`, `farmBookedCrewDays`, `availableCrewDays`, `npcSharePct`, plus `npcContractorCapacityPct` and `farmContractorSharePct` from `shareArenaCapacity` (`runner/competitors.ts:226-253`).
- A typed booking-refusal result carrying `nextAvailableWeek`, `npcBookedBu`, `farmBookedBu` and `capacityBu`, so the UI can render the alternative instead of a code.
- `TurnContext.competitors[]`: `name`, `description`, `acresBand`, `cropIds`, `standing`, `navCents` and `contractorCapacityPct`; the state has the values but the record cap hides arrays (`records.ts:143-169`).
- Redaction: publish shares and bands only, never Prairie's private cash, ledger or exact NAV beyond the public row.

## Accessibility

- The heatmap has a table equivalent; every segment carries owner, crew-days and share as text, and colour is never the only encoding.
- Size bands and shares are written in words as well as numbers ("large", "55% of NPC bookings").
- Prices and crew-days use units and tabular figures, right-aligned.
- Each week cell is keyboard focusable with a visible focus ring, and the refusal buttons are in a logical tab order.
- `prefers-reduced-motion` removes heatmap and calendar transitions while keeping all labels (`juice.ts:8-22`).

## Player mental model and learnability

- **Prerequisites:** the student has tried to book a contractor crew or an elevator slot and met a capacity limit, and knows a week is seven days.
- **Likely misconception:** "Prairie has locked me out for the season". The pressure is bounded by design, and every refusal must show an enabling alternative.
- **First success:** book a slot in a week where Prairie's share is visible but capacity remains, or switch to owned equipment after a refusal.
- **Teaching order:** read the capacity view → see the attribution → meet a refusal with alternatives → learn to book earlier.
- **Safe practice:** the heatmap and the alternatives list are read-only, so a student can study peak weeks before making an offer.

## Usability risks

- **Reading "busy" without knowing who holds the slots** - prevention: the heatmap cell shows the owner breakdown on focus; recovery: the refusal panel names Prairie and the others and offers next week, another outlet or owned equipment.
- **Offering more money to get crew-days** - prevention: the dialog states that a higher offer buys access, not capacity, mirroring the engine's refusal to allocate by offer (`contractor-capacity.ts:346-353`); recovery: the offer field shows the quote and never adds remaining crew-days.
- **Over-reading the reputation multiplier** - prevention: the card shows the base pool beside the multiplier and says it creates no crew-days; recovery: the booking view shows both numbers.
- **Trust risk: reading the holder column as the real owner** - prevention: the table caption says booked units are pooled and the breakdown lists every owner; recovery: the total line reconciles to the slot capacity.
- **Expecting Prairie rows when the arena is absent** - prevention: "No neighbours in this run" with capacity still explained; recovery: no fake attribution appears.

## Emotional experience and pacing

- **Before:** mild anxiety at a tight week during peak season.
- **During:** competitive resolve while comparing the next week, another outlet and owned equipment.
- **After:** satisfaction when a smart counter (earlier booking, own machine) wins the slot.
- **Peak and ending:** the refusal that turns into a plan is the peak; the confirmed booking or owned-equipment work order is the ending. Remove the dead-end feeling.

## Juice and feedback moments

- **Heatmap week cell** (level 1): the cell reveals booked share and remaining crew-days as text on focus; reduced motion: no transition; sound: none.
- **Refusal with options** (level 1): the panel names Prairie's share and reveals the three alternatives; reduced motion: same; sound: none.
- **Booking confirmed** (Guided Farm 2 / Manual 1 / AI cockpit 0): the player's block appears in the calendar and the locked cost settles to its exact value; reduced motion: static block; sound: calendar stamp, opt-in.
- **Lesson card after refusal** (level 1): a short "book earlier next time" explainer that can be reopened; reduced motion: same; sound: none.

## Open questions

- Is the peak-week refusal the best first lesson, or should the game teach pre-booking before any refusal?
- Does naming a single rival (Prairie) create motivation or resentment in students?
- How large can the reputation multiplier grow before the capacity story stops being believable?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see Prairie's scale and its share of contention.
- [ ] Every capacity refusal offers at least one concrete alternative.
- [ ] The pressure is bounded: there is always a workable path in the season.
- [ ] Reputation's effect on capacity is shown and explained, without implying it creates crew-days.
- [ ] Relative NAV stays outside the official board.
- [ ] The same seed reproduces the same arena, and the arena's absence is shown honestly.

## Core dependencies (out of scope)

- Prairie's seeded behaviour, its contractor share and the shared-capacity math are core/runner-owned (`competitor-arena.ts`, `contractor-capacity.ts`); the UI presents them.
- The exact acreage and opening economics come from the competitor catalog; the UI should show bands rather than private state.
- Whether NPC demand should be attributed per named neighbour in the quote curve, rather than as one seeded regional share, is a core market-model decision.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The holder column misleads: every slot's `bookedUnits` is the pooled total of all four NPCs (capped at capacity) while `ownerId` rotates by day (`competitor-arena.ts:124-150`); the per-owner summary that would correct it (`competitor-arena.ts:240-260`) is not in the elevator slice. - still open
  - The elevator is effectively always full in an arena run: the four NPC shares sum to 120% of daily capacity, so `bookedUnits` hits the 5,000-unit cap on every slot (`competitor-arena.ts:106-160`), yet the UI shows a neutral `5000/5000` line with no explanation (`market-depth.tsx:337-360`). - still open
  - The player's own reservation is invisible: `farmBookedUnits` is deliberately mirrored onto the slot (`logistics.ts:300-327`) but no panel renders it. - still open
  - `npcContractorCapacityPct` is published in `ContractorDeskView` (`protocol.ts:912-924`, `observation.ts:604-607`) and never read by the desk. - still open
  - The contractor quote board shows `remainingCapacityPct` and crew-days but not the pool/booked split (`crew-plan.ts:79-115`), so Prairie's share cannot be separated from the player's own booking. - still open
  - The tight-week tip is dead code in practice because slot records have no `available` field (`neighbours-desk.tsx:273-279`). - still open
  - A capacity refusal is a dead end in the UI: `OutcomeBanner` surfaces only `enablingTool`/`nextEnablingTool` (`outcome-banner.tsx:193-237`), and the contractor refusal sets neither, while `nextAvailableWeek` stays in a raw details list (`journal-panel.tsx:200-224`). - still open
  - The capacity calendar marks only the player's bookings (`crew-plan.ts:135-176`); Prairie's draws never appear, and there is no "you have booked" marker. - still open
  - Prairie has a name collision: `Prairie Grain Partners` (competitor) and `Prairie Growers Co-op` (neighbour/co-op, `neighbours.json:73-83`) both appear in the Neighbours desk with no disambiguation. - still open
  - No fairness explanation and no determinism note, though both are design-critical in a benchmark. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
