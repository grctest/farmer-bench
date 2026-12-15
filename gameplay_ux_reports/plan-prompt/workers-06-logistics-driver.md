# Logistics driver - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-06-logistics-driver.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Destination board and the Haul & settle wizard already show receiving capacity, queue days, handling and the net estimate, but there is no driver or truck step, no gate checklist, and the CDL, frost-axle and GVW gates are only enforced when the work order activates, never previewed on the run.

## What the prompt asks for

- A haul from field or bin to buyer as a guided, checkable plan instead of a leap.
- The driver's qualifications, the truck's legal limits and the elevator's hours shown before commitment.
- Compliance taught: CDL or farm exemption inside the radius, payload, seasonal axle limits, gross weight.
- Delay and fuel as real costs the player can plan around.
- Hired driving kept clearly separate from booking a contractor.
- A four-step planner (Load -> Destination -> Driver & truck -> Review), a gate checklist with fix links, a driver card, a queue board, a load tracker and an empty state.
- Every blocked gate named on its row and on the button, with a fix link that opens the right step.
- The pre-run net labelled `estimate`, and a settlement ticket that replaces it with settled figures and the difference.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire a logistics driver | partial | partial | no | `hireRole` offers `Logistics` (`src/_astro/src/game/action-fields.ts:159-165`); the generic hire form applies (`:633-648`); no licence or hauling skill guidance at hire |
| Haul run planner with steps | partial | partial | no | Two steps only, lot then delivery (`src/_astro/src/components/game/haul-settle-wizard.tsx:19-50, 148-250`); no destination card step, no driver/truck step, no review |
| Gate checklist (skill, licence, distance, weight, axle, fuel, hours) | no | no | no | No gate UI exists in `src/_astro/src/components/game/`; the CDL gate is enforced at activation (`src/farmbench/tools/registry-work-order-activation.ts:530-580`), the frost axle gate at `:580-610` and the GVW verdict at `:612-630` |
| CDL or exemption explained with the radius | partial | partial | no | Radius is 150 mi (`src/farmbench/engine/task-assignments.ts:214-215`) and the gate is `cdlGateForHaul` (`:318-348`); the only player-facing hint is `CDL-exempt within N mi` on a worker card (`people-desk.tsx:436-438`); glossary defines CDL (`glossary.ts:624-634`) |
| Frost axle limit named with months | no | no | no | `axleLimitLb(month)` (`src/farmbench/engine/calibrated-livestock.ts:578`) and the refusal text `spring frost axle limit ... split into lighter loads` (`registry-work-order-activation.ts:596-607`); no UI states it before the run |
| Destination picker with distance, hours, queue | partial | partial | no | Shared `DestinationBoard` (`destination-board.tsx:1-120`) over `destinationBoard` (`src/_astro/src/game/haul-plan.ts:152-214`): capacity, bookings, farm reservations, queue days, handling and idle cost; no distance or hours per buyer |
| Ranked buyer matrix | partial | partial | no | The board names it not published with reasons (`haul-plan.ts:130-150`) and links `get_elevator_matrix` (`destination-board.tsx:110-119`); the matrix is a tool result, not projected |
| Queue wait before commitment | partial | partial | no | Elevator `queueDays` and `queueCostCentsPerHour` render (`src/_elysia/app/src/protocol.ts:1226-1229`; `haul-settle-wizard.tsx:140-143`); a single number, no range, no timestamp |
| Load step bounded by payload with unit | partial | partial | no | Quantity is a free number input with the lot unit beside it (`haul-settle-wizard.tsx:203-218`); no payload maximum, no axle or GVW live check |
| Fuel reserve check | partial | partial | no | The Equipment desk shows yard diesel, machine fuel and refuel (`equipment-desk.tsx:423-500`); the haul wizard never reads fuel |
| Driver card (licence, hours, hauls) | partial | partial | no | Generic worker card with certification badges (`people-desk.tsx:290-483`), certification ledger (`:1169-1207`) and training/exam rows (`:1890-1935`); no hauls, late deliveries or licence status |
| Elevator hours and "wait" recommendation | partial | partial | no | Queue days and idle cost are shown (`haul-settle-wizard.tsx:140-143`); no opening hours and no leave-now/wait advice |
| Load tracker through queued -> settled | partial | partial | no | `deliveryStage` maps the booking status (`haul-plan.ts:6-15`) and shows `next: <stage>` (`haul-settle-wizard.tsx:224-265`); no stage timeline and no ticket link |
| Contractor clearly separate from a hired driver | partial | partial | no | Contractor desk and booking wizard exist (`contractor-desk.tsx`, `contractor-booking-wizard.tsx`); the haul planner has no `Custom haul` label or side-by-side quote |
| Empty state | partial | partial | no | `No saleable lots in storage.` (`haul-settle-wizard.tsx:158-160`) and `No delivery bookings yet` (`:219-222`); no "harvest or dry a lot first" haul-specific state |
| AI cockpit haul job view | no | no | no | `AIScreen` is a job launcher with log and timeline (`src/_astro/src/islands/AIScreen.tsx:1-120`); no gate, queue or settlement view |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No driver or truck step.** The wizard goes lot -> delivery (`haul-settle-wizard.tsx:148-250`); a haul order can only be opened from a generic action, so the driver is chosen elsewhere or not at all.
- **No gate checklist.** CDL, frost axle, GVW and payload refusals arrive at activation (`registry-work-order-activation.ts:530-630`), after the player has committed.
- **No distance or per-buyer terms on the board.** The elevator slice carries queue and capacity but not buyer distance, moisture discount or grade (`haul-plan.ts:130-150`).
- **No queue range or freshness.** `queueDays` is one number with no timestamp (`haul-settle-wizard.tsx:140-143`), so a stale estimate reads as settled.
- **No fuel reserve on the run.** Fuel lives on the Equipment desk (`equipment-desk.tsx:423-500`), not in the planner.
- **No driver card.** The worker card is generic; no hauls, late deliveries, licence badge or exemption radius per driver.
- **No stage tracker.** A booking row shows its next stage word (`haul-settle-wizard.tsx:224-265`) but no timeline, timestamps or settlement ticket link.
- **No contractor comparison.** The planner never shows a `Custom haul` quote beside a hired-driver run.
- **The button never states its blocker.** `confirmLabel` is the next action's label (`haul-settle-wizard.tsx:112`), and a missing action reads `no matching elevator action is available right now`.

## Proposed UX

- **Haul run planner (four steps):** `Load` (lot, quantity bounded by payload, unit switch) -> `Destination` (buyer picker with distance, hours, queue) -> `Driver & truck` (driver picker grouped by licence, fatigue and availability; truck picker with payload, GVW and fuel) -> `Review` (gate checklist and summary).
- **Gate checklist:** pass / warning / blocked rows for driver skill, licence or exemption, distance inside the radius, payload, frost axle limit, GVW, fuel above reserve and elevator hours. Each row names its reason in one line and carries a `Fix` link to the exact step.
- **Primary button honesty:** the button label states the first blocker (`Needs CDL or a closer buyer`) and the gate row keeps its fix link, never a disabled button with a tooltip-only reason.
- **Queue strip:** `Queue 3 days (45-70 min at the window) · updated day 12 morning` and a `Leave now / Wait` recommendation from the board.
- **Load tracker:** a four-stage timeline (loading, queued, unloading, settled) with timestamps and a ticket link; the settlement ticket replaces the estimate rows and shows the difference.
- **Driver card:** licence badge with `CDL-exempt within 150 mi`, wage, hours, fatigue and this season's hauls and late deliveries.
- **Contractor split:** the same planner shows `Custom haul` with its own quote and capacity chip, and the two are never summed into one line.
- **Primary flow:** a full bin shows `Ready to move` -> Load defaults to the ready amount -> Destination shows the queue -> Driver & truck shows `CDL-exempt within 150 mi` and a frost-axle warning -> Review lists every gate -> `Send haul` -> the ticket stays on screen and the tracker advances.
- **Empty state:** `No grain ready to haul. Harvest or dry a lot first.`

## Data and server needs

- Project the haul gate inputs (distance, payload, GVW, axle limit, fuel reserve, elevator hours) into `TurnContext` so the planner can pre-check what activation enforces (`registry-work-order-activation.ts:530-630`; `src/farmbench/engine/crop-haul.ts:410-455`).
- Publish per-worker licence state and exemption radius on the worker row (`cdlExemptMiles` already exists, `observe-views.ts:4761`).
- Project the ranked buyer matrix or its per-buyer rows (`get_elevator_matrix`; `haul-plan.ts:130-150` names it missing).
- Add queue range and as-of timestamp to the elevator slice (`protocol.ts:1226-1229`).
- Add hauls and late deliveries per driver to the crew projection (`people-desk.tsx` has no such field).
- Add a settlement ticket link from the delivery booking to the records list (`haul-plan.ts:6-15` only maps a status word).

## Accessibility

- The planner is keyboard operable: Enter advances, Esc leaves, and the summary is a polite live region.
- Gate rows use an icon plus text (`pass`, `warning`, `blocked`), never colour alone.
- Weight and distance units switch between lb/t/miles/km while the underlying value stays exact.
- Queue waits show a time and a range (`45-70 min`).
- Reduced motion removes the truck animation from the tracker; the timeline remains.
- The queue board reads as a table as well as a visual lane.
- At 360 px the stepper collapses to one column with no horizontal overflow, and gate fix links keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows grain must move from bin to buyer and can read a load.
- **Likely misconception:** any truck and driver can haul anywhere. Distance needs a CDL or the exemption radius (`task-assignments.ts:214-215`), frost months lower the axle limit (`calibrated-livestock.ts:578`) and the elevator has a queue (`protocol.ts:1226-1229`).
- **First success:** plan a haul on the gate checklist, see every row pass or warn, and receive the settlement ticket.
- **Teaching order:** the Haul action, the gate checklist, the queue estimate, the load tracker, then the contractor fallback.
- **Safe practice:** the first haul is short, inside the radius, owner-driven and a small load.

## Usability risks

- **Sending an unlicensed driver past the radius** - prevention: the licence row blocks with the distance and options; recovery: `Certify`, `Choose driver` or `Change buyer`.
- **Overloading the truck** - prevention: the load step shows weight, axle and GVW live; recovery: `Adjust load` keeps the destination.
- **Ignoring frost axle limits** - prevention: the frost warning names the months; recovery: reduce the axle load on the same run.
- **Confusing a contractor haul with a hired driver** - prevention: contractor jobs are labelled `Custom haul` with their own cost; recovery: the planner shows both side by side.
- **A blocked gate behind a disabled button with no reason on the face** - prevention: the button states the first blocker and the row keeps its fix link; recovery: the fix link opens that step.
- **A missing queue estimate read as zero wait** - prevention: the queue shows a labelled range or `No estimate yet` with its timestamp; recovery: the board refreshes.

## Emotional experience and pacing

- **Before:** the satisfaction of a full bin ready to move.
- **During:** attention on the checklist and the queue.
- **After:** relief when the ticket settles exactly as previewed.
- **Peak and ending:** the settlement ticket is the peak and the ending together. Remove the feeling that a legal limit is a surprise.

## Juice and feedback moments

- **Gate checklist resolves** (level 1): rows settle pass, warning or blocked with a fix link; reduced motion: all at once; sound: none.
- **Load settled** (level 2): the tracker advances through queued to unloading and the ticket appears; reduced motion: the timeline jumps to its final state; sound: none.
- **Queue position moves** (level 1): the position and ETA range update; reduced motion: same; sound: none.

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
- [ ] The pre-run net is labelled `estimate`, and the ticket replaces it with settled figures and the difference.
- [ ] The planner is axe clean, keyboard complete (Enter advances, Escape leaves) and overflow-free at 360 px.
- [ ] A test names the behaviour: an unlicensed out-of-radius run is blocked, and a rejected haul rolls back the load and fuel.

## Core dependencies (out of scope)

- Road distance, axle and GVW enforcement, frost-season dates, queue draws and the exact exemption radius are engine rules; the UX displays and explains them (`task-assignments.ts:214-215, 318-348`; `calibrated-livestock.ts:578`).
- Per-diem is explicitly not simulated; do not add a per-diem line to the driver's pay.
- Contractor pool sizing and regional rates are engine-side; the planner only shows the quote and availability the engine publishes.
