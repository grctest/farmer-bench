# Machines age, slots follow - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/11-wear-breakdown-capacity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk already shows a Fleet list with condition gauges, Down and repair-day badges, a machine dossier with hours and service dates, a repair quote with downtime, a resume list and a booking board, but no Capacity card explains the slots lost to grounding, lay-up has no surface at all, and no maintenance event links to its ledger line.

## What the prompt asks for

- **Capacity follows condition:** usable slots fall with wear and disappear when a machine is grounded, not just a status flag.
- **Breakdowns are real:** a breakdown removes a slot, pauses its orders and shows what resumes on repair.
- **Lay-up is checked:** seasonal lay-up notices and costs appear where they apply, or the UI says they do not apply.
- **Repair costs and delays matter:** the quote posts to the ledger and the parts delay binds the slot for the modelled downtime.
- **Finance is traceable:** wear, breakdown, lay-up and repair each link to a ledger line.
- **Fleet overview first:** condition, hours, service state and derived slots in one place before any purchase.
- A **Fleet card**, a **repair card**, a **Capacity card cross-link**, a **ledger strip** and an empty state.
- Manual forms for machinery status, action capacity, buying, repairing, the shop and ending a phase.
- Accessibility: percent plus bar plus word, units and tabular figures, the quote read before confirm, no shake on breakdown, "grounded" explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Capacity follows condition | partial | partial | no | The engine derives machine slots from the delivered, serviceable fleet and subtracts grounded units (`scheduler/capacity.ts:362-415`); the UI shows per-machine condition (`equipment-desk.tsx:242-270`) but no capacity count or slot-per-machine column |
| Breakdown removes a slot and pauses orders | partial | partial | no | Grounded machines pause their work orders in the engine (`machinery-system.ts:345-357`, `:550-556`, `:646-660`); the Fleet row shows a Down badge and repair days (`equipment-desk.tsx:242-262`) and the dossier has a Repair & resume list (`:1041-1077`; `machine-dossier.ts:543-575`) |
| Paused orders listed with next step | partial | partial | no | `resumePlan` ranks paused, queued, proposed and complete orders with a next-step sentence (`machine-dossier.ts:508-575`); the preferred operator is not shown |
| Lay-up notice and cost | no | no | no | The engine lays machines up in the Night pass, posts `MACHINE_LAY_UP_COST_CENTS = 8_500` and emits `MACHINE_LAID_UP` (`machinery-system.ts:683-685`, `:2386-2393`); `MachineView.laidUp` exists (`protocol.ts:1051`) but nothing in `src/_astro` reads it |
| Repair quote with downtime | partial | partial | no | Quote rows show parts, labour, total and downtime (`equipment-desk.tsx:554-570`); the repair time also appears on the row and dossier (`:259-261`, `:788-800`) |
| Repair cost links to the ledger | no | no | no | No ledger strip or posting link exists in the equipment desk; the engine already computes repair spend from the ledger (`machinery-system.ts:2845-2890`) |
| Fleet overview first | partial | partial | no | The Fleet card lists machines and records (`equipment-desk.tsx:643-695`), but it has no slots, no aggregate condition trend and no capacity summary beyond average condition (`:310-318`, `:601-602`) |
| Condition as percent + bar + word | partial | partial | no | `MetricGauge` with percent and tone (`equipment-desk.tsx:263-270`) and a three-band tone (`:112-114`); no Good/Worn/Critical/Grounded word |
| Hours and service badge | partial | partial | no | The dossier shows engine hours, service due day and days left (`equipment-desk.tsx:510-540`); the Fleet row itself shows only condition and Down |
| Capacity card cross-link | no | no | no | No Capacity card exists in the components; the capacity observation (`machineSlots`, `crewSlots`) is built (`observe-views.ts:4667-4675`) but not projected to `TurnContext`; Manual has `get_action_capacity` (`scheduler.ts:192`) |
| Preventive maintenance automation chips | partial | partial | no | The Automation card lists automation records and a rule drawer (`equipment-desk.tsx:1336-1430`); it is not grouped per machine with a trigger condition |
| Empty state | no | no | no | Only "No fleet or equipment records match." (`equipment-desk.tsx:690-693`) |

## Gaps

- The Capacity card is missing entirely, so the player cannot see how many dispatch slots the fleet currently provides or why a grounded machine lowered the count.
- `machineryConditionRepairProjection` already computes per-machine condition, laid-up state, grounded state, downtime days and repair cash from the ledger (`machinery-system.ts:2825-2905`), but it is not exposed to the dashboard.
- Lay-up is invisible: no badge on a laid-up machine, no seasonal notice, no cost line, and no "does not apply this season" state.
- The repair quote is not tied to a ledger line or a posting, so the player cannot check that the quoted cost is what was charged.
- The repair card does not list the orders that will pause before the repair is confirmed; the resume list appears only after selecting the machine.
- Condition has no word label and no "what this means for work" sentence, so a 39% machine (grounded threshold) reads as just another gauge.
- The Fleet row omits engine hours and service state, which live only in the dossier after selection.
- Booking board calendar (`equipment-desk.tsx:1146-1192`; `machine-dossier.ts:847-900`) shows due days per machine, not the farm's slot ledger.
- Preventive service is taught by the repair bill, not by a pre-breakdown trigger chip.

## Proposed UX

- **Fleet card (first card):** one row per machine - name, condition percent with bar and word (`Good / Worn / Critical / Grounded`), engine hours, service badge (`OK`, `Service soon`, `Grounded`), `slots: 1` or `slots: 0`, and a next-action chip (`Repair $2,400 · 6 d`, `Service`, `None`). A header line summarises `7 machines · 5 slots · 2 grounded · avg 68%`.
- **Capacity card (beside the Fleet):** `Field slots this phase: 5` with a contributor list - `Tractor T1 +1`, `Baler B2 0 - in repair until day 52`, `Combine C1 +1`, `Truck K1 +1 (truck slot)`. Each excluded machine is greyed with the reason and a link to its repair. The count is the engine's `machineSlots`, never a UI sum.
- **Repair card:** machine, problem, quote lines (parts/labour/total), parts delay days, `orders that will pause` with ids and next step, `slot returns day 52`, and a Confirm repair button. After confirm, a receipt line `Repair started: $2,400 quoted - slot back on day 52 - ledger entry #...` links to the posting.
- **Ledger strip:** one row per maintenance event - wear (no cash), breakdown (no cash), lay-up `$85`, repair `$2,400` - each with a link to its ledger entry.
- **Lay-up state:** a seasonal banner on the machine row (`Laid up for winter - $85 posted on day 340`) and, in a standard season, an explicit `Lay-up does not apply this season` line in the Fleet footer rather than silence.
- **Primary flow:** open the desk and read the fleet -> see a grounded machine and its zero slot in the Capacity card -> open the repair card -> read quote, downtime and paused orders -> confirm -> watch the slot return and the orders resume one by one.
- **Hierarchy:** capacity count first, fleet rows second, the selected machine's dossier third, and the workshop/quote tables one disclosure down. No second copy of the condition gauge.

## Data and server needs

- Project the existing capacity observation (`machineSlots`, `crewSlots`, `serviceableTrucks`; `observe-views.ts:4667-4675`) into `TurnContext` so the Capacity card reads engine slots.
- Expose `machineryConditionRepairProjection` (`machinery-system.ts:2825-2905`) or its per-machine rows for condition, laidUp, grounded, downtimeDays and repairCashCents.
- `MachineView` already carries `laidUp`, `outOfService`, `repairTimeDays`, `partsStatus`, `availableDay` and `serviceDue` (`protocol.ts:1018-1053`); render them instead of adding new fields.
- Carry the repair quote's ledger posting id into the repair receipt so the quote and the posting can be compared.
- Expose the lay-up notice code and cost as a structured notice rather than prose only.
- Keep `redactSeeds` unchanged; machinery fields carry no seed material.

## Accessibility

- Condition is percent plus bar plus word, never colour alone; a grounded machine says `Grounded - out of service until repaired`.
- Hours and money carry units and `tabular-nums`; slot counts are integers in text.
- Keyboard: fleet rows are focusable with their actions; the repair confirm is preceded by the full quote in reading order, announced before the button.
- Reduced motion: the condition bar snaps; no shake on breakdown; the resume list appears at once.
- Plain copy: "grounded" is always explained as "out of service until repaired"; "lay-up" as "stored for the winter".

## Player mental model and learnability

- **Prerequisites:** the player knows machines do work and need upkeep, and that a work order needs a machine and an operator.
- **Likely misconception:** buying a machine means permanent extra capacity. The Fleet card must show condition-linked slots from the start and the Capacity card must name the exclusions.
- **First success:** a breakdown visibly tightens the day (a slot disappears), then a repair restores it and the paused order resumes.
- **Teaching order:** condition bar -> slots follow condition -> breakdown -> repair quote and delay -> preventive service.
- **Safe practice:** Practice mode with a cheap machine and a seeded breakdown, so the repair cost is a lesson rather than a loss.

## Usability risks

- **Purchase count is mistaken for capacity** - prevention: the Capacity card counts serviceable machines only and names each exclusion; recovery: the contributor list.
- **A breakdown looks like a display glitch** - prevention: the Fleet row says Grounded and the paused orders are listed; recovery: the repair action.
- **Repair delay is invisible** - prevention: downtime days and the return date are on the receipt and the Capacity card; recovery: the pending slot is shown as `returns day 52`.
- **Lay-up cost arrives unexplained** - prevention: the seasonal banner and cost line precede the Night it posts; recovery: the ledger strip entry.
- **Trust risk: the repair quote differs from the ledger** - prevention: the receipt cites the same quote and ledger line; recovery: open the ledger entry from the receipt.

## Emotional experience and pacing

- **Before:** confidence in a new fleet, with a little attachment to each machine.
- **During:** the friction of a breakdown and the problem-solving of a repair.
- **After:** relief and a better plan - service before failure next time.
- **Peak and ending:** the peak is the machine returning to work and its orders resuming; the ending is a fleet summary with condition, spend and uptime. Remove the feeling that machines are cosmetic.

## Juice and feedback moments

- **Wear tick** (level 1): the condition bar drops a notch with the hours delta beside it; reduced motion: instant; sound: none.
- **Breakdown** (level 2): the row turns Grounded with a paused-order count and a repair chip; reduced motion: static; sound: one low note, opt-in.
- **Repair complete** (level 2): the slot returns to the Capacity card and the paused orders resume one by one; reduced motion: instant resume list; sound: an engine start, opt-in.
- **Season fleet recap** (level 3): condition, spend and uptime stamped side by side; reduced motion: static; sound: a quiet chime, opt-in.

## Open questions

- Should breakdowns be fully random, or should the player's maintenance history visibly change the odds?
- Is preventive service worth teaching before the first breakdown, or is the breakdown the better teacher?
- How much of the parts-delay model should be shown - days only, or a backorder story?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A grounded machine provides zero dispatch slots, and the Capacity card explains why.
- [ ] Condition loss from real work is visible per machine per phase, not only in a total.
- [ ] A repair posts its quoted cost and withholds the slot for the modelled downtime; both are shown before confirm.
- [ ] Lay-up notice and cost either appear when applicable or are explicitly marked as not applying to this season.
- [ ] The Capacity card's slot count matches what the scheduler dispatches in the same phase.
- [ ] Every wear, breakdown, lay-up and repair event links to a ledger line.

## Core dependencies (out of scope)

- Wear curves, breakdown hazard, grounding thresholds, repair quotes and parts delay are engine-owned; the UI displays them.
- Capacity counting of the serviceable fleet is engine-owned (`scheduler/capacity.ts`); the UI never recomputes slots.
- Ledger posting for maintenance is the engine's authority; receipts mirror it.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The Capacity card is missing entirely, so the player cannot see how many dispatch slots the fleet currently provides or why a grounded machine lowered the count.
  - `machineryConditionRepairProjection` already computes per-machine condition, laid-up state, grounded state, downtime days and repair cash from the ledger (`machinery-system.ts:2825-2905`), but it is not exposed to the dashboard.
  - Lay-up is invisible: no badge on a laid-up machine, no seasonal notice, no cost line, and no "does not apply this season" state.
  - The repair quote is not tied to a ledger line or a posting, so the player cannot check that the quoted cost is what was charged.
  - The repair card does not list the orders that will pause before the repair is confirmed; the resume list appears only after selecting the machine.
  - Condition has no word label and no "what this means for work" sentence, so a 39% machine (grounded threshold) reads as just another gauge.
  - The Fleet row omits engine hours and service state, which live only in the dossier after selection.
  - Booking board calendar (`equipment-desk.tsx:1146-1192`; `machine-dossier.ts:847-900`) shows due days per machine, not the farm's slot ledger.
  - Preventive service is taught by the repair bill, not by a pre-breakdown trigger chip.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
