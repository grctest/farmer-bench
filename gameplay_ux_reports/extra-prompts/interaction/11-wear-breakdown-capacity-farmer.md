# Machines age, slots follow - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/11-wear-breakdown-capacity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk already shows condition, out-of-service state, an aggregated repair quote, a resume plan and a capacity board, but it never binds a machine's slots to its condition, never names the grounded exclusion in the Capacity card, and never links wear, lay-up or repair to a ledger line.

## What the prompt asks for

- **Capacity follows condition:** a machine's usable slots fall with wear and disappear when it is grounded, not just a status flag.
- **Breakdowns are real:** a breakdown removes a slot, pauses its orders and shows what resumes on repair.
- **Lay-up is checked:** seasonal lay-up notices and costs appear where they apply, or the UI says they do not apply this season.
- **Repair costs and delays matter:** the quote posts to the ledger and the parts delay binds the slot for the modelled downtime.
- **Finance is traceable:** wear, breakdown, lay-up and repair each link to a ledger line.
- **Fleet overview first:** condition, hours, service state and derived slots in one place before any purchase.
- **Repair preview:** quote, downtime, slots lost and affected orders before confirm.
- **In-dialog receipt:** quote posted, downtime days, the day the slot returns, and the orders that resume.
- **Capacity cross-link:** the Capacity card marks grounded machines and explains why they contribute nothing.
- **Machine picker:** the repair target comes from the fleet list with condition and service state; no typed id.
- **Never hide:** a machine counts zero slots while grounded, or that a part is on backorder.
- **Accessibility:** condition is a percent plus a bar plus a word, hours and money carry units, and the repair dialog announces the quote first.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fleet overview with condition and service | partial | partial | partial | Fleet card (`equipment-desk.tsx:1082-1130`), summary chips (`768-780`), condition gauge (`MachineRow`, `239-283`), service marker (`1423-1465`) |
| Slots shown per machine | no | no | no | `MachineView` has condition and out-of-service but no slot count (`protocol.ts:2941-2991`); `CapacityView` is aggregate only (`protocol.ts:3839-3846`) |
| Capacity card names grounded exclusions | partial | partial | partial | `CapacityBoard` shows crew/machine slots and a "not published" note (`work-orders-desk.tsx:152-206`); the engine excludes grounded, laid-up and undelivered machines (`scheduler/capacity.ts:391-400, 960-990`) |
| Grounded machine = zero slots, explained | partial | partial | partial | "Out of service" badge in the dossier (`equipment-desk.tsx:1278-1281`) and "Down" chip in the fleet row (`249-266`); no capacity attribution |
| Breakdown pauses orders and shows resume | partial | partial | partial | Resume plan per machine with next step (`machine-dossier.ts:599-630`) rendered at `equipment-desk.tsx:1565-1600`; not tied to the repair confirm |
| Lay-up checked with cost | partial | partial | partial | Winter banner with due count, deadline, freeze risk and burst estimate (`equipment-desk.tsx:1037-1078`); laid-up chip/count (`266, 329-331, 770`) |
| Repair quote and downtime | partial | partial | partial | Quote aggregation and downtime (`machine-dossier.ts:277-308`) shown at `equipment-desk.tsx:720-735, 1568-1577`; repair time at `1286-1290` |
| Repair preview before confirm | partial | partial | partial | Generic action preview (`action-dialog.tsx:428-470`); the dossier quote and paused orders are not carried into it |
| In-dialog receipt | partial | partial | partial | Generic receipt with money lines (`action-dialog.tsx:86, 443, 901-960`) |
| Ledger link for wear, breakdown, lay-up, repair | no | no | no | No component links a maintenance amount to a ledger posting id |
| Machine picker with condition and service | partial | partial | partial | Machine care wizard lists machines with percent and out-of-service (`machine-care-wizard.tsx:98-130`); no service word |
| Condition as percent + bar + word | partial | partial | partial | `MetricGauge` prints percent plus bar only (`game-ui.tsx:136-206`); no Good/Worn/Critical/Grounded word |
| 360 px, 44 px targets, axe | partial | partial | partial | Cards are responsive, but row action chips and wizard rows are small (`equipment-desk.tsx:239-283`) |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent.

## Gaps

- The Capacity card publishes one aggregate machine-slot number and its note names only the crew-hour bar, the overhead reserve and trucks as unpublished (`work-orders-desk.tsx:200-205`); it never says that grounded, laid-up or undelivered machines are excluded, although the scheduler does exactly that (`scheduler/capacity.ts:391-400`).
- No per-machine slot count or contributor list exists; `MachineView` carries `condition`, `outOfService`, `laidUp`, `partsStatus` and `repairTimeDays` (`protocol.ts:2941-2991`) but no slots, and `CapacityView` has only the totals (`protocol.ts:3839-3846`).
- Repair and resume information lives in a dossier section (`equipment-desk.tsx:1565-1600`), not in the repair confirmation; quote, downtime, return day, slots lost and paused orders never appear in one block.
- No ledger traceability: wear, breakdown, lay-up and repair amounts are not tied to a posting id anywhere in the dashboard.
- Condition has no qualitative word beside the percent (`game-ui.tsx:136-206`; `equipment-desk.tsx:271-279`), and the machine care wizard shows a bare percent (`machine-care-wizard.tsx:120-124`).
- The winter lay-up banner gives a due count and a burst estimate (`equipment-desk.tsx:1037-1078`) but no per-machine lay-up cost and no explicit "lay-up does not apply in this season" state.
- The "Capacity calendar" in the Equipment desk is a booking-due calendar (`machine-dossier.ts:956-1002`; `equipment-desk.tsx:535`), not a slot calendar, so it can be mistaken for the capacity story.
- A machine with a backordered part carries `partsStatus` (`protocol.ts:2975`), but the UI never prints it beside the return date, so a slipping return date is silent.
- The machine care preview names condition and repair time only (`machine-plan.ts:42-112`), with no quote, no paused orders and no slot delta.

## Proposed UX

- **Fleet card first:** one row per machine with name, a condition bar plus percent plus word (Good, Worn, Critical, Grounded), engine hours, a service badge (OK, Service soon, Grounded), "slots 1" or "0 - in repair until day 52", and a next-action chip. The row is the machine's whole state; the purchase buttons sit below it.
- **Capacity card contributor list:** each serviceable machine with its slot, then grounded machines greyed with "0 slots - in repair until day 52" linking to the repair card, then laid-up ones with "seasonal lay-up". The list reconciles to the engine's `machineSlots`, so the total is never a mystery number.
- **Repair flow, step by step:**
  1. Pick the machine from the fleet list (condition and service state shown, target preselected from the row).
  2. One review block: condition now, quote, downtime days, return day, slots lost until then, and the paused orders listed with their next step.
  3. Confirm -> a receipt: "Repair started: $2,400 quoted, slot back on day 52", the orders that will resume and a "View paused orders" action.
- **Service receipt:** condition before -> after and the cost line, with the same ledger link.
- **Ledger strip:** each wear, breakdown, lay-up and repair event with its amount and a link to the ledger entry, so every maintenance dollar is traceable.
- **Winter lay-up:** per-machine status with cost, or "Lay-up does not apply in this season" in a standard season instead of hiding the panel.
- **Backorder:** the part delay and the return day printed together with the word "backorder", an alternative machine suggestion, and a re-quote when the part arrives.
- **Capacity calendar renamed** to "Booking calendar" so it is not read as dispatch slots.

## Data and server needs

- A per-machine slot contribution (or the exclusion reason) is needed; the scheduler computes it from the serviceable filter (`scheduler/capacity.ts:391-400`) but the observation publishes only `machineSlots` (`observe-views.ts:5347`, `protocol.ts:3839-3846`).
- A repair quote with return day and posted ledger id: `MachineView` has `repairTimeDays`, `repairVendor`, `partsStatus` and `workshopJobId` (`protocol.ts:2964-2977`), but not the posted amount or its ledger line.
- Ledger links for wear, breakdown, lay-up and repair need a posting id per maintenance event in the projection; the ledger desk already lists postings (`protocol.ts:1652-1676`).
- The paused-order list already exists in the work-order projection; the repair dialog needs it keyed by machine rather than only the resume plan (`machine-dossier.ts:599-630`).
- A lay-up applicability field (`layUpApplies`, cost per machine) is needed so the UI can say "does not apply" instead of hiding.

## Accessibility

- Condition is a percent plus a bar plus a word, never colour alone; the gauge's accessible name is "82% condition, Worn", matching the visible text.
- Hours and money carry units and tabular figures; slot counts are integers in text.
- Fleet rows are a list with one action menu each; the repair dialog focuses the quote summary first, Escape closes with a discard guard when nothing is committed, and focus returns to the machine's row.
- At 360 px the repair card stacks quote, downtime and paused orders with no horizontal overflow; row action chips and confirm buttons are 44 px.
- Axe reports no serious or critical issues with the repair dialog open.
- Reduced motion: the condition bar snaps, with no shake on breakdown.

## Player mental model and learnability

- **Prerequisites:** the player knows machines do work and need upkeep.
- **Likely misconception:** buying a machine means permanent extra capacity. The Fleet card must show condition-linked slots from the start.
- **First success:** a breakdown that visibly tightens the day, then a repair that restores it.
- **Teaching order:** condition bar -> slots follow condition -> breakdown -> repair quote and delay -> preventive service.
- **Safe practice:** Practice mode with a cheap machine and a seeded breakdown, so the cost is a lesson.

## Usability risks

- **Purchase count is mistaken for capacity** - prevention: the Capacity card counts serviceable machines only and names the exclusions; recovery: the contributor list.
- **A breakdown looks like a display glitch** - prevention: the Fleet row says Grounded and the paused orders are listed; recovery: the repair action.
- **Repair delay is invisible** - prevention: downtime days and the return date are on the receipt; recovery: the Capacity card shows the pending slot.
- **Trust risk: the repair quote differs from the ledger** - prevention: the receipt cites the same quote and ledger line; recovery: open the ledger entry.
- **A grounded machine is still counted in the Capacity card** - prevention: slots come only from serviceable machines and the contributor list names exclusions; recovery: the grounded row links to the repair card.
- **A backordered part shows a return date that slips silently** - prevention: the part delay and return day are printed together with the word "backorder"; recovery: an alternative machine suggestion and a re-quote when the part arrives.

## Emotional experience and pacing

- **Before:** confidence in a new fleet, with a little attachment to each machine.
- **During:** the friction of a breakdown and the problem-solving of the repair.
- **After:** relief and a better plan - service before failure next time.
- **Peak and ending:** the peak is the machine returning to work and its orders resuming; the ending is a fleet summary with condition, spend and uptime. Remove the feeling that machines are cosmetic.

## Juice and feedback moments

- **Wear tick** (level 1): the condition bar drops a notch with the hours delta beside it; reduced motion: instant; sound: none.
- **Breakdown** (level 2): the machine row turns Grounded with a paused-order count and a repair chip; reduced motion: static; sound: one low note, opt-in.
- **Repair complete** (level 2): the slot returns to the Capacity card and the paused orders resume one by one; reduced motion: instant resume list; sound: engine start, opt-in.
- **Season fleet recap** (level 3): condition, spend and uptime stamped side by side; reduced motion: static; sound: quiet chime, opt-in.

## Open questions

- Should breakdowns be fully random, or should the player's maintenance history change the odds visibly?
- Is preventive service worth teaching before the first breakdown, or is the breakdown the better teacher?
- How much of the parts-delay model should be shown - days only, or a backorder story?

## Acceptance criteria

- [ ] A student can repair a machine without reading JSON or a tool name.
- [ ] A grounded machine provides zero dispatch slots, and the Capacity card explains why.
- [ ] Condition loss from real work is visible per machine per phase, not only in a total.
- [ ] A repair posts its quoted cost and withholds the slot for the modelled downtime; both are shown before confirm.
- [ ] Lay-up notice and cost either appear when applicable or are explicitly marked as not applying to this season.
- [ ] The Capacity card's slot count matches what the scheduler dispatches in the same phase, and its contributor list reconciles to it.
- [ ] Every wear, breakdown, lay-up and repair event links to a ledger line.
- [ ] The repair review shows quote, downtime, return day, slots lost and paused orders before confirm, and ends in an in-dialog receipt.
- [ ] Condition is a percent plus word plus bar; hours, money and slots carry units and tabular figures; no value is missing-as-zero.
- [ ] At 360 px the repair card stacks without overflow, targets are 44 px, and axe is clean for serious/critical issues with the dialog open.
- [ ] A test names the capacity binding: a grounded machine yields zero dispatch slots and the Capacity card explains it, and a repair withholds the slot until the return day.

## Core dependencies (out of scope)

- Wear curves, breakdown hazard, grounding thresholds, repair quotes and parts delay are engine-owned; the UI displays them.
- Capacity counting of the serviceable fleet is engine-owned (`scheduler/capacity.ts:391-400`); the UI never recomputes slots.
- Ledger posting for maintenance is the engine's authority; receipts mirror it.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
