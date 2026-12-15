# Logistics driver - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-06-logistics-driver.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the dispatcher of a real grain run. Your driver, truck and load all have limits, the elevator has a line, and the road has rules. You plan the haul, see every gate before you commit, and watch the load move from your bin to a settlement ticket without surprises.

## Goals

- Make a haul from field or bin to buyer a guided, checkable plan instead of a leap.
- Show the driver's qualifications, the truck's legal limits and the elevator's hours before the player commits.
- Teach compliance: a CDL or a valid farm exemption inside the radius, payload, seasonal axle limits and gross weight.
- Make delay and fuel real: queue time and the reserve are costs the player can plan around.
- Keep hired driving clearly separate from booking a contractor.

## Where it appears

- **Guided Farm:** a Haul action on grain lots and bins, the Haul run planner, the driver card in the Crew panel, and the elevator queue board.
- **Manual:** logistics workforce, assignment, hauling and sale tools with forms for load, destination and driver.
- **AI cockpit:** a haul job view with the gate checklist, queue wait, fuel state and settlement outcome.

## Core loop

1. **Notice.** A grain lot says "Ready to move" or "Elevator window open today".
2. **Choose.** Start a haul run, pick the load, the elevator and a driver.
3. **Check.** The planner shows every gate live: skill, CDL or exemption, distance, weight, axle limit in frost season, fuel reserve and queue estimate.
4. **Confirm.** The preview shows expected queue wait, unload window, freight and net proceeds.
5. **Follow up.** The load moves through loading → queued → unloading → settled, and the ticket lands in the records.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Hire a logistics driver | Shop → People, or Crew panel → Hire | candidate, wage within the posted band | Driver joins with skill and licence status |
| Start a haul | Grain lot or bin → Haul, or the Hauling board | load, destination, driver, truck | Haul run opens with a live gate checklist |
| Send to certification | Driver card → Certify | exam, fee | CDL status can change and is shown on the card |
| Adjust the load | Haul planner → Load | tonnes within payload | Weight, axle and GVW checks update |
| Refuel | Truck card → Refuel | litres | Fuel reserve clears and the gauge updates |
| Wait or rebook the queue | Queue board → Slot | slot or "next available" | Queue position and ETA update |
| Book a contractor instead | Haul planner → Need more capacity | service, window | A contractor haul is created as a separate, clearly labeled job |

- **Planner controls:** `load` is a bounded number in the player's unit (default: the bin's ready amount, max: payload), `destination` is a buyer picker with distance, hours and queue, and `driver` is a picker grouped by licence, fatigue and availability with reasons; distance and weight fields carry units and a unit switch.
- **Defaults and bounds:** the truck defaults to the least-loaded available one, the driver to the first licensed-and-rested one (never a blocked default), and every gate row links to its fix step.

## Screens and panels

- **Haul run planner:** a stepper (Load → Destination → Driver & truck → Review). Each step is a card with editable values and a persistent right-hand summary.
- **Gate checklist:** a list of pass, warning or blocked rows with a one-line reason and a fix link for each: driver skill, licence or exemption, distance inside the exemption radius, payload, axle limit in frost months, gross vehicle weight, fuel above reserve, elevator hours.
- **Driver card:** skill, licence badge, wage, hours, fatigue, and this season's hauls and late deliveries.
- **Elevator queue board:** current queue length, average wait, your position, and a "leave now / wait" recommendation.
- **Load tracker:** a timeline of the run with timestamps and the ticket link when settled.
- **Empty state:** "No grain ready to haul. Harvest or dry a lot first."

## Feedback and consequences

- **Before commitment:** the exact reason for every blocked gate, the expected queue wait, fuel used versus reserve, and the estimated net after freight and handling.
- **Warnings:** "Frost season: axle limit is lower until April." "This run would use the last of the reserve." "The elevator closes in 2 hours; the queue is 90 minutes."
- **After commitment:** a live load card, a journal line per stage ("Truck queued at Milltown elevator, position 3"), a settlement ticket, and a cash entry. A rejected haul rolls back the load and any fuel or queue time it consumed.
- Never show a legal limit as decoration; if a limit blocks the run, the button is disabled with the reason.
- **Deal visible before commitment:** the Review step keeps every gate's state, expected queue wait, fuel used versus reserve, freight and net labelled `estimate` together, with the load and buyer named.
- **In-dialog receipt:** after `Send haul`, Review becomes the run ticket - load, buyer, driver, freight, net, queue position - and stays until dismissed; the tracker and records hold the same ticket, not a second summary, and the settled figures replace the estimates with the difference shown.

## Progression and unlocks

- **First harvest:** basic hauling to the local elevator with the owner driving if no driver is hired.
- **After the first hire:** CDL/exemption status becomes part of the driver card.
- **After the first rejected load:** the gate checklist expands with explanations and a tutorial card.
- **Later:** multi-stop days, shared elevator slots with NPC farms, and contractor fallback for peak season.

## Failure and recovery

- **No CDL and outside the exemption radius:** "This driver can't haul that far without a CDL. Hire a licensed driver, send this one to certification, or pick a closer buyer." Buttons: Certify, Choose driver, Change buyer.
- **Overloaded:** "The load is over the truck's legal weight. Reduce it or split the haul." Button: Adjust load.
- **Frost axle breach:** "Spring frost limits are in effect until April. Reduce the axle load." Button: Adjust.
- **Fuel reserve:** "The truck would run dry before the elevator. Refuel first." Button: Refuel.
- **Queue timeout:** "The elevator closed before your turn. Rebook for tomorrow." Button: Rebook.
- **No-show or quit:** the load returns to Ready with "Driver unavailable. Reassign or hire." and never loses inventory.

## Workers and automation

- The driver is a crew member, and the Crew panel shows their licence, fatigue and haul history.
- A standing "Hauling" duty can auto-accept ready loads inside the player's limits; the player sets those limits in a simple allow-list (max distance, max load, minimum fuel).
- Contractor hauling appears in the same planner but is labeled "Custom haul" with its own cost and capacity, so the two economies never blur.
- AI mode shows the dispatcher decisions: which load, which gate failed, what was tried next.

## Accessibility and comfort

- The planner is operable by keyboard with Enter to advance and Esc to leave; the summary is a live region.
- Gate rows use icon plus text (pass, warning, blocked), never color alone.
- Weight and distance units are switchable between lb/t/miles/km in Settings while the underlying value stays exact.
- Long queue waits are shown as both a time and a range ("45-70 min").
- Reduced motion removes the truck animation from the load tracker; the timeline remains.
- The queue board can be read as a table as well as a visual lane.
- At 360 px the stepper collapses to one column with no horizontal overflow, and the gate fix links keep 44 px targets.
- Axe serious/critical clean on the planner; each gate row's accessible name is its visible requirement and pass/warn/blocked state, and the summary is a polite live region.

## Player mental model and learnability

- **Prerequisites:** the student knows grain must move from bin to buyer and can read a load.
- **Likely misconception:** any truck and driver can haul anywhere. Distance needs a CDL or the exemption radius, frost months lower the axle limit, and the elevator has hours and a queue.
- **First success:** plan a haul on the gate checklist, see every row pass or warn, and receive the settlement ticket.
- **Teaching order:** the haul action, the gate checklist, the queue estimate, the load tracker, then the contractor fallback.
- **Safe practice:** the first haul is short, inside the exemption radius, with the owner driving and a small load.

## Usability risks

- **Sending an unlicensed driver past the radius** - prevention: the licence row blocks with the distance and the options; recovery: `Certify`, `Choose driver` or `Change buyer`.
- **Overloading the truck** - prevention: the load step shows weight, axle and GVW updating live; recovery: `Adjust load` keeps the destination.
- **Ignoring frost axle limits** - prevention: the frost warning names the months; recovery: reduce the axle load on the same run.
- **Confusing a contractor haul with a hired driver** - prevention: contractor jobs are labelled "Custom haul" with their own cost; recovery: the planner shows both side by side, never merged.
- **A blocked gate behind a disabled button with no face reason** - prevention: the primary button states the first blocker and the gate row keeps its fix link; recovery: the fix link opens that exact step.
- **A missing queue estimate read as zero wait** - prevention: the queue shows a labelled range or `No estimate yet` with its timestamp, never `0 min`; recovery: the queue board refreshes.

## Emotional experience and pacing

- **Before:** the satisfaction of a full bin ready to move.
- **During:** attention on the checklist and the queue.
- **After:** relief when the ticket settles exactly as previewed.
- **Peak and ending:** the settlement ticket is the peak and the ending together. Remove the feeling that a legal limit is a surprise.

## Juice and feedback moments

- **Gate checklist resolves** (level 1): rows settle pass, warning or blocked with a fix link; reduced motion: all at once; sound: none.
- **Load settled** (level 2): the load tracker advances through queued to unloading and the ticket appears; reduced motion: the timeline jumps to the final state; sound: none.
- **Queue position moves** (level 1): the position number and ETA range update; reduced motion: same; sound: none.

## Open questions

- Does the exemption radius make sense without a map ruler?
- Is the queue wait a good cost to feel, or just a delay?
- Should a contractor haul appear on the same load tracker or its own board?

## Acceptance criteria

- [ ] A student can plan and send a legal haul without knowing what a CDL exemption is beforehand, because the planner explains it.
- [ ] Every blocked gate names a specific reason and a way forward.
- [ ] Queue wait and fuel reserve are shown before the player commits.
- [ ] A rejected haul never loses the load or mints freight revenue.
- [ ] Hired driving and contractor hauling are never visually or economically conflated.
- [ ] The settlement ticket is reachable from the load tracker and from the records list.
- [ ] Load, destination and driver are pickers or bounded unit-labelled inputs with safe defaults; no id is typed as text.
- [ ] Every blocked gate names its reason on the row and on the button, with a fix link that opens the right step.
- [ ] The pre-run net is labelled `estimate`, and the settlement ticket replaces it with settled figures and the difference.
- [ ] The planner is axe clean, keyboard-complete (Enter advances, Escape leaves), and overflow-free at 360 px.
- [ ] A test names the behaviour: an unlicensed out-of-radius run is blocked, and a rejected haul rolls back the load and fuel.

## Core dependencies (out of scope)

- Road distance, axle and GVW enforcement, frost-season dates, queue draws and the exact exemption radius are engine rules. The UX displays them and explains them.
- Per-diem is explicitly not simulated. Do not add a per-diem line to the driver's pay.
- Contractor pool sizing and regional rates are engine-side; the planner only shows the quote and availability the engine publishes.
