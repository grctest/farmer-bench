# Haul booking and queue - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/31-haul-booking-queue-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Delivery booking and hauling are real tools and the observation already exposes elevator slots, queue, freight and receiving hours, but there is no haul board, planner, calendar or missed-window feedback.

## What the prompt asks for

- An Elevator card with slot meters and a Haul planner.
- A delivery calendar and a missed-window notice.
- Destinations ranked by net return after freight and wait, not just posted price.
- A booking flow that reserves a daily slot and confirms it.
- A haul flow that shows the queue wait, then the ticket and settlement.
- A truck panel with available trucks, capacity, driver and current assignment.
- A queue view with estimated wait and its effect on settlement day.
- Warnings for remaining slots, a closing window and the standing cost of missing it.
- Recovery: rebook after a miss and rebuild standing.
- Honesty: freight and queue shown when ranking are the ones charged and experienced.
- The daily cap enforced on booking and hauling, with overbooks refused with a reason.
- The booked destination is the one that receives the grain.
- Journal/inbox results linked to the booking and ticket.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Elevator card with slot meters | no | no | no | `sales.elevator` in `src/farmbench/engine/observe.ts` has `slots`, `capacityUnits`, `bookedUnits`, `queueDays`, `freightCentsPerKm`, `queueCostCentsPerHour`, `operatingHoursPerDay`; unrendered |
| Haul planner ranked by net | no | partial | no | `get_elevator_matrix` is a specialist read tool (`src/farmbench/tools/registry/logistics.ts:798`) whose text result appears in the last-turn card |
| Book delivery window | no | partial | no | `schedule_delivery` is a generic `SchemaForm` tool with day/bushels/destination fields |
| Haul and watch queue | no | partial | no | `haul_load` is a generic form; queue wait appears only in the result text |
| Delivery calendar | no | no | no | No calendar component for deliveries |
| Truck panel | no | partial | no | Holdings lists machines with condition (`holdings-card.tsx`); no truck capacity/driver/assignment view |
| Missed-window notice and rebook | no | partial | no | Engine returns an error code; the toast/inbox text is the only notice |
| Journal/inbox link to booking and ticket | no | no | no | `JournalPanel` shows text without entity links |

## Gaps

- No elevator/haul surface exists in `src/_astro/src`; `action-catalog.ts` has no booking or hauling verbs.
- `sales.elevator` is not projected into `TurnContext`, and delivery bookings are not exposed as a list.
- `get_elevator_matrix`'s ranking exists only as text in Manual; no table or component renders it.
- Trucks and drivers are not modelled as a hauling resource in any UI; the machines list is generic.
- Standing changes from a missed window are not shown anywhere; `reputation` is skipped by `records.ts`.

## Proposed UX

- **Elevator card** (Guided Farm, Market group): per-destination rows with `3,000 of 5,000 bu left today`, `~40 min queue`, `Freight $0.08/bu` and net per bushel.
- **Haul planner dialog**: crop/quantity -> ranked destination table (`#1 Riverton: $5.12 headline, -$0.10 freight, -$0.04 wait = $4.98 net`) with a `Why this ranks first` expander; truck picker showing capacity and driver; day picker.
- **Delivery calendar**: a week strip with `booked`, `full` and `expired` as words plus tint.
- **Queue view** after booking: the load in line, estimated wait and `Settlement expected day 143`.
- **Missed-window notice**: `Window missed - standing -2. Rebook` with the standing effect explained.
- **Truck panel** (Holdings > Equipment): each truck with capacity, driver, assignment and `free`/`booked` state.
- **Overbook refusal**: inline `This day is full (5,000 of 5,000 bu booked). Next available day 144.` and no reservation.
- **Primary flow**: Elevator -> Rank -> choose destination -> book -> haul -> queue -> ticket -> settle.

## Data and server needs

- Project `sales.elevator` into `TurnContext`: slots (day, capacity, booked, available), queue days, operating hours, handling/freight, queue cost, `enablingTool`.
- Add delivery bookings (id, destination, day, bushels, status) and trucks/drivers to the context.
- Return a structured `get_elevator_matrix` ranking (buyer, headline, basis, freight, wait cost, net, capacity left) instead of prose.
- Include booking confirmation and queue outcome in `InboxEntryView.details`; expose standing deltas from missed windows.
- Redaction: keep competitor queue internals hidden; show the published queue estimate.

## Accessibility

- Slot meters and queue times carry numeric labels.
- Calendar windows use text states, not just tints.
- Tables provide a summary sentence (`Ranked by net: Riverton pays $0.12/bu more after freight`).
- Keyboard path: Elevator -> Haul planner -> destination -> day -> Book.
- Reduced motion disables truck movement animations.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Remaining daily slots, queue and freight are visible before booking.
- [ ] The daily cap is enforced on booking and hauling, and an overbook is refused with a reason.
- [ ] The destination ranking is used by the chosen booking and shows net after freight and wait.
- [ ] A missed window changes standing, and the change is visible.
- [ ] The player can rebook after a miss without losing the load.

## Core dependencies (out of scope)

- Daily elevator caps, queue throughput, freight rates and slot counts are engine and catalog calibration.
- Standing penalties and their effect on terms are marketing-channel rules.
- Truck capacity and driver availability come from machinery and labor systems.
