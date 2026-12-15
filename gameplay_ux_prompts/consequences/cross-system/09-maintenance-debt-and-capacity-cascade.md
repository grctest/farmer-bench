# Maintenance debt and capacity cascade - gameplay UX prompt

> Adapted from `prompts/consequences/cross-system/09-maintenance-debt-and-capacity-cascade.md`. Focus: how a player feels a fleet wearing down, a repair worth paying for and a stalled work order coming back to life.

## Player fantasy

You want to be the owner who knows the fleet: which tractor is due, which implement is gating the planter, which repair is worth it and which machine should be sold. The fantasy is competence under pressure - a breakdown in a peak window, a parts delay, a repair that restores just enough - and the quiet satisfaction of watching a paused order resume.

## Goals

- **Fleet truth at a glance:** condition, engine hours, distance, service due, calibration, fuel and breakdown risk per machine.
- **Capacity is real:** a down machine removes a real slot, and the panel shows which orders starve because of it.
- **Repair is priced:** shop and dealer quotes show parts, labour, downtime and the condition gain.
- **Repair is not renewal:** residual wear and history remain after the repair, and the sale value reflects them.
- **Debt is bounded:** deferred-upkeep accrual posts under its yearly cap and survives the boundary.
- **Replacement is a decision:** repair versus replace uses the engine's own values, not a caller's claim.
- **Exactly once:** a repeated repair or scheduler completion does not double-charge or double-heal.

## Where it appears

- **Guided Farm:** the Equipment desk fleet list, the machine care wizard, the parts and shop card, the work-order queue, the capacity panel and the Finance desk upkeep marker.
- **Manual:** the machinery, shop and maintenance tool groups with machine pickers - brief.
- **AI cockpit:** the repair and scheduler calls, their quotes, and the rejected codes - brief.

## Core loop

1. **Notice** a machine card turning amber, a paused order or a debt marker.
2. **Choose** between service, calibration, shop repair, dealer repair, contractor hire, lay-up or replacement.
3. **Confirm** with the quote, the downtime and the expected condition gain.
4. **See** the machine return, the order resume or stay paused, and the receipt.
5. **Review** whether the repair was worth it against the sale or replacement value.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Schedule maintenance | Machine card | Machine, day | Resets the service clock when the work runs |
| Calibrate | Machine card | Kind | Clears the calibration overdue flag |
| Repair in shop | Shop card | Machine, job | Posts parts, labour and downtime; bounded gain |
| Repair at dealer | Shop card | Machine | Faster but dearer; same residual rules |
| Order parts | Parts card | Part, quantity | Starts the parts delay |
| Hire contractor | Order card | Order | Moves the work off the farm's capacity at a price |
| Lay up for winter | Machine card | Machine | Reduces cold-exposure loss |
| Sell or auction | Auction card | Machine | State-derived quote and settlement |
| Replace machine | Shop | Machine | Ends the old asset's history visibly |
| Compare repair quotes | Repair quote | Machine, shop or dealer | Shows both quotes with the same residual rules, the downtime difference and the condition after each |
| Order part | Parts card | Part picker limited to the open job, quantity bounded to what the job needs | Shows the back-order days and the orders that will wait before confirm |

## Screens and panels

- **Fleet list:** machine, type, condition, hours, service state, grounded flag and the orders it gates.
- **Machine card:** condition bar, engine hours and distance to service, calibration chips, fuel reserve, hazard band and history.
- **Repair quote card:** shop versus dealer with parts, labour, downtime, expected gain and net NAV effect.
- **Parts card:** ordered parts, back-order days and the jobs waiting on them.
- **Work-order queue:** each order with its blocker (machine, operator, parts, weather) and its window countdown.
- **Capacity panel:** crew, machine and truck slots, which are unavailable and which enterprise is starving.
- **Auction card:** condition, history, quote, lien state and net after fees.
- **Upkeep debt card:** weeks accrued, posted amount, the yearly cap and the carryover marker.
- **Empty state:** "No machines yet. Buy a tractor and an implement from the Shop to start a fleet."

## Feedback and consequences

- **Before commitment:** quote, parts delay, downtime, expected condition gain and whether the order can still make its window.
- **After commitment:** the receipt, the new condition (not full), the order state and the journal line.
- **Never hide:** residual wear, a missed window, a debt accrual, a lien or a capacity slot that is still gone.
- **Compare honestly:** shop and dealer quotes are side by side with the same residual rules.
- **Duplicate attempts:** "This repair job is already complete. The second completion has no effect."
- **Unavailable numbers:** a machine with no published resale value shows "no quote" rather than a guess.
- **The deal before you commit:** the repair dialog shows condition before, the quote (parts, labour, downtime), the expected condition after and the residual that will still price at resale, with shop and dealer side by side.
- **Receipt in the dialog:** the repair receipt shows the posted lines against the frozen quote, the settled condition (not full), whether the order resumed or stayed paused, and "Do another machine"; it stays until dismissed.

## Progression and unlocks

- **New player:** one tractor and one implement, with service taught before the first breakdown.
- **Mid game:** a fleet, a parts delay and two enterprises competing for one slot.
- **Later:** the repair-or-replace decision, auction and collateral, and a deferred-upkeep debt.
- **Mastery:** the player budgets maintenance as a cost of the season rather than a surprise.

## Failure and recovery

- "Service is overdue by 40 hours. Breakdown risk rises with every hour." -> Book service.
- "The tractor and the planter are both gated. The order is paused." -> Repair the machine that blocks it.
- "Parts are back-ordered for 3 days. The queue is starving." -> Hire a contractor or switch the order.
- "Condition is 62% after repair. The residual wear will show at resale." -> Decide repair or replace.
- "Deferred upkeep posts weekly and is capped for the year." -> Pay it down or accept the marker.
- "The machine is pledged. Release the lien before the auction." -> Release the lien.
- "The cancelled order is terminal; it will not resume on its own." -> Start a new order in the open window.
- Every message keeps the machine or order selected and names the next valid action.

## Workers and automation

- Operators bind to machines through orders; the card shows the operator, their skill and the shift.
- A missing operator is a named blocker, not a silent pause.
- Scheduled maintenance and auto-resume read the same machine state; automation cannot skip a grounded unit.

## Accessibility and comfort

- Keyboard path: Equipment desk -> machine -> action -> confirm; the fleet keeps a stable order.
- Hazard, grounded and overdue states are icon plus text plus a number, never color alone.
- Units: engine hours, kilometres, litres, percent, dollars; figures are tabular.
- Reduced motion: the condition bar updates as a number; no shaking on a breakdown.
- Plain words for "calibration", "residual", "collateral" and "upkeep" with first-use tooltips.
- At 360 px the fleet list becomes one machine card per row and the quote comparison stacks shop above dealer; no horizontal scroll.
- Service, calibrate and repair are at least 44 px, and axe reports no serious or critical violations with the repair quote and auction preview open.

## Player mental model and learnability

- **Prerequisites:** machines have capacity, need fuel and service, and can break down.
- **Likely misconception:** "A machine works until it breaks, and a repair makes it new." The correction: wear, hours and calibration are a slow budget, and a repair restores only part of the value.
- **First success:** repairing a grounded tractor and watching its paused order go back to queued.
- **Teaching order:** fuel -> service -> calibration -> breakdown -> shop versus dealer -> parts delay -> shared capacity -> replacement -> upkeep debt.
- **Safe practice:** practice mode with one machine, a full tank and a repair quote before any auction.

## Usability risks

- **A capacity is believed that the machine cannot do** - prevention: the governing constraint is shown on the order card; recovery: the refusal names the limit.
- **A repair quote is trusted but the posting differs** - prevention: the quote is shown before and reconciled after; recovery: the receipt is in the journal.
- **A machine is sold while an order needs it** - prevention: the auction preview lists the dependent orders; recovery: cancel the sale before confirm.
- **Trust risk: the repair looks like a full restore** - prevention: the post-repair condition is stated in the quote and on the card; recovery: the history shows the wear.
- **A paused order looks like an idle one** - prevention: the queue row names its blocker (machine, operator, parts, weather) and links to it; recovery: the machine card lists the orders it gates.
- **The yearly upkeep cap is read as the total debt** - prevention: the upkeep card shows accrued, posted, the cap and what carries together; recovery: the finance desk lists each weekly posting.

## Emotional experience and pacing

- **Before:** ownership with a touch of worry about the fleet.
- **During:** focused triage - which breakdown matters most, which repair pays.
- **After:** relief when the order resumes; resolve when a window is lost.
- **Peak and ending:** the peak is the paused order resuming after a repair; the ending is the season's maintenance total and the residual fleet value. Remove the feeling of being nickel-and-dimed by hidden wear.

## Juice and feedback moments

- **Repair completes** (level 2): the condition bar settles on the new value and the paused order chip flips to queued; reduced motion: final values only; sound: one warm mechanical click, opt-in.
- **Breakdown** (level 2): the machine tile shows the down badge and the blocked order; reduced motion: static badge; sound: one low note, opt-in.
- **Order resumes** (level 2): the queue row moves from paused to queued with its new start; reduced motion: instant row change; sound: a short engine catch, opt-in.
- **Auction settlement** (level 3): the ticket counts to the net and the depreciation line dims; reduced motion: final ticket; sound: a quiet gavel, opt-in.

## Open questions

- How much fleet detail is fun before it becomes spreadsheet management?
- Should the player be able to lease instead of buy at the start?
- Is the repair-or-replace lesson clearer on the machine card or at the auction?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every machine shows condition, hours, service state, calibration and fuel.
- [ ] A breakdown pauses the affected order and gates both units with no phantom slot.
- [ ] Repair is once-only and shows its residual condition loss.
- [ ] Deferred-upkeep debt respects its cap and carries across the year boundary.
- [ ] Repair, resale and collateral all read the same condition and history.
- [ ] The capacity panel names which enterprise is starved by a missing slot.
- [ ] Machine and part fields are pickers over the fleet and the open job; no machine or part id is typed.
- [ ] The repair quote shows condition before and after, parts, labour, downtime and net NAV effect for shop and dealer on one card.
- [ ] The receipt reconciles to the quote or shows the delta with its record id, and the order's resumed or paused state is on it.
- [ ] The upkeep amount is bounded by the yearly cap and the card states what carries into next year.
- [ ] The fleet list and quote card fit 360 px without horizontal overflow; axe reports no serious or critical violations.

## Core dependencies (out of scope)

- Wear, breakdown hazard, service intervals and cold-exposure loss are engine models.
- Parts delays, repair downtime and quotes are engine and catalog truth.
- Crew, machine and truck capacity are scheduler truth; the panel displays them.
- Resale, auction, collateral and lien rules are engine systems; settlement and NAV are engine postings.
