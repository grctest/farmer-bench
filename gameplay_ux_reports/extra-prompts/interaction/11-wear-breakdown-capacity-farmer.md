# Wear breakdown capacity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/11-wear-breakdown-capacity-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The fleet is real and richly projected: each machine carries condition, engine hours, service-due, out-of-service, repair days, vendor, parts status and lay-up flags (`src/_elysia/app/src/protocol.ts:3450-3504`), and the Equipment desk renders condition bars, Laid up / Repair Nd badges, fleet averages, a service marker and a repair quote with parts, labour, total and downtime (`src/_astro/src/components/game/equipment-desk.tsx:112-119, 256-284, 326-338, 761-775, 1404-1478, 1610-1646`). What the prompt asks for is the consequence story: no per-phase wear delta on the machine row, no dispatch slots derived from condition or shown in the Capacity card, no paused-orders list on the repair card, no lay-up-applicability word for a standard season, no ledger links for wear/breakdown/repair and no receipt naming the return day and resumed orders. A player can see a machine is worn; they cannot see the day tighten and then relax.

## What the prompt asks for

- **Capacity follows condition:** usable slots fall with wear and disappear when grounded.
- **Breakdowns are real:** a breakdown removes a slot, pauses its orders and shows what resumes on repair.
- **Lay-up is checked:** seasonal notices and costs appear where applicable, or the UI says they do not apply.
- **Repair costs and delays matter:** the quote posts to the ledger and the parts delay binds the slot for the downtime.
- **Finance traceable:** wear, breakdown, lay-up and repair each link to a ledger line.
- **Fleet overview first:** condition, hours, service state and derived slots in one place.
- **Surfaces:** Fleet card, repair card, Capacity cross-link, ledger strip, journal, in-dialog receipt.
- **Feedback:** repair preview names quote, downtime, slots lost and paused orders; receipt names the return day.
- **Accessibility:** condition as percent + bar + word, tabular hours/money/slots, 360 px stacked repair card, 44 px confirm.
- **Progression:** one machine -> breakdown -> repair -> preventive service -> fleet-wide planning.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" = what the agent can call or read through tools and `TurnContext`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-machine condition, hours, service state | yes | partial | partial | Machine records and detail section (`src/_elysia/app/src/protocol.ts:3450-3474`; `src/_astro/src/components/game/equipment-desk.tsx:1404-1478`); service marker (`:1610-1646`) |
| Condition as percent + bar + word | partial | no | no | `conditionTone` maps value to success/warning/danger colours and the bar prints a percent (`src/_astro/src/components/game/equipment-desk.tsx:119, 256-284`); no Good/Worn/Critical/Grounded word |
| Slots derived from condition | no | no | no | `CapacityView` has machine slots only (`src/_elysia/app/src/protocol.ts:4348-4355`); the desk's "slots" block is not tied to condition (`src/_astro/src/components/game/equipment-desk.tsx:2063-2079`) |
| Grounded machine gives zero slots in Capacity card | no | no | no | Capacity pips are anonymous (`src/_astro/src/components/game/work-orders-desk.tsx:184-196`); grounded machines are not listed as exclusions |
| Per-phase wear delta on machine row | no | no | no | No delta is published; the desk shows one condition value (`src/_astro/src/components/game/equipment-desk.tsx:279-284`) |
| Repair quote with parts, labour, total and downtime | yes | partial | partial | `repairQuote` feeds a FieldList with all four amounts (`src/_astro/src/components/game/equipment-desk.tsx:40, 559-565, 761-775`) |
| Paused orders listed on the repair card | no | no | no | The repair card is a detail panel, not a dialog with a paused list (`src/_astro/src/components/game/equipment-desk.tsx:1752-1757`) |
| Lay-up notice and cost / explicit not-applicable | partial | no | no | Laid-up count and winter burst estimate are shown (`src/_astro/src/components/game/equipment-desk.tsx:1104-1112, 1186`), but no "does not apply this season" line |
| Backorder / parts status shown in words | partial | no | partial | `partsStatus` is published (`src/_elysia/app/src/protocol.ts:3483`), not rendered beside the quote |
| Ledger line for wear, breakdown, lay-up, repair | no | no | no | No maintenance ledger link in the desk; ledger strip concept is absent |
| In-dialog receipt with return day and resume | no | no | no | Generic ToolReceipt stage (`src/_astro/src/components/game/action-dialog.tsx:1043-1090`); machine wizard opens a form rather than a receipt (`src/_astro/src/components/game/machine-care-wizard.tsx:61-81`) |
| Machine picker with condition and no typed id | yes | partial | partial | `machineChoices` renders name and condition (`src/_astro/src/components/game/machine-care-wizard.tsx:30-41, 102-124`) |
| Bounded purchase quantity / cost fields | partial | partial | no | Generic `head`/`headCount` and `condition` bounds exist (`src/_astro/src/game/action-fields.ts:847-849, 617`); no repair-cost bound |
| 360 px stacked repair card and 44 px confirm | no | no | no | Repair detail uses a wide FieldList (`equipment-desk.tsx:1752-1757`); confirm is generic |

## Gaps

- **[Critical] Condition does not drive visible capacity.** `ConditionView`/`MachineView` publishes condition and out-of-service (`protocol.ts:3462, 3472`), but `CapacityView` publishes only aggregate slot counts (`protocol.ts:4348-4355`) and the pips are anonymous (`work-orders-desk.tsx:184-196`). A grounded machine cannot be seen as "zero slots - in repair until day N".
- **[Critical] No repair receipt with return day.** The quote is visible (`equipment-desk.tsx:761-775`) but the wizard opens a form with "Review the engine cost preview before confirming" (`machine-care-wizard.tsx:73-81`) and the receipt is generic (`action-dialog.tsx:1043-1090`). Nothing persists quote, downtime, return day and resumed orders.
- **[High] No paused-orders list.** The repair detail says "No repair quote reported for this machine" or shows a FieldList (`equipment-desk.tsx:1752-1757`); no list of orders that pause and resume exists.
- **[High] No per-phase wear delta.** Condition is a single value (`equipment-desk.tsx:279-284`). The prompt needs a small delta on each row per phase, with no silent drop.
- **[High] No ledger links.** Wear, breakdown, lay-up and repair each require a ledger line; none is projected for maintenance.
- **[Medium] Lay-up applicability is ambiguous.** Laid-up machines are counted (`equipment-desk.tsx:1104-1112`), but a standard season is not explicitly told "Lay-up does not apply in this season".
- **[Medium] Condition lacks a word.** `conditionTone` returns only a colour tone (`equipment-desk.tsx:119`), so a colour-blind or low-vision player cannot read Good/Worn/Critical/Grounded.
- **[Medium] Backorder is a field, not a story.** `partsStatus` exists (`protocol.ts:3483`) but is not printed with the return day or an alternative-machine suggestion.

## Proposed UX

- **Fleet card with condition-linked slots.** Keep the machine rows (`equipment-desk.tsx:256-284`) and add a word beside the bar (Good, Worn, Critical, Grounded), the engine hours and the slots the unit currently provides. A grounded row reads "0 slots - out of service until day 52". No slot is recomputed locally.
- **Capacity cross-link.** In the Capacity card's contributor area, list grounded and laid-up machines greyed with the reason and a link to the repair card. Reuse the machine reasons already in the view (`protocol.ts:3472-3484`).
- **Repair dialog with review and receipt.** Replace the thin machine wizard flow (`machine-care-wizard.tsx:61-81`) with a repair dialog: machine picker with condition preselected, then a review block showing condition now, quote, downtime days, return day, slots lost until then and the paused orders list. The receipt stage (`action-dialog.tsx:1043-1090`) repeats it and offers "View paused orders".
- **Per-phase wear line.** Add a small delta and hours value to each machine row after a phase, from engine values, with a link to the ledger line.
- **Lay-up applicability.** In a freezing season show the notice and cost; otherwise print "Lay-up does not apply in this season" rather than hiding it.
- **Backorder story.** Print the part delay and return day together with the word "backorder", plus an alternative machine suggestion when one is available.
- **Ledger strip.** One line per wear/breakdown/lay-up/repair event with amount and a link to the ledger entry; the season recap can reuse it for the fleet summary.
- **Empty state and copy.** "No machines yet. Buy or lease equipment to see wear and capacity."; "grounded" is explained as "out of service until repaired".

## Data and server needs

- Keep `MachineView` (`protocol.ts:3450-3504`) as the authoritative source; add `slotsProvidedNow`, `wearDeltaLastPhase`, `conditionWord`, `resumeDay` and `pausedOrderIds[]`.
- The repair preview needs `quoteCents`, `partsCents`, `labourCents`, `downtimeDays`, `returnDay`, `partsStatus` and `pausedOrderIds[]` on `PreviewResult`; the quote fields already exist in the desk (`equipment-desk.tsx:761-775`) but not in the dialog contract.
- The receipt needs the same fields plus `ledgerLineId` in settled details; `receiptLinesFromDetails` currently reads only top-level primitives (`action-dialog.tsx:984-1012`).
- Lay-up applicability is seasonal and engine-owned; the UI must not guess a season from the calendar.
- A `ConditionWord` should be derived from engine-published bands, not from a client colour tone (`equipment-desk.tsx:119`).
- Redaction: machine and ledger ids are internal; show machine name, condition word and a short copyable reference.

## Accessibility

- Condition is a percent + bar + word, never colour alone; today `conditionTone` is colour-only (`equipment-desk.tsx:119, 283-284`).
- Hours, money and slots carry units and `tabular-nums`; the desk already uses tabular figures (`equipment-desk.tsx:326-338`).
- Keyboard: fleet rows are a list with one action menu each; the repair dialog focuses the quote summary first, Escape closes with a discard guard when nothing is committed, and focus returns to the machine row. The machine wizard currently picks the first machine and opens a form (`machine-care-wizard.tsx:30-32, 61-81`).
- Reduced motion: the condition bar snaps, no shake on breakdown; juice stays at level 1-2 in Guided Farm and below (`src/_astro/src/game/juice.ts:6-16`).
- Plain copy: "grounded" is explained as "out of service until repaired"; "rebind" never appears.
- At 360 px the repair card stacks quote, downtime and paused orders with no horizontal overflow; row chips and confirm are 44 px targets. Axe cleanliness with the repair dialog open is `unverified static` until run.
- The condition bar's accessible name repeats its visible text: "82% condition, Worn".

## Player mental model and learnability

- **Prerequisites:** the student knows machines do work and need upkeep; the condition bar teaches the first idea (`equipment-desk.tsx:279-284`).
- **Likely misconception:** buying a machine means permanent extra capacity. The Fleet card showing condition-linked slots from the start is the correction; today slots are anonymous (`work-orders-desk.tsx:184-196`).
- **First success:** a breakdown that visibly tightens the day, then a repair that restores it - currently not observable as a slot change.
- **Teaching order:** condition bar -> slots follow condition -> breakdown -> repair quote and delay -> preventive service.
- **Safe practice:** the practice flag at session start (`src/_astro/src/islands/PlayScreen.tsx:501-507`) can host a cheap machine and a seeded breakdown.

## Usability risks

- **Purchase count mistaken for capacity** - prevention: count only serviceable machines and name exclusions; recovery: contributor list. Today capacity is an anonymous count (`work-orders-desk.tsx:184-196`).
- **A breakdown looks like a display glitch** - prevention: Grounded word and paused orders listed; recovery: repair action. Today the row is a colour-toned bar (`equipment-desk.tsx:283-284`).
- **Repair delay is invisible** - prevention: downtime days and return date on the receipt; recovery: capacity shows a pending slot. Today the quote has downtime (`equipment-desk.tsx:774-775`) but the receipt does not.
- **Trust risk: the repair quote differs from the ledger** - prevention: receipt cites the same quote and ledger line; recovery: open the ledger entry. No ledger link exists.
- **A backordered part slips silently** - prevention: print part delay and return day together with "backorder"; recovery: alternative machine suggestion. `partsStatus` is published but not shown (`protocol.ts:3483`).
- **Lay-up assumed to apply every season** - prevention: explicit not-applicable line; recovery: a link to the season's rules.

## Emotional experience and pacing

- **Before:** confidence in a new fleet, with attachment to each machine; the Fleet card makes condition visible.
- **During:** the friction of a breakdown and the problem-solving of repair; the review step stays at level 1 (`juice.ts:6-16`).
- **After:** relief and a better plan - service before failure next time.
- **Peak and ending:** the peak is the machine returning to work and its orders resuming; the ending is a fleet recap with condition, spend and uptime. Remove the feeling that machines are cosmetic.
- **Today:** the one satisfying beat available is the repair quote's presence; the slot return is not shown.

## Juice and feedback moments

- **Wear tick** (level 1): the condition bar drops a notch with the hours delta beside it; reduced motion: instant; sound: none.
- **Breakdown** (level 2): the row turns to Grounded with a paused-orders count and a repair chip; reduced motion: static; sound: one low note, opt-in.
- **Repair complete** (level 2): the slot returns to the Capacity card and paused orders resume one by one; reduced motion: instant resume list; sound: engine start, opt-in.
- **Season fleet recap** (level 3): condition, spend and uptime stamped side by side; reduced motion: static; sound: quiet chime, opt-in. Manual/AI cap this at 1-0 (`juice.ts:6-16`).

## Open questions

- Should breakdowns be fully random, or should maintenance history change the odds visibly? The engine owns hazard (`protocol.ts:3463-3465` publishes hours and service due, not odds).
- Is preventive service worth teaching before the first breakdown, or is the breakdown the better teacher? The service marker exists (`equipment-desk.tsx:1610-1646`).
- How much of the parts-delay model should be shown - days only or a backorder story (`protocol.ts:3483`)?
- Does a condition word improve comprehension enough to justify another badge beside the bar (`equipment-desk.tsx:283-284`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Partial** - machine names are shown, ids appear in detail rows.
- [ ] Every expensive or irreversible action has a preview and confirmation. **Partial** - the quote is visible (`equipment-desk.tsx:761-775`), the wizard opens a generic form (`machine-care-wizard.tsx:61-81`).
- [ ] The result is visible in the journal/inbox and inspectable. **Unmet** - no maintenance receipt or journal line.
- [ ] A grounded machine provides zero slots and the Capacity card explains why. **Unmet** - capacity is anonymous (`work-orders-desk.tsx:184-196`).
- [ ] Condition loss per machine per phase is visible. **Unmet** - one condition value only (`equipment-desk.tsx:279-284`).
- [ ] A repair posts its quoted cost and withholds the slot for the downtime, both shown before confirm. **Unmet on the surface** - quote exists, slot and return day do not.
- [ ] Lay-up applies or is explicitly marked not applying. **Unmet** - only laid-up count and winter burst (`equipment-desk.tsx:1104-1112`).
- [ ] The Capacity card's slots match what the scheduler dispatches. **Unmet on the surface** - no reconciliation.
- [ ] Every wear, breakdown, lay-up and repair event links to a ledger line. **Unmet** - no ledger links.
- [ ] The repair review shows quote, downtime, return day, slots lost and paused orders, and ends in an in-dialog receipt. **Unmet** - generic receipt (`action-dialog.tsx:1043-1090`).
- [ ] Condition is percent + word + bar; hours, money and slots carry units. **Unmet** - colour-only tone (`equipment-desk.tsx:119`).
- [ ] At 360 px the repair card stacks without overflow and targets are 44 px. **Unmet** - wide FieldList (`equipment-desk.tsx:1752-1757`).
- [ ] A test would fail if a grounded machine yielded dispatch slots. **Unmet on the client** - no joined view to assert against.

## Core dependencies (out of scope)

- Wear curves, breakdown hazard, grounding thresholds, repair quotes and parts delay are engine-owned; the UI displays them (`protocol.ts:3450-3504`).
- Capacity counting of the serviceable fleet is engine-owned; the UI never recomputes slots (`protocol.ts:4348-4355`).
- Ledger posting for maintenance is engine authority; receipts mirror it.
- `slotsProvidedNow`, `wearDeltaLastPhase`, `pausedOrderIds` and `returnDay` must be published before the Fleet card and repair receipt can be honest.
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
