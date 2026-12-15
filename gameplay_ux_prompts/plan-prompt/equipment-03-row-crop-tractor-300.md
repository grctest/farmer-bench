# Row-crop tractor (300 hp) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-03-row-crop-tractor-300.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

This is the big iron: the tractor you plan a whole season around. The fantasy is ambition - a 300-hp machine pulling the largest implements - and the tension is that it is not in your shed and takes 21 days to arrive. Order too late and you watch your window close. Order right and the farm feels unstoppable.

## Goals

- Make the 21-day lead the central planning constraint, visible from the Shop to the field.
- Show what T3 power unlocks and why the biggest implements need it.
- Teach the cost of scale: 26 L/h burn, 500 L tank, high-value wear and repair.
- Make the acquisition decision (new vs used vs lease) a real tradeoff.
- Keep a $160,000-class asset's NAV, resale and service history legible.

## Where it appears

- **Guided Farm:** a Machinery Shop card ("Row-crop tractor - 300 hp", "Special order - 21 days"), a Holdings "On order" card, and a "Big tractor" milestone checklist.
- **Manual:** machinery list, machine detail, work-order binding, calibration, refuel, repair and auction.
- **AI cockpit:** the model's early order, configuration and maintenance decisions, with the delivery date and cash impact.

## Core loop

1. **Notice:** the Shop card shows T3, the implement ceiling, and the 21-day lead in bold.
2. **Choose:** buy new, used or lease, and pick the order date against your planting window.
3. **Confirm:** total cost, delivery date, condition, and what it will be doing on arrival.
4. **See:** the on-order card counts down; the tractor arrives with fuel, hours and service needs.
5. **Next:** pair it with the largest implement, run the high-capacity plan, and maintain the asset.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Order new / used / lease | Shop card | Option, confirm | 21-day delivery clock starts |
| Cancel or change order | On-order card | Terms | Deposit handling explained |
| Attach implement | Machine card | Implement | Bound T3 configuration |
| Run high-capacity plan | Work order | Field, plan | Large acreage outcome |
| Refuel | Machine card | Litres | 500 L tank filled |
| Calibrate | Calibration panel | Kind | Interval reset |
| Repair / service | Machine card | Option | Condition restored, downtime |
| Sell / auction | Holdings | Direct or auction | Net proceeds, NAV update |

- **Order planner controls:** the order date is a date picker on the calendar strip that marks planting windows, the acquisition option is a radio group with price, condition and the 21-day arrival on each, and cancel terms are read-only text behind one confirming Cancel action.
- **Machine dialogs:** refuel litres default to the 500 L tank and are bounded by it, calibration kind is a picker, and repair options show quote, downtime and parts availability with the 21-day replacement lead as a fixed note, not an input.

## Screens and panels

- **Shop card:** "T3 - 300 hp", $160,000 new / $84,000 used / $3,600 lease, "Special order: arrives in 21 days", "absent from your starting fleet".
- **Order planner:** a calendar strip showing order date, delivery date and the crop windows it overlaps, with a warning if it arrives after planting closes.
- **On-order card:** deposit paid, delivery countdown, cancel terms.
- **Machine card:** condition, hours, fuel, service countdown, calibration, implement, bound work orders.
- **Job preview:** field conditions, wear multiplier, fuel range, hours and expected outcome.
- **Repair dialog:** quote, downtime, parts, express/yard, with a note that a replacement takes 21 days.
- **Auction card:** hammer estimate, commission, transport, relist, lien and net.

## Feedback and consequences

- **At order:** the delivery date and the windows it affects are shown together; "too late for spring planting" is a first-class warning.
- **Before a job:** mud/frost wear warnings and fuel range.
- **After a job:** fuel, hours, wear and outcome.
- **Breakdown:** out-of-service banner with the 21-day replacement lead called out, repair as the fast path, and contractor fallback.
- **Sale:** net and NAV delta before listing.
- **Deal before commitment:** the order confirm puts the delivery date, the planting windows it misses or makes, total cost and NAV impact on one screen before the deposit is paid.
- **Receipt stage:** order, delivery, refuel, repair and auction each end on a receipt inside the dialog - deposit or net proceeds, cash and NAV before/after - with "Back to the tractor".

## Progression and unlocks

- The card appears after the player has a productive 150-hp operation or a large acreage.
- T3 implements unlock with it.
- The high-capacity plan queue and precision calibration tutorials follow delivery.

## Failure and recovery

- Order arrives after the season: warned at order time and again on the on-order card.
- Over-tier or under-tier pairing: explained with the matching machine.
- Empty tank, grounded field, overdue calibration, breakdown, lien-blocked sale: specific reasons and next steps.
- Rejected work rolls back without consuming hours, fuel or cash.

## Workers and automation

- Binds an operator from the crew panel; a contractor fallback is quoted for urgent windows.
- The advisor can say "order now to arrive before planting"; the copilot can draft the order for approval.
- The plan queue can schedule the tractor's high-capacity passes.

## Accessibility and comfort

- All gauges have text values; warnings are icon + text.
- Keyboard path through Shop, order planner, on-order card, machine card and job preview.
- Tabular numbers, AA contrast, reduced motion.
- The order planner and machine card fit 360 px with no horizontal overflow; calendar cells and option radios are at least 44 px targets.
- Axe reports no serious or critical violations in the order planner; each calendar cell's accessible name is its date and window ("12 April, planting opens"), matching the visible label.

## Player mental model and learnability

- **Prerequisites:** the student runs a productive 150 hp operation and knows lead time, wear and NAV from it.
- **Likely misconception:** the biggest tractor can be ordered when needed. The order planner must make the 21-day lead a calendar constraint, not a footnote.
- **First success:** order in time for planting, track the on-order card, and run one high-capacity pass after delivery.
- **Teaching order:** the T3 ceiling, the 21-day lead, new versus used versus lease, operating cost (500 L tank, 26 L/h), pairing, service and breakdown, resale and NAV.
- **Safe practice:** the order planner shows the crop windows the delivery overlaps before a deposit is paid, and cancel terms sit on the on-order card.

## Usability risks

- **Ordering after the planting window is gone** - prevention: "too late for spring planting" is a first-class warning at order time; recovery: the on-order card repeats it and cancel terms are shown.
- **Treating a breakdown like the 150 hp one** - prevention: the repair dialog notes the 21-day replacement lead; recovery: repair is the fast path and contractor fallback is quoted.
- **Pairing the wrong tier** - prevention: the machine card lists the T3 requirement; recovery: the refusal names the matching machine.
- **Trusting the auction hammer** - prevention: the auction card itemizes commission, transport, relist and lien; recovery: net and NAV delta are shown before listing.
- **The 21-day lead treated as a footnote** - prevention: the delivery date appears on the Shop card, the order confirm and the on-order card; recovery: cancel terms are shown before the deposit is kept.
- **A repair quote read without the replacement lead** - prevention: the dialog states "a replacement takes 21 days" beside the quote; recovery: the contractor fallback is quoted in the same dialog.

## Emotional experience and pacing

- **Before:** big ambition - planning a whole season around one machine.
- **During:** the tension of a countdown and the relief of a delivered machine doing serious work.
- **After:** pride if the timing worked, a costly but clear lesson if it did not.
- **Peak and ending:** the tractor arriving before the window opens is the peak; the year-end NAV review is the ending. Remove the feeling that a late order was unavoidable.

## Juice and feedback moments

- **Order placed** (level 1): the 21-day clock starts on the on-order card with the deposit line; reduced motion: static countdown; sound: none.
- **Delivery** (level 3): the machine rolls in and the milestone checklist ticks; reduced motion: the card appears with details; sound: opt-in engine idle.
- **High-capacity pass completes** (level 2): the large acreage outcome and hours post together; reduced motion: the same summary; sound: none.

## Open questions

- Does a 21-day lead make the 300 hp a strategy choice, or a trap for an unlucky first order?
- Is the lease option meaningful next to the $160,000 purchase?
- Should the milestone checklist tease the 300 hp before the player can afford it?

## Acceptance criteria

- [ ] A student sees the 21-day lead before ordering and understands the planning risk.
- [ ] Delivery is tracked on the on-order card and cannot be bypassed.
- [ ] The tractor is absent from the starting fleet and appears only after acquisition.
- [ ] Power pairing is explained and enforced.
- [ ] Fuel, wear and service are visible and consequential.
- [ ] Breakdown recovery acknowledges the long replacement lead and offers repair or contractor.
- [ ] Sale preview shows net cash and NAV.
- [ ] State persists across save and year boundary.
- [ ] The order date is chosen on a calendar that shows the planting windows, and the 21-day arrival is on every acquisition option.
- [ ] Refuel litres are bounded by the 500 L tank, unit-labelled and default to full.
- [ ] The repair dialog states the 21-day replacement lead and offers repair and contractor paths.
- [ ] The order and auction receipts stay in the dialog with cash and NAV deltas.
- [ ] The order planner at 360 px has no horizontal overflow and no serious or critical axe violations.

## Core dependencies (out of scope)

- Lead time, prices and starting-fleet composition are server catalog facts.
- Wear, fuel burn, service and breakdown are engine mechanics.
- Auction and lien settlement are server-side.
- Field pace being implement-governed is a core simulation detail.
