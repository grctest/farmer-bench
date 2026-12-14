# Logistics driver - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-06-logistics-driver.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Haul & Settle wizard and the Settlement desk give a guided lot -> delivery -> settle chain with an estimate ticket and an elevator queue line, but there is no driver or truck selection, no gate checklist, no load tracker, and the engine's CDL, axle, weight and fuel gates are invisible until a call is refused.

## What the prompt asks for

- Make a haul from field or bin to buyer a guided, checkable plan instead of a leap.
- Show the driver's qualifications, the truck's legal limits and the elevator's hours before the player commits.
- Teach compliance: a CDL or a valid farm exemption inside the radius, payload, seasonal axle limits and gross weight.
- Make delay and fuel real costs the player can plan around, with a queue estimate and a fuel reserve.
- Keep hired driving clearly separate from booking a contractor.
- Provide a stepper planner, a per-gate checklist with fix links, a driver card, a queue board, a load tracker and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire a logistics driver | partial | yes | no | `Hire a worker` Guided chore (`src/_astro/src/game/action-catalog.ts:425-430`); role `logistics` accepted at hire (`src/farmbench/tools/registry/labor.ts:330-360`) with a logistics wage band (`src/farmbench/catalog/data/labour/labour.json:19-24`) |
| Driver card with licence, hours, fatigue, hauls | partial | partial | no | Crew list shows certifications and fatigue only (`src/_astro/src/components/game/workforce-panel.tsx:110-124`); `cdlExemptMiles`, `activeLoad`, `queuedHauls` and `blockedHauls` are published on `crewReadiness` (`src/farmbench/engine/observe-views.ts:3986-4104`) but dropped by the workers projection (`src/_elysia/app/src/sessions/observation.ts:1049-1064`) |
| Start a haul from a lot or bin | partial | yes | no | `Haul & Settle` wizard (`src/_astro/src/components/game/haul-settle-wizard.tsx:13-244`) and `Guided haul & settle` button (`settlement-desk.tsx:306-319`); tools `haul_load`, `schedule_delivery`, `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:955-959`, `:1306-1310`, `:1414-1418`) |
| Gate checklist (skill, CDL/exemption, distance, payload, axle, GVW, fuel, hours) | no | no | no | Gates exist in the engine: CDL exemption 150 miles (`src/farmbench/engine/task-assignments.ts:215`, `:319-352`), haul skill floor (`src/farmbench/engine/scheduler/index.ts:198`, `:386-397`), activation refusals (`src/farmbench/tools/registry-work-order-activation.ts:404-409`, `:558-559`); no UI renders them |
| Adjust load with live weight and axle checks | no | partial | no | The wizard has only a quantity input (`haul-settle-wizard.tsx:176-189`); no weight, axle or GVW readout |
| Elevator queue board with position, ETA and advice | partial | partial | no | Wizard shows `Elevator queue N days` (`haul-settle-wizard.tsx:121-127`); `ElevatorView` carries `queueDays` and `queueCostCentsPerHour` (`src/_elysia/app/src/protocol.ts:738-746`); the delivery queue table lists bookings only (`settlement-desk.tsx:362-456`) |
| Load tracker loading -> queued -> unloading -> settled | no | no | no | Delivery stages exist as text (`src/_astro/src/game/haul-plan.ts:5-23`) but no timeline surface; tickets are inspected after the fact (`settlement-desk.tsx:486-572`) |
| Settlement ticket with net proceeds | yes | yes | no | Estimate ticket (`haul-settle-wizard.tsx:95-129`; `haul-plan.ts:31-73`); settled receipt and reconciliation (`settlement-desk.tsx:486-572`) |
| Contractor haul kept separate | partial | partial | no | A separate Contractors desk and `contractorQuoteTable` exist (`src/_astro/src/game/crew-plan.ts:79-115`), but the haul planner has no `Custom haul` option and the two are never shown side by side |
| Refuel before a run | partial | yes | no | Equipment desk shows `FuelPct` (`equipment-desk.tsx:775-782`) and `refuel` is a machinery tool (`src/farmbench/tools/registry/machinery-logistics.ts:828-840`); the haul wizard never checks reserve |
| AI haul job view | no | no | partial | Cockpit shows a raw log, decision timeline and recent decisions (`src/_astro/src/islands/AIScreen.tsx:759-820`, `:951-992`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **Gates are surprises.** A haul can be refused for a CDL, frost axle or gross weight after the player has picked a lot; the refusal data exists (`registry-work-order-activation.ts:404-409`) but no pre-flight row explains it.
- **No driver or truck choice.** The wizard picks a lot and a booking; the hand and machine are auto-bound or typed elsewhere, so "who is driving" is never a decision.
- **Queue is a number, not a plan.** `queueDays` is printed but the position, ETA range and leave-now/wait advice are absent, and the hourly queue cost (`protocol.ts:745`) is never shown.
- **No load stages.** The player cannot watch loading -> queued -> unloading -> settled, so the wait has no shape.
- **Frost and weight are unteachable.** The frost season lowers the axle limit but nothing in the UI names the months or the limit.
- **Contractor and hired driver blur.** Both live under different desks with no shared comparison, so the player cannot see the two economies side by side.
- **Driver wear is invisible.** Fatigue, hours and late deliveries are not on any driver card.

## Proposed UX

- **Haul run planner (4 steps):** Load -> Destination -> Driver & truck -> Review, each a compact card with a persistent right-hand summary (`Net est. $X`, `Queue 45-70 min`). One planner serves the grain lot, bin and haul board entries.
- **Gate checklist:** pass / warning / blocked rows, each with a one-line reason and a fix link: `Driver skill 0.7 - pass`, `CDL or farm exemption: 18 km - inside 150 mi - pass`, `Payload 24.5 t of 25 t - warning`, `Frost season: axle limit lower until April - blocked -> Adjust load`, `Fuel reserve 12 L left - warning -> Refuel`, `Elevator hours: closes in 2 h - warning`.
- **Driver card:** skill, licence badge (`CDL`, `Farm exemption`), wage, hours today, fatigue and this season's hauls and late deliveries, with `Certify` and `Schedule`.
- **Queue board:** current queue length, average wait, your position, an ETA range and a `Leave now` / `Wait` recommendation; the hourly queue cost is stated as `Queue cost ~$Y/h` from the published elevator view.
- **Load tracker:** a single timeline per run (`Loading`, `Queued`, `Unloading`, `Settled`) with timestamps and a ticket link when settled; the truck animation is optional, the stages are not.
- **Custom haul in the same planner:** a `Need more capacity` switch adds a clearly labelled `Custom haul` card with its own quote, window and crew-days, never merged into the driver's rows.
- **Empty state:** `No grain ready to haul. Harvest or dry a lot first.` with `Open storage` and `Book a delivery`.
- **Primary flow:** the lot says `Ready to move` -> the planner opens -> the gate checklist settles each row -> the player adjusts the load until the axle row clears -> the queue card recommends leaving now -> the run card advances to Settled -> the ticket appears in the tracker and the records list with the net matching the estimate within the labelled band.

## Data and server needs

- Surface `crewReadiness` haul fields in `TurnContext`: `activeLoad` (order, bushels, weightLb, dest, usableFuelL), `queuedHauls`, `blockedHauls` (code, reasons, enablingTool) and `cdlExemptMiles` (`src/farmbench/engine/observe-views.ts:3986-4104`).
- Expose the typed `ElevatorView` queue fields (`queueDays`, `queueCostCentsPerHour`, `handlingCentsPerBu`, `freightCentsPerKm`) to the planner, not only the sales desk (`src/_elysia/app/src/protocol.ts:738-746`).
- Add a typed work-order view for haul orders with `status`, `progressPct`, `pausedReason`, `operatorId`, `machineId` and `effectData` (`src/farmbench/engine/observe.ts:1650-1690`).
- Include machine fuel `fuelTankL`, `fuelCapacityL`, `fuelPct` and `winterDiesel` from `MachineView` (`protocol.ts:1043-1046`) in the planner's fuel row.
- Return the distance used for the exemption check from the engine (`haulDistanceKmForDest`, `task-assignments.ts:283-291`) so the UI never invents a map ruler.
- Type the activation refusal codes (`REGULATORY_BLOCK`, `AXLE_FROST_LIMIT`, `GVW_BREACH`, `PAYLOAD_EXCEEDED`) with their thresholds and enabling tools (`registry-work-order-activation.ts:404-409`; `observe-views.ts:4036-4045`).

## Accessibility

- The planner is keyboard-operable with Enter to advance and Esc to leave; the summary is a polite live region.
- Gate rows use icon plus text (`pass`, `warning`, `blocked`), never colour alone.
- Weight and distance units switch between `lb/t` and `miles/km` in Settings while the underlying value stays exact.
- Long queue waits are shown as both a time and a range (`45-70 min`).
- Reduced motion removes the truck animation from the tracker; the timeline remains.
- The queue board can be read as a table as well as a visual lane.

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
- **Confusing a contractor haul with a hired driver** - prevention: contractor jobs are labelled `Custom haul` with their own cost; recovery: the planner shows both side by side, never merged.
- **Reading the estimate as the settled ticket** - prevention: the estimate is tagged `Est.` and the band is labelled; recovery: the settled receipt reconciles line by line.

## Emotional experience and pacing

- **Before:** the satisfaction of a full bin ready to move.
- **During:** attention on the checklist and the queue, with one clear decision at a time.
- **After:** relief when the ticket settles exactly as previewed.
- **Peak and ending:** the settlement ticket is the peak and the ending together. Remove the feeling that a legal limit is a surprise.

## Juice and feedback moments

- **Gate checklist resolves** (level 1): rows settle pass, warning or blocked with a fix link; reduced motion: all at once; sound: none.
- **Load settled** (level 2): the tracker advances from queued to unloading and the ticket appears; reduced motion: the timeline jumps to the final state; sound: none.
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
- [ ] The result is visible in the journal/inbox and inspectable.

## Core dependencies (out of scope)

- Road distance, axle and GVW enforcement, frost-season dates, queue draws and the exact exemption radius are engine rules; the UX displays and explains them.
- Per-diem is explicitly not simulated; no per-diem line belongs on the driver's pay.
- Contractor pool sizing and regional rates are engine-side; the planner shows only the quote and availability the engine publishes.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - **Gates are surprises.** A haul can be refused for a CDL, frost axle or gross weight after the player has picked a lot; the refusal data exists (`registry-work-order-activation.ts:404-409`) but no pre-flight row explains it. - still open
  - **No driver or truck choice.** The wizard picks a lot and a booking; the hand and machine are auto-bound or typed elsewhere, so "who is driving" is never a decision. - still open
  - **Queue is a number, not a plan.** `queueDays` is printed but the position, ETA range and leave-now/wait advice are absent, and the hourly queue cost (`protocol.ts:745`) is never shown. - still open
  - **No load stages.** The player cannot watch loading -> queued -> unloading -> settled, so the wait has no shape. - still open
  - **Frost and weight are unteachable.** The frost season lowers the axle limit but nothing in the UI names the months or the limit. - still open
  - **Contractor and hired driver blur.** Both live under different desks with no shared comparison, so the player cannot see the two economies side by side. - still open
  - **Driver wear is invisible.** Fatigue, hours and late deliveries are not on any driver card. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
