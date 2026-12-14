# Grain truck + trailer (25 short tons) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-07-grain-truck-25t.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Book -> Haul -> Settle chain, elevator queue numbers and an estimate ticket exist, but the truck is never a unit with payload, axle, GVW, frost or CDL checks in the interface, so the legal-load craft at the center of the prompt is invisible until the engine refuses.

## What the prompt asks for

- Move grain from field to bin or elevator reliably and legally.
- Make load limits real: 25-ton payload, 80,000 lb GVW, axle limits, spring frost restriction.
- Make compliance legible: the 150-mile CDL farm exemption and what happens outside it.
- Show time and fuel costs: elevator queue wait, 0.35 L/km, 300 L tank.
- Keep wear, service and resale visible.
- Guided Farm: a Haul card on full lots, a Truck card in Holdings, a Compliance chip on the haul dialog.
- Manual: haul work order, load dialog with weight/axle/GVW checks, elevator queue view, refuel, repair, auction.
- AI cockpit: load planning, compliance checks, queue handling and unload decisions.
- Core loop: notice a full bin and an elevator order, choose destination and load, confirm a load preview, see the truck leave/wait/unload/return with a settlement ticket, then repeat, refuel, service or sell.
- Failure handling: overweight blocked with the reduction needed, out-of-exemption options, frost split load, long queue alternatives, empty tank/breakdown/lien reasons, and a rejected haul leaves grain where it was.
- Accessibility: numeric labels on weight bars, text+icon compliance, keyboard path, explicit units (bu, tons, lb, mi, L), text-only queue updates under reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Haul chain: book -> haul -> settle | partial | partial | partial | Stage mapping and next action (`haul-plan.ts:8-23`) in the wizard (`haul-settle-wizard.tsx:29-59,131-241`); actions at `action-catalog.ts:475-501` |
| Truck card: payload, tank, condition, service, resale | no | partial | no | `MachineView` has fuel, odometer, resale (`protocol.ts:1043-1050`); no payload or axle fields; dossier (`equipment-desk.tsx:758-1264`) |
| Load dialog with payload and axle weights | no | no | no | No component; the engine gate computes payload, GVW and per-axle weight (`crop-haul.ts:383-457`) |
| GVW bar (80,000 lb) | no | no | no | Engine limit only (`crop-haul.ts:423-435`) |
| Spring frost axle restriction | no | no | no | Engine month-based limit and refusal (`crop-haul.ts:437-451`; `calibrated-livestock.ts:578`) |
| CDL 150-mile farm exemption check | no | no | no | Engine constant and gate (`task-assignments.ts:214-215,307-345`); never surfaced |
| Compliance chip (legal / near / overweight) | no | no | no | No component or projection |
| Elevator queue view with alternatives | partial | partial | no | Queue days and booked/capacity (`haul-settle-wizard.tsx:121-126`); server also has queue cost (`protocol.ts:738-747`) |
| Settlement ticket: grade, moisture, freight, net | partial | partial | no | Estimate rows and net (`haul-plan.ts:31-73`; `haul-settle-wizard.tsx:96-105`) |
| Refuel dialog with yard tank and prices | partial | partial | partial | `refuel` specialist tool (`machinery-logistics.ts:831`) |
| Repair / auction preview | partial | partial | no | Repair quote and auction dependents (`equipment-desk.tsx:1041-1074,1281-1322`) |
| Loaded breakdown recovery | no | no | no | No haul-context banner or transfer option |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The load dialog does not exist. The engine gates a load on truck payload, 80,000 lb GVW and the spring frost per-axle limit (`crop-haul.ts:383-457`), but the dashboard only offers a generic `haul_load` form; the player cannot see weight accumulate as bushels change.
- The compliance chip is absent: `PAYLOAD_EXCEEDED`, `GVW_BREACH` and `SPRING_FROST_AXLE_LIMIT` come back as refusals with numbers (`crop-haul.ts:415-451`) instead of a live green/amber/red state with the exact reduction.
- The CDL exemption is invisible: the engine knows the 150-mile radius and gates haul/transport activation (`task-assignments.ts:214-215,307-345`), but no screen shows distance or "hire a commercial hauler".
- The truck is not a unit in the UI: payload, axle count and GVW live in the catalog and engine (`equipment.json:250-276`; `crop-haul.ts:351,412-421`), while `MachineView` carries only fuel, odometer and resale (`protocol.ts:1043-1050`).
- The queue view is thin: the wizard prints `queueDays` and booked units (`haul-settle-wizard.tsx:121-126`) but not the freight, queue cost per hour or alternate buyers that the server already projects (`protocol.ts:738-747`).
- The estimate ticket is not reconciled to the settled one: `haulEstimate` multiplies quantity by net quote minus handling (`haul-plan.ts:35-73`), while grade, moisture, dockage and freight arrive later with no before/after comparison.
- Refuel is a raw tool form (`machinery-logistics.ts:831`), with no yard-tank level, per-litre price or delivery/bulk discount shown.
- A loaded breakdown has no special recovery path: no repair/contractor/transfer choice, and no statement that grain stays on the truck.

## Proposed UX

- **Truck card** in Holdings: unit id and nickname, condition ring, hours/km, `25 t payload`, 300 L fuel gauge, km to service, resale value and `Refuel`/`Repair`/`Auction` verbs.
- **Haul card** on a full lot or combine tank: source lot, destination picker with distance, elevator queue estimate, and a primary `Plan haul` button.
- **Load dialog** (the centerpiece): a bushels stepper; live `tons`, `GVW` and three per-axle bars with numeric labels; the frost banner in frost months ("spring frost restriction: axle limit 14,000 lb"); a distance line with a CDL chip (`Inside 150-mile farm exemption` / `Commercial hauler or shorter trip needed`); fuel estimate at 0.35 L/km; and a compliance chip that reads `Legal load`, `Axle near limit`, or `Overweight - remove 210 bu`.
- **Queue card**: buyer, estimated wait, capacity used, queue cost in dollars, and two alternate buyers with their waits; a `Divert` action while the truck is in transit.
- **Settlement ticket**: gross weight, grade, moisture, dockage, freight, queue time and net, with the estimate shown beside each settled line and a stale marker when the quote expired.
- **Refuel dialog**: yard tank level, litres, price per litre with delivery and bulk discount rows, and the resulting fuel gauge.
- **Primary flow:** full lot -> Haul card -> load dialog (weights + compliance) -> dispatch -> queue/divert -> settlement ticket -> refuel or service -> next haul.
- **Failure recovery copy:** every refusal keeps the entered bushels and offers the trim-to-legal stepper, the split load, the alternate buyer or the commercial hauler.

## Data and server needs

- Extend `MachineView` (`protocol.ts:1018-1053`) with `payloadTons`, axle count, GVW limit and the current spring axle limit, sourced from the catalog and calibrated constants (`equipment.json:250-276`; `crop-haul.ts:351,412-451`).
- Add a typed `HaulLoadView`: capacity in bushels, current load bushels, tons, GVW, per-axle weight, frost limit, one-way distance in miles, CDL exemption verdict, fuel estimate, queue estimate and settlement estimate.
- Surface `haulLoadGate` verdicts (`crop-haul.ts:383-457`) and `cdlGateForHaul` (`task-assignments.ts:318-345`) in the action `reason`/preview details, with the numeric reduction needed.
- Project the full `ElevatorView` (`protocol.ts:738-747`) - slots, booked units, `queueDays`, `freightCentsPerKm`, `queueCostCentsPerHour` - into the queue card rather than only queue days.
- Add named preview details for `haul_load`, `settle_elevator`, `refuel` and `sell_machine`; keep seed redaction in `observation.ts`.
- No new route: the session context and existing market tools already carry the data (`sessions.ts:40-178`).

## Accessibility

- Weight bars are text-first: "GVW 62,400 / 80,000 lb (78%)", "Steer axle 12,100 / 14,000 lb"; each bar has `aria-valuetext` and a visible number.
- Compliance states pair icon and words (check, triangle, stop), never color alone; a changing state is announced politely.
- Units are explicit everywhere: bu, tons, lb, mi, L, L/km, $.
- Keyboard path: Haul card -> load stepper (arrows, Page Up/Down for 10) -> compliance rows -> destination -> `Dispatch`.
- Reduced motion keeps queue and ETA updates textual; the truck token move is dropped, not the status line.
- Tabular numbers, AA contrast, and no precision-only drag target: the bushels stepper is the primary control.

## Player mental model and learnability

- **Prerequisites:** the student knows grain moves from field or bin to an elevator and that a truck has a payload and a legal weight limit.
- **Likely misconception:** a 25-ton truck can carry 25 tons of anything anywhere. The load dialog shows payload, GVW, frost axle and CDL checks side by side so the first refusal is never a surprise.
- **First success:** complete one legal bin-to-elevator haul and read the settlement ticket with the GVW bar green.
- **Teaching order:** load weights -> axle/GVW -> frost restriction -> exemption distance -> queue strategy -> wear and service.
- **Safe practice:** an overweight load cannot be confirmed and a rejected haul leaves grain where it was, so the first attempts cost only time.

## Usability risks

- **Guessing the load size and hitting the axle limit** - prevention: per-axle and GVW bars update as bushels change with the exact overweight reduction; recovery: the stepper trims to the legal number.
- **Missing the CDL exemption limit** - prevention: the compliance chip shows the distance check before dispatch; recovery: "hire a commercial hauler or reduce distance" options.
- **Believing the queue estimate is a promise** - prevention: the wait is labeled an estimate from the buyer's card; recovery: the queue view offers another buyer or a divert during the haul.
- **Treating the frost axle limit as the normal limit** - prevention: in frost months the lower limit is labeled "spring frost restriction"; recovery: a suggested split load.

## Emotional experience and pacing

- **Before:** mild logistics tension - is the load legal and is the elevator busy?
- **During:** the wait at the scale, with time passing and a choice to divert.
- **After:** quiet satisfaction from a clean ticket and a fair settlement.
- **Peak and ending:** the scale ticket appearing is the peak; the net payment line is the ending. Remove the fear of a surprise rejection at the scale.

## Juice and feedback moments

- **Load weight bars** (level 1): axle bars fill and the GVW bar turns amber near the limit; reduced motion: numeric labels only; sound: none.
- **Truck departs** (level 2): the truck token rolls out of the yard and the queue timer starts; reduced motion: instant status line; sound: engine, opt-in.
- **Settlement ticket** (level 2): grade, moisture, dockage and net settle line by line; reduced motion: rows appear at once; sound: ticket print, opt-in.
- **Overweight refusal** (level 1): the GVW bar flashes once red with the reduction needed; reduced motion: static red bar with text; sound: none.

## Open questions

- Are axle weight bars understandable without a lesson on axle distribution, or is a simplified single limit better for students?
- How often does the frost restriction bind in a normal play season, and is it taught at the right moment?
- Should queue wait cost time only, or also a visible dollar cost of the driver's hours?

## Acceptance criteria

- [ ] A student can complete a legal haul from bin to elevator without reading JSON.
- [ ] Payload, GVW and axle weights are previewed and enforced before dispatch.
- [ ] The frost restriction and CDL exemption are explained where they apply.
- [ ] Queue wait is visible and has an alternative.
- [ ] The settlement ticket shows grade, moisture, freight and net.
- [ ] A rejected haul leaves grain and cash untouched.
- [ ] Truck state persists across save and year boundary.

## Core dependencies (out of scope)

- Axle/GVW limits, frost restrictions and exemption rules are engine/compliance logic (`crop-haul.ts:383-457`; `task-assignments.ts:214-345`).
- Elevator queues, grade and settlement are server-side (`protocol.ts:738-747`).
- Distance-based fuel accounting and default bushel weights are core mechanics.
- Used condition, lead time and starting-fleet values are catalog facts (`equipment.json:250-276`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: dealer browser/compare, machine identity page, calibration state, structure detail, loader bay, work-order receipt.
- **Still open** (this report's own Gaps):
  - The load dialog does not exist. The engine gates a load on truck payload, 80,000 lb GVW and the spring frost per-axle limit (`crop-haul.ts:383-457`), but the dashboard only offers a generic `haul_load` form; the player cannot see weight accumulate as bushels change. - still open
  - The compliance chip is absent: `PAYLOAD_EXCEEDED`, `GVW_BREACH` and `SPRING_FROST_AXLE_LIMIT` come back as refusals with numbers (`crop-haul.ts:415-451`) instead of a live green/amber/red state with the exact reduction. - still open
  - The CDL exemption is invisible: the engine knows the 150-mile radius and gates haul/transport activation (`task-assignments.ts:214-215,307-345`), but no screen shows distance or "hire a commercial hauler". - still open
  - The truck is not a unit in the UI: payload, axle count and GVW live in the catalog and engine (`equipment.json:250-276`; `crop-haul.ts:351,412-421`), while `MachineView` carries only fuel, odometer and resale (`protocol.ts:1043-1050`). - still open
  - The queue view is thin: the wizard prints `queueDays` and booked units (`haul-settle-wizard.tsx:121-126`) but not the freight, queue cost per hour or alternate buyers that the server already projects (`protocol.ts:738-747`). - still open
  - The estimate ticket is not reconciled to the settled one: `haulEstimate` multiplies quantity by net quote minus handling (`haul-plan.ts:35-73`), while grade, moisture, dockage and freight arrive later with no before/after comparison. - still open
  - Refuel is a raw tool form (`machinery-logistics.ts:831`), with no yard-tank level, per-litre price or delivery/bulk discount shown. - still open
  - A loaded breakdown has no special recovery path: no repair/contractor/transfer choice, and no statement that grain stays on the truck. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
