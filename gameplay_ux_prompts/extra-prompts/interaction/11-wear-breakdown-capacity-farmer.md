# Machines age, slots follow - gameplay UX prompt

> Adapted from `prompts/extra-prompts/interaction/11-wear-breakdown-capacity-farmer.md`. Focus: wear, breakdown, lay-up and repair delay must rebind dispatch capacity and post real costs, not just change a machine's purchase count.

## Player fantasy

Your fleet is your farm's muscle, and you want to feel it working and tiring: hours add up, condition falls, a machine breaks and the day gets tighter, a repair brings it back. You want the maintenance story to be legible - what is worn, what is down, what it will cost - so the decision to repair or push on is yours, not a mystery.

## Goals

- **Capacity follows condition:** a machine's usable slots fall with wear and disappear when it is grounded, not just a status flag.
- **Breakdowns are real:** a breakdown removes a slot, pauses its orders and shows what resumes on repair.
- **Lay-up is checked:** seasonal lay-up notices and their costs appear where they are supposed to, or the UI says they do not apply in this season.
- **Repair costs and delays matter:** the quote posts to the ledger and the parts delay binds the slot for the modelled downtime.
- **Finance is traceable:** wear, breakdown, lay-up and repair each link to a ledger line.
- **Fleet overview first:** condition, hours, service state and derived slots in one place before any purchase.

## Where it appears

- **Guided Farm:** the **Fleet** card on the Machinery desk (per-machine condition, hours, service badge, slots); the repair card with quote and downtime; the Capacity card cross-link; the journal.
- **Manual:** `get_machinery_status`, `get_action_capacity`, `buy_machine`, `repair_machine`, `manage_shop`, `end_phase` forms.
- **AI cockpit:** each maintenance call with condition before/after, slot delta and the ledger posting.

## Core loop

1. **Notice** the Fleet card: "Tractor: 82% condition, 640 h, 1 slot - baler: grounded, 0 slots".
2. **Choose** a machine and read its options: keep working, service, or repair with quote and downtime.
3. **Confirm** a repair after seeing the price, the days out and the orders that will pause.
4. **See** the condition rise, the slot return after downtime, and the ledger posting on the receipt.
5. **Plan** the next week by comparing worn machines with their quotes and the work still queued.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the fleet | Machinery desk | - | Condition, hours, service state, slots |
| Read capacity | Capacity card | Phase | Slots from serviceable machines only |
| Buy a machine | Shop > Machinery | Model | Slot once delivered and serviceable |
| Service a machine | Fleet card > Service | Machine | Condition restored, cost posted |
| Repair a machine | Repair card | Machine | Quote posted, downtime starts |
| End a phase | Season controls | - | Wear applied, condition updated |

- The machine in the repair card is a picker from the fleet list showing condition and service state, and the repair confirm is a plain button after the quote - no machine id is ever typed, and the quote amount is read-only with its currency unit.
- The repair card defaults to the machine the player tapped (target preselected) and prints the quote, the downtime days, the return day and the slots lost as labelled fields before the confirm.

## Screens and panels

- **Fleet card:** one row per machine - name, condition bar with percent, engine hours, service badge (OK, Service soon, Grounded), slots provided, and a next-action chip.
- **Repair card:** machine, problem, quote, parts delay days, orders that pause (list), a resume-on-repair note, and a Confirm repair button.
- **Capacity cross-link:** the Capacity card's contributor list marks grounded machines in grey with "no slots - in repair until day 52".
- **Ledger strip:** each wear, breakdown, lay-up and repair event with its amount and a link to the ledger entry.
- **Empty state:** "No machines yet. Buy or lease equipment to see wear and capacity."

## Feedback and consequences

- **Before commitment:** the repair preview names the quote, the downtime, the slots lost until then, and the orders affected.
- **After commitment:** a receipt "Repair started: $2,400 quoted, slot back on day 52" and a journal line.
- **Wear:** each phase's wear appears as a small condition delta on the machine row; no silent drop.
- **Lay-up:** in a freezing season, the lay-up notice and its cost appear; in a standard season, the card says "Lay-up does not apply in this season" instead of hiding it.
- **Never hide:** that a machine counts zero slots while grounded, or that a part is on backorder.

- **In-dialog receipt:** the repair dialog ends on a receipt - quote posted, downtime days, slot returns on day N, orders that will resume - and a "View paused orders" action; a service ends on a receipt with the condition before -> after and the cost line.
- **The deal is visible before commitment:** the review step is one block: condition now, quote, downtime, return day, slots lost until then, and the paused orders listed, so the player weighs repair against waiting before confirming.

## Progression and unlocks

- **New player:** one machine and the condition bar; the lesson is "machines tire".
- **Early:** first breakdown and repair, with the paused-order list.
- **Mid:** service scheduling and the cost comparison between repairing and replacing.
- **Later:** fleet-wide planning across several machines, and a season comparison of reactive repairs versus preventive service.
- Rows gain columns (hours, service badge, slots) as the student learns them.

## Failure and recovery

- "This machine is grounded. Its orders are paused and will resume after repair." -> the repair card and the paused list.
- "Not enough cash for this repair quote." -> financing options or a cheaper service action.
- "Parts are delayed 6 days. The slot stays out of service until day 58." -> an alternative machine suggestion.
- "Lay-up cost posted for the freezing season." -> the ledger line and the machine's seasonal status.
- Every refusal keeps the fleet state visible and unchanged.

## Workers and automation

- The shop crew and mechanics appear in the repair card as the hands assigned; if none are free, the card says when one will be.
- Preventive maintenance rules (if enabled) are shown as automation chips per machine with their trigger condition.
- Paused orders are listed with their preferred operator, so the player knows who is waiting.

## Accessibility and comfort

- Condition is a percent plus a bar plus a word (Good, Worn, Critical, Grounded), never color alone.
- Hours and money carry units and tabular figures; slot counts are integers in text.
- Keyboard: fleet rows are focusable with actions; the repair confirm is preceded by the full quote in a reading order that a screen reader announces first.
- Reduced motion: the condition bar snaps; no shake on breakdown.
- Plain jargon: "grounded" is explained as "out of service until repaired".

- Keyboard path: fleet rows are a list with one action menu each, the repair dialog focuses the quote summary first, Escape closes with a discard guard when nothing is committed, and focus returns to the machine's row.
- 360 px: the repair card stacks quote, downtime and paused orders with no horizontal overflow; row action chips and confirm buttons are 44 px; axe is clean for serious/critical issues with the repair dialog open; the condition bar's accessible name is "82% condition, Worn", matching its visible text.

- Quantity and cost fields in the shop purchase carry bounds (head or unit count >= 1, price in the farm's currency), and the condition bar never relies on its color to say Grounded.

## Player mental model and learnability

- **Prerequisites:** the student knows machines do work and need upkeep.
- **Likely misconception:** buying a machine means permanent extra capacity. The Fleet card must show condition-linked slots from the start.
- **First success:** a breakdown that visibly tightens the day, then a repair that restores it.
- **Teaching order:** condition bar -> slots follow condition -> breakdown -> repair quote and delay -> preventive service.
- **Safe practice:** Practice mode with a cheap machine and a seeded breakdown, so the cost is a lesson.

## Usability risks

- **Purchase count is mistaken for capacity** - prevention: the Capacity card counts serviceable machines only and names the exclusions; recovery: the contributor list.
- **A breakdown looks like a display glitch** - prevention: the Fleet row says Grounded and the paused orders are listed; recovery: the repair action.
- **Repair delay is invisible** - prevention: downtime days and the return date are on the receipt; recovery: the capacity card shows the pending slot.
- **Trust risk: the repair quote differs from the ledger** - prevention: the receipt cites the same quote and ledger line; recovery: open the ledger entry.

- **A grounded machine is still counted in the Capacity card** - prevention: slots are counted only from serviceable machines and the contributor list names exclusions; recovery: the grounded row links to the repair card.
- **A machine with a backordered part shows a return date that slips silently** - prevention: the part delay and the return day are printed together and the card says "backorder" in words; recovery: an alternative machine suggestion and a re-quote when the part arrives.

## Emotional experience and pacing

- **Before:** confidence in a new fleet, with a little attachment to each machine.
- **During:** the friction of a breakdown and the problem-solving of repair.
- **After:** relief and a better plan - service before failure next time.
- **Peak and ending:** the peak is the machine returning to work and its orders resuming; the ending is a fleet summary with condition, spend and uptime. Remove the feeling that machines are cosmetic.

## Juice and feedback moments

- **Wear tick** (level 1): the condition bar drops a notch with the hours delta beside it; reduced motion: instant; sound: none.
- **Breakdown** (level 2): the machine row turns to Grounded with a paused-orders count and a repair chip; reduced motion: static; sound: one low note, opt-in.
- **Repair complete** (level 2): the slot returns to the Capacity card and the paused orders resume one by one; reduced motion: instant resume list; sound: engine start, opt-in.
- **Season fleet recap** (level 3): condition, spend and uptime stamped side by side; reduced motion: static; sound: quiet chime, opt-in.

## Open questions

- Should breakdowns be fully random, or should the player's maintenance history change the odds visibly?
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
- [ ] The repair review shows quote, downtime, return day, slots lost and paused orders before confirm, and ends in an in-dialog receipt.
- [ ] Condition is a percent plus word plus bar; hours, money and slots carry units and tabular figures; no value is missing-as-zero.
- [ ] At 360 px the repair card stacks without overflow, targets are 44 px, and axe is clean for serious/critical issues with the dialog open.
- [ ] A test names the capacity binding: a grounded machine yields zero dispatch slots and the Capacity card explains it, and a repair withholds the slot until the return day.

## Core dependencies (out of scope)

- Wear curves, breakdown hazard, grounding thresholds, repair quotes and parts delay are engine-owned; the UI displays them.
- Capacity counting of the serviceable fleet is engine-owned; the UI never recomputes slots.
- Ledger posting for maintenance is the engine's authority; receipts mirror it.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
