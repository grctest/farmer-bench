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

## Acceptance criteria

- [ ] The 35-day lead is visible before ordering and tracked afterward.
- [ ] The class-9 capacity gain over class-7 is explained, not just priced.
- [ ] Header matching and settings loss are previewed.
- [ ] The 420 bu tank and unload flow are visible in play.
- [ ] Breakdown recovery accounts for the long replacement lead.
- [ ] Auction preview shows net cash and NAV.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Order lead, catalog condition and starting-fleet omission are server facts.
- Loss math, tank capacity and calibration effects are engine mechanics.
- Grain receiving and wet-holding clocks are server-side.
- Auction and lien settlement are core.
