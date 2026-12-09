# Grain truck + trailer (25 short tons) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-07-grain-truck-25t.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The combine fills, the truck runs. You are the bridge between field and elevator: loading 25 tons, checking the axle on a frosty February morning, watching the queue at the scale, and getting paid for a clean, legal load. It is logistics as a craft - unglamorous, essential, and satisfying when a haul lands exactly right.

## Goals

- Move grain from field to bin or elevator reliably and legally.
- Make load limits real and understandable: 25-ton payload, 80,000 lb GVW, axle limits, spring frost restriction.
- Make compliance legible: the 150-mile CDL farm exemption, and what happens outside it.
- Show time and fuel costs: elevator queue wait, 0.35 L/km burn, 300 L tank.
- Keep the truck's wear, service and resale visible.

## Where it appears

- **Guided Farm:** a Haul card on full grain lots, a Truck card in Holdings, and a Compliance chip on the haul dialog.
- **Manual:** haul work order, load dialog with weight/axle/GVW checks, elevator queue view, refuel, repair and auction.
- **AI cockpit:** the model's load planning, compliance checks, queue handling and unload decisions.

## Core loop

1. **Notice:** a full bin or combine tank and an elevator order; the truck card shows payload, tank and condition.
2. **Choose:** destination, load size, and whether to wait out the queue.
3. **Confirm:** a load preview - bushels, tons, axle weight, GVW, distance, exemption check, queue estimate, fuel.
4. **See:** the truck leaves, waits, unloads, and returns with a settlement ticket.
5. **Next:** repeat hauls, refuel, service, or sell.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plan haul | Haul card | Source, destination, load | Load preview with compliance |
| Load truck | Load dialog | Bushels | Payload and axle weights computed |
| Dispatch | Confirm | - | Truck travels, queues, unloads |
| View queue | Elevator card | - | Estimated wait by buyer |
| Refuel | Truck card | Litres | Tank filled |
| Repair / sell | Truck card | Option | Downtime or proceeds |

## Screens and panels

- **Truck card:** condition 60, 6,500 hours, 25-ton payload, fuel gauge, km to service, resale value.
- **Load dialog:** source lot, bushels, computed tons, per-axle weight bars, GVW bar, distance, and a compliance checklist (GVW, axle, frost limit, CDL exemption).
- **Compliance chip:** green "Legal load", amber "Axle near limit", red "Overweight - reduce load" with the number to remove.
- **Elevator queue card:** buyer, wait estimate, capacity, and "try another buyer" suggestions.
- **Haul ticket:** gross weight, grade, moisture, dockage, freight, net.
- **Refuel dialog:** yard tank, litres, per-litre price with delivery and bulk discounts.

## Feedback and consequences

- **Before dispatch:** all weights and the exemption status are shown; an overweight load cannot be confirmed without reducing it.
- **During the haul:** queue wait is visible and costs time; the player may divert.
- **After unload:** the settlement ticket and the cash/receivable.
- **Frost months:** the axle limit is shown prominently with "spring frost restriction".
- **Breakdown loaded:** special urgency - repair, contractor, or transfer.

## Progression and unlocks

- The truck tutorial appears at the first full bin.
- Compliance detail unlocks after the first haul.
- Queue strategy and multi-buyer comparison unlock after the first season.
- The second truck is offered as a bottleneck upgrade later.

## Failure and recovery

- Overweight: blocked with the exact reduction needed.
- Out of exemption: the distance is shown with "hire a commercial hauler or reduce distance" options.
- Frost axle limit: suggested split load.
- Queue too long: alternate buyer or wait.
- Empty tank, breakdown, lien: specific reasons and next tools.
- A rejected haul leaves grain where it was.

## Workers and automation

- A driver is bound or the truck runs with the player's own labour; contractor hauling is a quoted fallback.
- The plan queue can schedule repeat hauls; the advisor can flag weight limits, and the copilot can draft a haul plan.

## Accessibility and comfort

- Weight bars have numeric labels; compliance states use text + icon.
- Keyboard path through load, confirm and ticket.
- Units are explicit: bu, tons, lb, mi, L.
- Reduced motion keeps queue updates text-only.

## Acceptance criteria

- [ ] A student can complete a legal haul from bin to elevator without reading JSON.
- [ ] Payload, GVW and axle weights are previewed and enforced before dispatch.
- [ ] The frost restriction and CDL exemption are explained where they apply.
- [ ] Queue wait is visible and has an alternative.
- [ ] The settlement ticket shows grade, moisture, freight and net.
- [ ] A rejected haul leaves grain and cash untouched.
- [ ] Truck state persists across save and year boundary.

## Core dependencies (out of scope)

- Axle/GVW limits, frost restrictions and exemption rules are engine/compliance logic.
- Elevator queues, grade and settlement are server-side.
- Distance-based fuel accounting details and the default payload weight per bushel are core mechanics.
- Used condition, lead time and starting-fleet values are catalog facts.
