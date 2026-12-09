# Grain truck + trailer (25 short tons) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-07-grain-truck-25t.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - hauling exists as `haul_load` after a separate delivery booking, and the result carries queue and settlement details into the inbox, but the load dialog with axle/GVW/frost/exemption checks, the compliance chip and the queue view are absent.

## What the prompt asks for

- Move grain from field to bin or elevator reliably and legally.
- Make load limits real: 25-ton payload, 80,000 lb GVW, axle limits, spring frost restriction.
- Make compliance legible: the 150-mile CDL farm exemption and what happens outside it.
- Show time and fuel costs: elevator queue wait, 0.35 L/km burn, 300 L tank.
- Keep the truck's wear, service and resale visible.
- Preview all weights and the exemption status before dispatch; block an overweight load with the exact reduction.
- Show the settlement ticket (grade, moisture, dockage, freight, net) after unload.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plan and dispatch a haul | partial | partial | partial | `haul_load` specialist tool; requires a same-day `schedule_delivery` booked first (`src/farmbench/tools/registry/logistics.ts:952`) |
| Load preview with tons/axle/GVW | no | partial | no | Tool result details include weights; no pre-dispatch dialog |
| Compliance chip / overweight block | no | partial | no | Server code and message in the journal (`language.ts`); no chip or reduction number |
| Frost restriction and CDL exemption | no | no | no | Not surfaced; `WeatherView.days` has `tMinC` |
| Elevator queue view before dispatch | no | no | no | Queue wait is returned only after the haul (`queueWaitHours` in the result) |
| Settlement ticket | no | partial | no | Inbox text (`journal-panel.tsx#InboxTab`) |
| Truck card (condition, payload, fuel) | no | partial | no | `holdings-card.tsx#machineRows` condition/down only |
| Refuel / repair / sell | partial | partial | no | Generic machinery forms |

## Gaps

- `haul_load` and `schedule_delivery` are two unrelated forms; the dependency ("book a delivery first") is hidden until the haul fails.
- No load dialog computes tons, per-axle weight bars, GVW bars or the exemption check before dispatch.
- Frost restrictions and the 150-mile CDL exemption are not explained anywhere; the player only sees a rejection.
- Queue wait is post-hoc; there is no per-buyer queue card or alternate-buyer suggestion before choosing a destination.
- The settlement ticket is plain text; grade, moisture, dockage, freight and net are not presented as a ticket.
- Truck fuel, km to service and resale value are not on any card (`TurnContext.machines` has five fields).

## Proposed UX

- **Haul card** on full grain lots: source lot, destination, bushels, computed tons, per-axle weight bars, GVW bar, distance and a compliance checklist (GVW, axle, frost limit, CDL exemption) with a green/amber/red chip in text.
- **Load dialog**: bushels input, live tons/axle/GVW, "reduce by N bu" when overweight, and a frost-months banner.
- **Elevator queue card**: buyer, wait estimate, capacity and "try another buyer".
- **Haul ticket** in the inbox: gross weight, grade, moisture, dockage, freight, net.
- **Truck card**: condition, hours, 25-ton payload, fuel gauge, km to service, resale.
- Primary flow: full bin -> Haul card -> choose destination -> load preview (legal/illegal) -> schedule delivery + dispatch in one confirm -> queue wait -> unload -> ticket -> repeat.

## Data and server needs

- Extend `TurnContext.machines` with payload tons, fuel L, burn L/km, km to service and condition; type it in `src/_elysia/app/src/protocol.ts`.
- Project elevator queue and buyer capacity from the observation (the haul result already computes `receivingDestinationCapacities`), so the queue view can be shown before dispatch.
- Return axle/GVW/frost/exemption checks and the exact overweight reduction in preview results; the tool already computes these values.
- Link `schedule_delivery` into the haul flow server-side or as one previewed plan entry (the plan tray can hold the two calls).
- Reuse `WeatherView.days` for frost months; keep seed redaction.

## Accessibility

- Weight bars have numeric labels; compliance states use text + icon.
- Keyboard path through load, confirm and ticket; dialogs use `useFocusTrap`.
- Units are explicit: bu, tons, lb, mi, L; reduced motion keeps queue updates text-only.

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
