# Logistics driver - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-06-logistics-driver.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — the destination and estimate exist, the gate checklist does not.** `haul-plan.ts` projects a real destination board with slot capacity, bookings, fill status, queue days, handling, freight and queue-cost rates (`src/_astro/src/game/haul-plan.ts:78-214`), and `haulEstimate` builds an estimate-only ticket (quantity × net quote minus handling, with a moisture-drying offer) (`:27-76`). `HaulSettleWizard` steps through "Haul & settle" with that ticket and an elevator-queue line (`src/_astro/src/components/game/haul-settle-wizard.tsx:100-149`). `workerReadiness` even carries `cdlExemptMiles` (`src/_astro/src/game/crew-plan.ts:978,1024`) and the People desk prints "CDL-exempt within N mi" (`people-desk.tsx:437-439`). But the prompt's defining surface — a live gate checklist of driver licence, radius, payload, frost axle limit, gross weight, fuel reserve and elevator hours, each with a fix link — is absent. Worse, `destinationBoard` declares per-buyer distance, net estimates and receiving capacity **not published** (`haul-plan.ts:131-147`), so the planner cannot show "distance inside the exemption radius." Contractor hauling is also not visually separated in this flow.

## What the prompt asks for

- Make a haul from field/bin to buyer a guided, checkable plan instead of a leap.
- Show driver qualifications, truck legal limits and elevator hours before commitment.
- Teach compliance: CDL or valid farm exemption inside radius, payload, seasonal axle limits, gross weight.
- Make delay and fuel real: queue time and reserve are costs the player can plan around.
- Keep hired driving clearly separate from booking a contractor.
- Guided Farm Haul action, Haul run planner, driver card, elevator queue board; Manual logistics tools; AI haul job view with gate checklist, queue wait, fuel state and settlement.
- Planner stepper Load → Destination → Driver & truck → Review with persistent summary; gate rows with pass/warning/blocked, reason and fix link.
- Load bounded by payload, destination picker with distance/hours/queue, driver picker grouped by licence/fatigue/availability, truck defaults.
- Deal line on Review with net labelled `estimate`; settlement ticket replaces estimates with settled figures and the difference; in-dialog receipt.
- Accessibility: Enter advances, Escape leaves, summary is a live region, gate rows icon + text, switchable units, queue as range, reduced motion, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = end to end; **partial** = a projection or form exists but the decision-critical piece is missing; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Haul action on lots/bins with a planner | partial | partial | no | "Haul & settle" wizard (`haul-settle-wizard.tsx:100-105`); delivery stages (`haul-plan.ts:7-25`) |
| Gate checklist with pass/warning/blocked + fix link | no | no | no | No gate projection; `cdlExemptMiles` only shown as a badge (`people-desk.tsx:437-439`) |
| Driver skill / licence / fatigue picker | no | partial | no | Generic worker options with fatigue (`entity-options.ts:122-139`); no licence grouping |
| Load bounded by payload with live weight checks | no | no | no | No load field override; `haulEstimate` takes arbitrary quantity (`haul-plan.ts:37-42`) |
| Destination picker with distance, hours, queue | no | no | no | Distance explicitly not published (`haul-plan.ts:142-146`) |
| Elevator queue board with position + wait range | partial | yes | no | Slots with capacity/fill/status and `queueDays` (`haul-plan.ts:154-214`); no live position or wait range |
| Fuel reserve and refuel action | no | no | no | No fuel projection in the haul flow |
| Frost axle / GVW compliance | no | no | no | No axle/GVW fields in `action-fields.ts` |
| Freight + handling + net estimate before commit | partial | yes | no | `haulEstimate` ticket with handling/drying (`haul-plan.ts:27-76`; `haul-settle-wizard.tsx:116-149`) |
| Settlement ticket reachable from tracker and records | partial | partial | no | Tool receipt stage generic (`action-dialog.tsx:1043-1136`); no load tracker |
| Contractor haul labelled "Custom haul", separate | no | partial | no | Contractor tools exist (`action-catalog.ts`) but not in the haul planner |
| AI view of dispatcher decisions and failed gate | no | no | no | Decision trace groups tool calls (`decision-trace-panel.tsx:230-232`) |

## Gaps

- **No gate checklist.** Nothing in `haul-plan.ts` or `haul-settle-wizard.tsx` models licence, radius, payload, axle, GVW, fuel or elevator hours as checkable rows with a fix link. The prompt's "see every gate before you commit" is unmet.
- **Distance and net by buyer are explicitly absent.** `MATRIX_NOT_PUBLISHED` states that `get_elevator_matrix` ranks buyers by net revenue but the result is not projected into the turn context, and that "haul distances, moisture discounts and grade discounts are computed inside the elevator matrix tool" (`haul-plan.ts:131-147`). The radius-exemption gate cannot be shown without this.
- **Load is not bounded.** `haulEstimate` accepts any `quantity` (`haul-plan.ts:42`) and no `load` field override exists, so payload/axle/GVW cannot be enforced in the UI.
- **No driver/truck choice.** The wizard takes a lot and a booking, not a driver picker or a truck defaults rule (`haul-settle-wizard.tsx:100-149`); `cdlExemptMiles` is a badge, not a gate.
- **Queue is a day count, not a wait range.** `destinationBoard` publishes `queueDays` (`haul-plan.ts:205`) but no position or "45-70 min" range, and no "leave now / wait" recommendation.
- **No fuel state or refuel action** in the haul flow.
- **No contractor separation.** Contractor booking is a different tool family; the planner does not show "Custom haul" side by side with hired driving.
- **Raw ids.** Lots and deliveries appear as `lot?.lotId ?? '' → booking?.id ?? 'new delivery'` (`haul-settle-wizard.tsx:120`), and `entity-options.ts:141-156` appends ids to picker labels.
- **No load tracker or settled-vs-estimate difference.** The wizard ends at a generic receipt; there is no loading → queued → unloading → settled timeline with timestamps and a difference line.

## Proposed UX

- **Haul run planner** on `ChoreWizard` (`game-flows.tsx:216-295`) with steps Load → Destination → Driver & truck → Review and a persistent right-hand summary (reuse `SettlementTicket`, `haulEstimate`).
- **Gate checklist** as the spine of the planner: rows for driver skill, licence or exemption, distance inside the exemption radius, payload, axle limit in frost months, GVW, fuel above reserve, elevator hours. Each row is `pass`/`warning`/`blocked` with a one-line reason and a fix link that opens the exact step (`Certify`, `Choose another driver`, `Change buyer`, `Adjust load`, `Refuel`, `Rebook`). Reuse `SaleGateBanner`'s reason + remedy pattern (`sale-gate-banner.tsx:70-132`). The primary button states the first blocker on its face when disabled.
- **Load and pickers:** `load` a bounded number in the player's unit, default the bin's ready amount, max payload; destination picker with distance, hours and queue; driver picker grouped by licence/fatigue/availability with reasons; truck defaults to the least-loaded available one and driver to the first licensed-and-rested one, never a blocked default.
- **Review deal:** every gate state, expected queue wait as a range, fuel used vs reserve, freight, handling and net — all labelled `estimate` together with load and buyer named. Confirm becomes a run ticket with `load, buyer, driver, freight, net, queue position` that stays until dismissed; the tracker and records hold the same ticket, and settled figures replace estimates with the difference shown.
- **Load tracker:** loading → queued → unloading → settled with timestamps and a ticket link; rejected haul rolls back load, fuel and queue time with a visible reason.
- **Elevator queue board:** queue length, average wait, your position and a "leave now / wait" recommendation; show a labelled range (`45-70 min`) or `No estimate yet` with a timestamp, never `0 min`.
- **Contractor separation:** offer `Custom haul` in the same planner with its own cost/capacity and a distinct badge; never merge with hired driving.
- **Per mode:** Guided Farm makes the first haul short, inside the exemption radius, with the owner driving; Manual keeps the logistics tools and raw quote forms; the AI cockpit shows which load, which gate failed and what was tried next, with `humanizeTool` labels (`decision-trace-panel.tsx:48-50`), no juice.

## Data and server needs

- Publish the elevator-matrix result the UI needs: per-buyer `distanceMiles`, `hoursOpen`, `queueMinutes{low,high}`, `netEstimateCents`, `moistureDiscount`, `gradeDiscount`, and a `distanceInsideExemption` flag — currently declared not published (`haul-plan.ts:131-147`).
- Publish a per-run gate projection: `skill`, `licenceOrExemption`, `distance`, `payload`, `frostAxleLimit`, `grossWeight`, `fuelReserve`, `elevatorHours`, each with status/reason/enabling action.
- Publish truck `payloadKg`, `fuelLitres`, `reserveLitres` and a refuel action; publish load tracker stages with timestamps and a single settled ticket id so a second settlement is refused.
- Return a run receipt (load, buyer, driver, freight, net, queue position, settled vs estimate difference) into records/journal. Privacy: farm logistics and buyer terms are farm-private; keep them out of shared compare/report views; AI cockpit calls keep autonomy labels.
- No per-diem field — it is explicitly not simulated.

## Accessibility

- Planner operable by keyboard with Enter to advance and Escape to leave; the summary is a polite live region (`action-dialog.tsx:166,264`); gate rows use icon + text, never colour alone.
- Weight/distance units switchable between lb/t/miles/km in Settings while the underlying value stays exact (`ui-state.ts` persisted preferences); long queue waits shown as a time and a range; reduced motion removes the truck animation from the tracker while the timeline remains (`global.css:216-218,263-264`).
- The queue board is readable as a table as well as a visual lane (`ui/table.tsx`); at 360 px the stepper collapses to one column with no horizontal overflow and gate fix links keep 44 px targets; axe serious/critical clean; each gate row's accessible name is its requirement and pass/warn/blocked state, and the summary is a polite live region.

## Player mental model and learnability

- **Prerequisites:** the student knows grain must move from bin to buyer and can read a load.
- **Likely misconception:** any truck and driver can haul anywhere. Distance needs a CDL or exemption radius, frost months lower the axle limit, and the elevator has hours and a queue.
- **First success:** plan a haul on the gate checklist, see every row pass or warn, and receive the settlement ticket.
- **Teaching order:** haul action → gate checklist → queue estimate → load tracker → contractor fallback.
- **Safe practice:** the first haul is short, inside the exemption radius, with the owner driving and a small load.

## Usability risks

- **Unlicensed driver past the radius** - prevention: licence row blocks with distance and options; recovery: `Certify`, `Choose driver`, `Change buyer`.
- **Overloading the truck** - prevention: load step shows weight, axle and GVW live; recovery: `Adjust load` keeps the destination.
- **Ignoring frost axle limits** - prevention: frost warning names the months; recovery: reduce axle load on the same run.
- **Contractor vs hired driver conflated** - prevention: contractor jobs labelled `Custom haul` with own cost; recovery: planner shows both side by side, never merged.
- **Blocked gate behind a disabled button with no face reason** - prevention: primary button states the first blocker and the gate row keeps its fix link; recovery: fix link opens that exact step.
- **Missing queue estimate read as zero wait** - prevention: labelled range or `No estimate yet` with timestamp, never `0 min`; recovery: queue board refreshes.
- **Refuel disabled with no reason** - prevention: button reads "No fuel available — Buy diesel" with the action beside it; recovery: the fix opens the fuel purchase with focus returned.

## Emotional experience and pacing

- **Before:** the satisfaction of a full bin ready to move. **During:** attention on the checklist and the queue.
- **After:** relief when the ticket settles exactly as previewed.
- **Peak and ending:** the settlement ticket is peak and ending together. Remove the feeling that a legal limit is a surprise.

## Juice and feedback moments

- **Gate checklist resolves** (level 1): rows settle pass/warning/blocked with a fix link; reduced motion: all at once; sound: none — this is a decision surface, keep it at level 1.
- **Load settled** (level 2): tracker advances through queued → unloading and the ticket appears; reduced motion: timeline jumps to final state; sound: none.
- **Queue position moves** (level 1): position number and ETA range update; reduced motion: same; sound: none.

## Open questions

- Does the exemption radius make sense without a map ruler?
- Is the queue wait a cost to feel, or just a delay?
- Should a contractor haul appear on the same load tracker or its own board?
- How should the planner behave when the elevator matrix is not published — hide the gate or show `Not published` with a reason?

## Acceptance criteria

- [ ] A student can plan and send a legal haul without knowing what a CDL exemption is, because the planner explains it.
- [ ] Every blocked gate names a specific reason and a way forward.
- [ ] Queue wait and fuel reserve are shown before the player commits.
- [ ] A rejected haul never loses the load or mints freight revenue.
- [ ] Hired driving and contractor hauling are never visually or economically conflated.
- [ ] The settlement ticket is reachable from the load tracker and the records list.
- [ ] Load, destination and driver are pickers or bounded unit-labelled inputs with safe defaults; no id is typed as text.
- [ ] Every blocked gate names its reason on the row and on the button, with a fix link opening the right step.
- [ ] Pre-run net is labelled `estimate`; the settlement ticket replaces it with settled figures and the difference.
- [ ] No raw tool name, JSON, lot id, booking id or enabling-tool name appears on a player surface.
- [ ] The planner is axe clean, keyboard-complete (Enter advances, Escape leaves), overflow-free at 360 px.
- [ ] A test names that an unlicensed out-of-radius run is blocked and a rejected haul rolls back load and fuel.

## Core dependencies (out of scope)

- Road distance, axle and GVW enforcement, frost-season dates, queue draws and the exact exemption radius are engine rules (`src/farmbench/engine/...`); the UI displays and explains them.
- Per-diem is explicitly not simulated — do not add a per-diem line.
- Contractor pool sizing and regional rates are engine-side; the planner only shows the quote and availability the engine publishes.
- The elevator-matrix result and a per-run gate projection must be published before the UI can promise the distance/radius, net and queue-range behaviour described here; this report does not design that engine change.
