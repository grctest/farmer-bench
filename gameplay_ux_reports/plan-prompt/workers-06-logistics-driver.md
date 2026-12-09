# Logistics driver - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-06-logistics-driver.md` against the current FarmBench dashboard.

## Verdict

Partially supported - hauling, elevator slots and settlements exist as Manual tools, but there is no Haul planner, gate checklist, driver card, queue board or load tracker.

## What the prompt asks for

- Make a haul from field or bin to buyer a guided, checkable plan instead of a leap.
- Show driver qualifications, truck legal limits and elevator hours before commitment.
- Teach compliance: CDL or farm exemption inside the radius, payload, seasonal axle limits and gross weight.
- Make delay and fuel real: queue time and fuel reserve are planable costs.
- Keep hired driving clearly separate from booking a contractor.
- Provide a Haul action on grain lots and bins, a Haul run planner, a driver card and an elevator queue board.
- Show a stepper (Load -> Destination -> Driver & truck -> Review) with a persistent summary.
- Provide a gate checklist with pass/warning/blocked rows, a one-line reason and a fix link for each gate.
- Show a load tracker (loading -> queued -> unloading -> settled) with timestamps and the settlement ticket link.
- Preview queue wait, unload window, freight and net proceeds; warn about frost axle limits, fuel reserve and closing hours.
- A rejected haul rolls back the load and any fuel or queue time it consumed.
- Offer failure recovery for no CDL, overload, frost axle breach, fuel reserve, queue timeout, no-show or quit.
- Support a standing "Hauling" duty with a simple allow-list (max distance, max load, minimum fuel).
- Keep contractor hauling in the same planner but labelled "Custom haul" with its own cost and capacity.
- In AI mode, show dispatcher decisions: load, failed gate, next attempt.
- Keyboard planner, icon-plus-text gates, switchable units, queue as table and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire a logistics driver | partial | partial | no | `workforce-panel.tsx` raw `hire_worker`; `action-catalog.ts` `hire-worker`; no licence status |
| Start a haul from a lot or bin | no | partial | no | `haul_load` and `haul_grain` exist in the tool registry and appear in `PlayScreen`'s tool browser; no Guided action or lot-level Haul button |
| Live gate checklist (skill, CDL, distance, weight, axle, fuel, hours) | no | no | no | No gate component; `SchemaForm` only renders the tool's input schema |
| Load adjustment with weight/axle/GVW checks | no | partial | no | Raw numeric fields in `SchemaForm`; no checked feedback |
| Refuel truck | no | partial | no | Fuel is a machine field; no truck card or refuel surface |
| Elevator queue board and slot booking | no | partial | no | `get_elevator_slots` is a Manual tool; no board, position or ETA |
| Haul tracker with settlement ticket | no | no | no | No tracker; results appear as `lastResult` code rows in `PlayScreen.tsx` |
| Contractor fallback as a separate labelled job | no | partial | no | Contractor tools exist in the registry but no planner distinguishes them |
| Preview of queue wait, fuel, freight and net | partial | partial | no | `PreviewResults` shows code, sections and primitive details only |
| Rejected haul rollback and recovery | partial | partial | no | Engine codes surface in `lastResult`; no recovery actions in the UI |
| AI dispatcher view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/game/action-catalog.ts` has no haul action and no grain-lot or bin target; hauling is reachable only as an uncatalogued specialist tool.
- `src/_astro/src/components/game/shop-dialog.tsx` and `holdings-card.tsx` show no grain-ready state, no "elevator window open" cue and no Haul verb on a lot.
- `src/_astro/src/components/forms/schema-form.tsx` renders raw fields with no gate rows, units, or pass/warning/blocked feedback.
- `src/_astro/src/islands/PlayScreen.tsx` shows only the last turn's code rows; there is no load lifecycle or settlement ticket.
- `src/_elysia/app/src/sessions/observation.ts` projects machines with condition and out-of-service only - no fuel, hours, GVW or truck capacity.
- `src/_elysia/app/src/sessions/manager.ts` preview cannot provide gate reasons because it only forwards `previewChanges` and primitive details from the dry run.

## Proposed UX

- **Haul action on grain lots and bins:** a lot row gets "Ready to haul" plus Haul. The planner opens as a four-step dialog.
- **Step 1 Load:** lot picker with quantity/tonnes, truck picker, and a live payload bar. Over-limit shows "18.4 t of 16 t legal payload" with Adjust.
- **Step 2 Destination:** elevator cards with hours, queue length, average wait and your standing. Contested slots show your position.
- **Step 3 Driver & truck:** driver cards with skill, licence badge (CDL / farm exemption / none), fatigue, and this season's hauls and late deliveries. Truck card shows fuel gauge with a reserve line and condition.
- **Step 4 Review:** persistent right-hand summary and the gate checklist - Driver skill, Licence/exemption, Distance inside radius, Payload, Axle limit (frost), Gross weight, Fuel above reserve, Elevator hours. Each row is Pass / Warning / Blocked with a reason and a Fix link (Certify, Adjust load, Refuel, Change buyer, Book tomorrow).
- **Confirm:** preview shows expected queue wait (as a range), unload window, freight and estimated net. The button is disabled while any gate is blocked, with the reason on the button title.
- **Load tracker:** a horizontal timeline Loading -> Queued -> Unloading -> Settled with timestamps; when settled, a ticket card with gross, deductions and net, linked from Records.
- **Queue board:** table of slots with who is queued, your position, ETA and a "leave now / wait" recommendation.
- **Contractor fork:** "Need more capacity?" opens a clearly labelled "Custom haul" panel with quote, availability and crew days, visually distinct from the hired-driver path.
- **Failure recovery:** a blocked card names the gate and offers the three fixes; a queue timeout keeps the load Ready and offers Rebook; a driver quit keeps the load and says "Driver unavailable. Reassign or hire."
- **Primary flow:** inventory lot says Ready -> Haul -> adjust load -> pick elevator -> pick driver/truck -> read gates -> Preview -> Confirm -> watch the tracker -> read the settlement ticket.

## Data and server needs

- Project truck data into `TurnContext.machines`: fuel level, capacity tonnes, GVW, axle limit, hours. `observation.ts` currently emits only machineId, name, condition, outOfService and repairTimeDays.
- Project grain lots with moisture, grade, quantity and ready-to-haul state; the inventory projection has productId, unit, quantity, value and lots.
- Add `drivers` or extend `workers` with licence status, certification expiry, haul history and late-delivery count.
- Add `elevator` projection: hours, capacity, booked units, queue, your position, standing and price multiplier (the observation slices already compute some of this in `observe-views.ts`).
- Add gate results to `PreviewResult.details` for haul tools; keep the engine's exact numbers authoritative.
- Add `GET /api/sessions/:sessionId/hauls` (active and settled) and a ticket link from `records`; reuse `/preview` for the gate check.

## Accessibility

- Planner is keyboard-operable: Enter advances, Esc leaves, the summary is a live region.
- Gate rows use icon plus text (Pass / Warning / Blocked), never color alone.
- Weight and distance units follow Settings (t/lb, km/miles) while values stay exact; money is aligned and consistently formatted.
- Queue waits show both a time and a range ("45-70 min"); the queue board is readable as a table.
- Reduced motion removes the truck animation from the tracker; the timeline remains.
- The confirm button is reachable before any destructive step and focus returns to the Haul trigger on close.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can plan and send a legal haul without knowing what a CDL exemption is beforehand, because the planner explains it.
- [ ] Every blocked gate names a specific reason and a way forward.
- [ ] Queue wait and fuel reserve are shown before the player commits.
- [ ] A rejected haul never loses the load or mints freight revenue.
- [ ] Hired driving and contractor hauling are never visually or economically conflated.
- [ ] The settlement ticket is reachable from the load tracker and from the records list.

## Core dependencies (out of scope)

- Road distance, axle and GVW enforcement, frost-season dates, queue draws and the exact exemption radius are engine rules. The UX displays and explains them.
- Contractor pool sizing and regional rates are engine-side; the planner only shows the quote and availability the engine publishes.
- Per-diem is explicitly not simulated; do not add a per-diem line to the driver's pay.
- Off-duty life is not simulated.
