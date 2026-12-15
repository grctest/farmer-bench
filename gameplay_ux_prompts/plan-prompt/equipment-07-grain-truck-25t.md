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
| Load bushels | Load dialog | Bushels stepper, whole numbers, bounded 0 to the payload maximum, defaulted to the legal maximum for the current frost limit; destination is a buyer picker with name and distance | Tons, axle bars and GVW bar recompute; the confirm button enables only when legal |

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
- **Deal before commitment:** the load dialog footer shows distance, fuel estimate, queue wait estimate and any freight/fee line beside the weight bars, so the cost of the haul is on the same surface as its legality.
- **Receipt in the dialog:** dispatch ends on a haul ticket stage - gross weight, grade, moisture, dockage, freight, net - with a "Haul another load" action; the ticket is the settlement, not a toast.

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
- Keyboard: the bushels stepper takes arrows and typed entry, Tab runs source, bushels, destination, checks, Dispatch; Escape cancels the load without leaving the yard and returns focus to the Haul button.
- At 360 px the axle and GVW bars are labelled rows that stack without horizontal overflow; 44 px targets on the stepper and Dispatch; axe clean for serious/critical violations with the load dialog open; each weight bar exposes its numeric value as text.

## Player mental model and learnability

- **Prerequisites:** the student knows grain moves from field or bin to an elevator and that a truck has a payload and a legal weight limit.
- **Likely misconception:** a 25-ton truck can carry 25 tons of anything anywhere. GVW, axle limits, the spring frost restriction and the 150-mile CDL farm exemption can each stop a load, so the load dialog must show every check side by side.
- **First success:** complete one legal bin-to-elevator haul and read the settlement ticket, with the 80,000 lb GVW bar green.
- **Teaching order:** load weights, axle/GVW, frost restriction, exemption distance, queue strategy, then wear and service.
- **Safe practice:** an overweight load cannot be confirmed and a rejected haul leaves grain where it was, so the first attempts cost only time.

## Usability risks

- **Guessing the load size and hitting the axle limit** - prevention: per-axle and GVW bars update as bushels change, with the exact overweight reduction; recovery: the load stepper trims to the legal number.
- **Missing the CDL exemption limit** - prevention: the compliance chip shows the distance check before dispatch; recovery: "hire a commercial hauler or reduce distance" options.
- **Believing the queue estimate is a promise** - prevention: the wait is labeled an estimate from the buyer's card; recovery: the elevator queue view offers another buyer or a divert during the haul.
- **Treating the frost axle limit as a normal limit** - prevention: in frost months the lower limit is labeled "spring frost restriction"; recovery: a suggested split load.
- **A missing queue estimate reading as no wait** - prevention: when the buyer has no published wait, the card says "wait unknown" rather than showing 0 min; recovery: the queue view lists other buyers with real estimates.
- **An overweight load that looks dispatchable** - prevention: Dispatch is disabled with "Overweight by 1,200 lb - reduce load" and the exact number to remove, not a bare grey button; recovery: the stepper trims to the legal load in one click.

## Emotional experience and pacing

- **Before:** mild logistics tension - is the load legal and is the elevator busy?
- **During:** the wait at the scale, with a sense of time passing and a choice to divert.
- **After:** quiet satisfaction from a clean ticket and a fair settlement.
- **Peak and ending:** the scale ticket appearing is the peak; the net payment line is the ending. Remove the fear of a surprise rejection at the scale.

## Juice and feedback moments

- **Load weight bars** (level 1): axle bars fill and the GVW bar turns amber near the limit; reduced motion: numeric labels only; sound: none.
- **Truck departs** (level 2): the truck token rolls out of the yard and the queue timer starts; reduced motion: instant status line; sound: engine, opt-in.
- **Settlement ticket** (level 2): grade, moisture, dockage and net settle line by line; reduced motion: rows appear at once; sound: ticket print, opt-in.
- **Overweight refusal** (level 1): the GVW bar flashes once red with the reduction needed; reduced motion: static red bar with text; sound: none.

## Open questions

- Are the axle weight bars understandable without a lesson on axle distribution, or is a simplified single limit better for students?
- How often does the frost restriction actually bind in a normal play season, and is it taught at the right moment?
- Should queue wait cost time only, or also a visible dollar cost of the driver's hours?

## Acceptance criteria

- [ ] A student can complete a legal haul from bin to elevator without reading JSON.
- [ ] Payload, GVW and axle weights are previewed and enforced before dispatch.
- [ ] The frost restriction and CDL exemption are explained where they apply.
- [ ] Queue wait is visible and has an alternative.
- [ ] The settlement ticket shows grade, moisture, freight and net.
- [ ] A rejected haul leaves grain and cash untouched.
- [ ] Truck state persists across save and year boundary.
- [ ] No raw tool name, JSON or buyer id appears on the load dialog; buyers are named pickers.
- [ ] Bushels are whole, bounded and defaulted to the legal maximum; every bar carries its number and unit (bu, tons, lb, mi).
- [ ] Fuel, queue wait and fees are shown before Dispatch, with estimates labelled.
- [ ] An unknown queue wait never renders as zero.
- [ ] Dispatch ends in the haul-ticket receipt with a haul-another action.
- [ ] At 360 px the weight bars have no horizontal overflow and axe is clean with the load dialog open.

## Core dependencies (out of scope)

- Axle/GVW limits, frost restrictions and exemption rules are engine/compliance logic.
- Elevator queues, grade and settlement are server-side.
- Distance-based fuel accounting details and the default payload weight per bushel are core mechanics.
- Used condition, lead time and starting-fleet values are catalog facts.
