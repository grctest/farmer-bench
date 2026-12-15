# Combine (class 9) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-06-combine-class9.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

This is the harvest flagship: a big, fast, expensive combine that eats acres and fills a 420-bushel tank. The fantasy is scale - ordering it early, matching the right header, keeping the rotor dialed in, and watching a compressed harvest finish on time because you brought the big machine.

## Goals

- Acquire the class-9 combine deliberately, respecting the 35-day lead before harvest.
- Show the capacity gain: 420 bu tank, 45 L/h burn, faster acreage - and the higher stakes.
- Keep loss, cracked grain and header matching front and center.
- Make the grain-handling chain the real bottleneck when it is.
- Keep a $240,000 asset's NAV, service and resale legible.

## Where it appears

- **Guided Farm:** a Machinery Shop card ("Combine - class 9", "Special order - 35 days") with a "harvest capacity" badge, an On-order card, and a Harvest Capacity card comparing combines.
- **Manual:** combine detail, header config, settings, grain tank/unload, repair, auction.
- **AI cockpit:** the model's order timing, header match, settings and unload decisions.

## Core loop

1. **Notice:** the Harvest Capacity card projects acres/day and shows the 35-day order clock.
2. **Choose:** order new, used or lease; pick the header set.
3. **Confirm:** cost, delivery date vs harvest window, and expected capacity.
4. **See:** the combine arrives with 420 bu tank, hours, condition and service needs.
5. **Next:** configure, calibrate, harvest, unload, and keep the chain moving.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Order combine | Shop card | Option, confirm | 35-day lead starts |
| Track delivery | On-order card | - | Countdown to arrival |
| Configure header | Machine card | Header | Crop scope check |
| Adjust settings | Settings panel | Concave, fan, speed | Loss estimate |
| Harvest | Work order | Field, settings | Grain lot, losses |
| Unload grain | Tank card | Truck or bin | 420 bu moved |
| Repair / sell | Machine card | Option | Downtime or proceeds |

- Control specificity: the order option is a picker (new / used / lease) with price, delivery date and lease obligation each shown as its own labelled line, and Unload's receiver is a named truck/bin picker with free capacity against the 420 bu tank, bushels bounded and defaulted to headroom.

## Screens and panels

- **Shop card:** T2 combine, $240,000 new / $126,000 used / $5,400 lease, "35-day delivery", "absent from your starting fleet".
- **Capacity compare:** class 7 vs class 9 in tank, burn, expected acres/day and price.
- **Order planner:** order date, delivery date and the harvest window it must beat.
- **Machine card:** condition, hours, 420 bu tank, header, service countdown, calibration, bound orders.
- **Settings panel:** windows with live loss, plus a "your speed is costing you X bushels" note.
- **Unload card:** tank fill, receiving truck/bin, storage capacity, wet-holding warning.
- **Loss report:** rotor, header, cracked grain, net graded bushels.

## Feedback and consequences

- **At order:** delivery date vs harvest window warning.
- **Before a pass:** header match, settings loss, tank fills before unload.
- **After a pass:** graded bushels, losses, fuel, hours, wear and destination.
- **Breakdown:** out-of-service with the 35-day replacement lead called out, repair and contractor options.
- **Storage full:** harvest pauses with an actionable unload/storage path.
- **Deal before commitment:** the order confirmation shows price or lease obligation, delivery date versus the harvest window, and cash after, while the harvest preview shows expected bushels, loss, fuel and hours - projections labelled as projections.
- **Receipt in the dialog:** the order ends on a receipt (option, price, delivery date, cash after) and the harvest ends on the loss report with a "Harvest another field" action.

## Progression and unlocks

- Appears once the farm's harvest acreage justifies it or after a class-7 season.
- Header sets and precision settings unlock with the machine.
- Grain logistics planning grows with the larger tank.

## Failure and recovery

- Late order: warned at order and on the on-order card.
- Header mismatch: refused with a crop-scope reason.
- Full tank, empty fuel, breakdown, overdue calibration, lien: each with a next step.
- Rejected harvest rolls back without grain.

## Workers and automation

- Binds an operator; custom harvesting is a quoted fallback.
- The advisor can say "order now"; the copilot can draft the order or a harvest plan for approval.

## Accessibility and comfort

- All values have text equivalents; settings are keyboard sliders with typed entry.
- Warnings are icon + text; reduced motion keeps the tank bar readable.
- Tabular numbers and AA contrast.
- Keyboard: the order dialog focuses the option picker first; Tab runs shop card, option, window comparison, Confirm; Escape cancels the order with no cash movement and returns focus to the shop card.
- At 360 px the capacity-compare table becomes stacked rows without horizontal overflow; 44 px targets on Confirm and Unload; axe clean for serious/critical violations in the order dialog; the confirm button's name matches its visible text.

## Player mental model and learnability

- **Prerequisites:** the student has run a harvest with the class-7 combine, or understands header match, settings windows, tank and unload.
- **Likely misconception:** a bigger combine removes the harvest bottleneck. The 420 bu tank and 45 L/h burn usually move the bottleneck to trucks, bins and the dryer, and the 35-day lead means "order now" can still miss the window.
- **First success:** order in time, watch the on-order countdown, then finish a field in fewer unload passes than the class-7.
- **Teaching order:** order timing against the harvest window, capacity gain, header set, settings, then the unload and storage chain.
- **Safe practice:** the order planner preview can be cancelled, and a rejected harvest rolls back without grain or cash moving.

## Usability risks

- **Ordering after the harvest window has started** - prevention: the order planner shows delivery date against the harvest window; recovery: the on-order card offers the contractor fallback or the next window.
- **Buying capacity without grain logistics** - prevention: the unload card shows storage capacity and the wet-holding warning before the pass; recovery: a storage move or sale can be queued.
- **Reading the capacity compare as a guaranteed acres/day** - prevention: the class 7 vs class 9 projection is labeled with its assumptions; recovery: the post-season journal shows actual acres/day.
- **Treating the shop price as the only number** - prevention: buy, used and lease are separate labeled figures; recovery: the finance preview shows the lease obligation before confirming.
- **A delivery estimate read as a promise** - prevention: the delivery date is labelled an estimate with the window it must beat, and the on-order card restates it; recovery: the contractor fallback remains offered if the date slips.
- **A disabled order option with no reason** - prevention: a disabled used or lease row keeps its reason text ("no used unit this quarter") in the list rather than a bare grey control; recovery: the new option stays selectable and the row links to what unlocks it.

## Emotional experience and pacing

- **Before:** ambition and excitement at the flagship machine.
- **During:** a sense of power and efficiency, with pressure when the grain chain backs up.
- **After:** satisfaction if the harvest finishes on time; frustration if the chain, not the combine, was the limit.
- **Peak and ending:** the wide tank eating acres is the peak; the harvest-window verdict is the ending. Remove buyer's remorse that no screen explains.

## Juice and feedback moments

- **Order confirmed** (level 2): the on-order card slides in with a countdown; reduced motion: static countdown; sound: confirm click, opt-in.
- **First class-9 pass** (level 3): the tank bar sweeps wider than the class-7 and the acres counter runs; reduced motion: final values; sound: engine swell, opt-in.
- **Wet-holding warning** (level 1): an amber chain icon runs from tank to dryer; reduced motion: static icon; sound: none.
- **Unload card updates** (level 1): the tank bar and receiving capacity move together; reduced motion: numbers only; sound: none.

## Open questions

- Does the class-9 speed actually shift the bottleneck to grain handling, and does the UI say so early enough to matter?
- Is the 35-day lead visible enough on the shop card, or does it need a calendar with the harvest window drawn on it?
- Should the capacity compare include lease cash flow, not just tank, burn and price?

## Acceptance criteria

- [ ] The 35-day lead is visible before ordering and tracked afterward.
- [ ] The class-9 capacity gain over class-7 is explained, not just priced.
- [ ] Header matching and settings loss are previewed.
- [ ] The 420 bu tank and unload flow are visible in play.
- [ ] Breakdown recovery accounts for the long replacement lead.
- [ ] Auction preview shows net cash and NAV.
- [ ] State persists across save and year boundary.
- [ ] No raw tool name, JSON or machine id appears on the shop or on-order card.
- [ ] The order dialog shows price or lease obligation, delivery date against the harvest window, and cash after before Confirm.
- [ ] The delivery date is labelled an estimate, and a disabled option carries its reason in text.
- [ ] The order and the harvest each end in a receipt stage.
- [ ] At 360 px the capacity compare and unload card have no horizontal overflow and axe is clean with the order dialog open.

## Core dependencies (out of scope)

- Order lead, catalog condition and starting-fleet omission are server facts.
- Loss math, tank capacity and calibration effects are engine mechanics.
- Grain receiving and wet-holding clocks are server-side.
- Auction and lien settlement are core.
