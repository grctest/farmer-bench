# Overhead reserve and capacity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/11-overhead-reserve-capacity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine derives a real per-phase overhead reserve, reserve-adjusted crew hours and truck bounds, and `get_action_capacity` reports most of them, but no dashboard surface shows a crew-hour bar, a reserve slice, truck-slot pips or a bind-or-queue footer.

## What the prompt asks for

- A Capacity board at the top of Work Orders: a crew-hour bar split into work and reserve, truck-slot pips, and a per-phase line "4 of 9 crew hours free, 1 truck slot".
- A reserve popover explaining what the reserve covers and how it was derived.
- A phase selector with four phases, each showing its own board.
- An order-dialog footer that repeats the binding limit and says "will bind" or "will queue".
- A live overload queue listing orders that exceeded a bound, with the reason and the phase they wait for.
- Hiring or dismissing crew changes the live numbers, and live state overrides the baseline.
- Honest "not available" states instead of a stale default dressed as live capacity.
- The student learns what an operating reserve is and why a farm keeps one.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crew-hour total and reserve visible | no | partial | partial | `get_action_capacity` returns `crewHours`, `overheadReserveHours`, `availableCrewHours`, `schedulableCrew` (`registry/scheduler.ts:192-330`), but it is a specialist tool with no curated entry (`action-catalog.ts:1250-1265`) |
| Reserve deducted from schedulable hours | yes (engine) | yes (engine) | yes (engine) | `overheadReserveHoursForState` (`scheduler/capacity.ts:533-565`), `reservePhaseShareHours` (`:601-613`), `availableCrewHours` (`:615-629`), `crewHoursAfterReserves` (`:631-651`) |
| Reserve explained to the player | no | no | no | No reserve copy in `glossary.ts` (only Crew day `:381-386` and Fatigue `:388-392`), `hints.ts`, `suggestions.ts` or `language.ts` |
| Truck-slot pips and bound count | no | no | no | `phaseCapacity` derives `truckHours` (`capacity.ts:521`) and dispatch gates on truck slots (`scheduler/index.ts:802-825`), but the capacity tool reports only `trucks: resources.trucks`, never bound or free slots |
| Per-phase selector | no | no | no | `get_action_capacity` takes no phase argument and always reads `state.clock.phase`; the desk shows the phase as a badge only |
| Bind-or-queue preview in the order dialog | no | no | no | `start_work_order` and `activate_work_order` have no dry-run argument (`registry/scheduler.ts:340-575`); `ActionDialog` has no capacity footer |
| Queue under overload, with reason | partial | partial | partial | Dispatch queues with `queueWorkOrder(order, 'phase_capacity')` (`scheduler/index.ts:822-824`); the only player view is the per-machine Booking board status list (`equipment-desk.tsx:1145-1160`) |
| Overload queue list | no | no | no | No component reads queued orders as a queue; `workOrders` is typed `unknown[]` (`protocol.ts:1201`) |
| Hire/dismiss updates the numbers | no | no | no | `WorkforcePanel` shows headcount, skill, wage, fatigue and morale (`workforce-panel.tsx:76-130`) but no hours or reserve effect |
| Live state overrides the baseline | partial | partial | partial | `capacityResourcesForState` prefers live crew/machines/trucks (`capacity.ts:362-421`), yet no UI shows which number is live |
| Honest unavailable state | no | no | no | Nothing renders capacity, so no stale-vs-live distinction can be seen |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/_astro/src/components/game/` has no Capacity board. The reserve, schedulable crew hours and truck slots are engine-only.
- `get_action_capacity` already returns `windowHours`, `crewHours`, `overheadReserveHours`, `overheadReserveHoursPerDay`, `availableCrewHours`, `crew`, `machines`, `trucks`, `boundMachines`, `schedulableMachines`, `schedulableCrew`, `queued`, `active` and `pausedOrders` (`registry/scheduler.ts:232-330`), but the primitive-only envelope summary (`manager.ts:273-285`) keeps only scalar keys and drops the nested `pausedOrders`, `apiaryChoreCapacity` and `livestockChoreCapacity`.
- Truck-slot usage is enforced in dispatch (`scheduler/index.ts:802-825,1241-1246,1698-1706`) and counted by `boundTruckSlots` (`:521-540`), but the capacity tool has no `schedulableTrucks` field, so even Manual cannot see it.
- `src/_astro/src/game/plan-tray.tsx:28-60` summarises a plan as chores, calls and rounds only; there is no capacity line before "Run plan".
- `src/_astro/src/game/action-catalog.ts:1250-1265` files every uncurated tool under "specialist"; `GameScreen.tsx:865-880` hides those groups inside the "More chores" details, so capacity is three clicks deep.
- The observation already publishes a small capacity block - `active`, `queued`, `paused`, `machineSlots`, `crewSlots`, `serviceableTrucks` (`observe-views.ts:4667-4680`) - but `TurnContext` carries no capacity field, so the dashboard cannot read it.
- No copy anywhere says the reserve pays for chores, repairs and the unexpected, so the reserve can only feel like a hidden tax.

## Proposed UX

- **Capacity board (top of the Work Orders card):** one crew-hour bar with two labelled segments, "work" and "reserve", a caption "12 h total - 3 h reserve = 9 h schedulable", and truck pips "1 of 2 bound" beside it. A phase tab row (Morning / Afternoon / Evening / Night) switches the board and announces the current phase.
- **Reserve slice popover:** click the reserve segment for "The reserve pays for chores, repairs and the unexpected. It is kept out of every phase's schedulable hours. Today: 2 workers + 1 machine -> 3 h." The derivation names its inputs; it is care, not a tax.
- **Order footer:** under the confirm button, "This phase: 4 h free - this order needs 2 h. It will bind." or "No hours free - it will queue. The reserve is kept for chores." The number that decides it is always shown.
- **Truck detail:** each pip names the order holding it ("T-01 - haul #18, returns this phase") and an empty pip says "free".
- **Overload queue:** a collapsed list under the board of waiting orders with position, needed hours, the bound that stopped them ("crew hours", "truck slot") and the phase they wait for; each row links to the order.
- **Hire/dismiss preview:** "Hire Maya: total +8 h, reserve +1 h, schedulable +7 h" before confirm, so the true gain is visible.
- **Source labels:** every number carries "live crew" or "baseline default"; when the engine cannot compute one, the value reads "not available" with the reason, never a default.
- **Capacity recap:** at day close, a small line "Planned 7 of 9 h, kept 3 h reserve, used 1 of 2 truck slots".
- **Empty state:** "No crew hired yet. Hire a crew to unlock scheduling."
- Primary flow: read the board -> pick an order -> read the footer -> confirm bind or queue -> watch the bar and pips update or the order enter the queue -> plan the next phase around the reserve.

## Data and server needs

- Add a `CapacityView` to `TurnContext` from the existing observation capacity block (`observe-views.ts:4667-4680`) extended with `crewHours`, `reservePhaseHours`, `schedulableCrewHours`, `truckSlots`, `boundTruckSlots` and `freeTruckSlots`.
- Surface `capacityTruthView` (`capacity.ts:989-1030`) in the turn protocol so the UI shows the same `dispatchSlots` the scheduler binds, including `governingConstraint` per order.
- Type `workOrders` as a `WorkOrderView` (`protocol.ts:1201`) carrying `status`, `priority`, `queueRank`, `pausedReason`, `progressPct` and `effectData`.
- Keep the nested `get_action_capacity` payload (`pausedOrders`, per-operator chore hours) in the tool result projection instead of dropping it in `primitiveDetails` (`manager.ts:273-285`).
- Add a per-order dry-run (`acceptsDryRun`) to `start_work_order`/`activate_work_order` (`registry/scheduler.ts:340-575`) so the footer can quote the engine's own bind-or-queue verdict; until then the footer must label its read as an estimate.
- The reserve derivation, truck bounds and binding decision stay engine authority (`capacity.ts`, `scheduler/index.ts`); the UI only displays them.

## Accessibility

- The crew-hour bar has a text equivalent ("9 of 12 h schedulable, 3 h reserve") and never relies on segment width or colour.
- Truck slots are pips plus a count ("1 of 2"), with each pip carrying an accessible name.
- Hours and slots use tabular figures with units ("3 h", "9 h"); the phase selector is a real tab list, keyboard-operable, with `aria-selected` on the current phase.
- The reserve popover is focus-managed, dismissible with Escape and announced politely.
- Reduced motion: bars and pips update instantly; no filling animation is required.
- Sound is opt-in: a soft notch when a slot binds and a calm low tone when an order queues.

## Player mental model and learnability

- **Prerequisites:** the student knows crew and machines do the work and that a day has phases.
- **Likely misconception:** "The crew hours I see are the hours I can schedule." The reserve segment and the "9 h schedulable" caption correct it before the first order.
- **First success:** placing an order that binds exactly when the board said it would.
- **Teaching order:** total hours -> reserve -> schedulable -> truck pips -> bind or queue -> overload queue -> planning a day around the reserve.
- **Safe practice:** Practice mode; a queued order can be cancelled and the board returns to its prior state.

## Usability risks

- **Reported capacity exceeds what binds** - prevention: the board reads the scheduler's own `dispatchSlots` (`capacity.ts:989-1030`), and a mismatch is reportable with phase and order id; recovery: "Refresh" re-reads live state.
- **The reserve is invisible** - prevention: a labelled segment plus popover, repeated in the order footer; recovery: the caption always shows total, reserve and schedulable together.
- **Over-ordering silently over-binds** - prevention: dispatch queues rather than over-binds (`scheduler/index.ts:822-824`) and the dialog says so; recovery: the overload queue lists every waiting order with its reason.
- **Trust risk - a stale default is shown as live capacity** - prevention: every number is labelled live or baseline, and uncomputable values say "not available"; recovery: a refresh action and a mismatch report.

## Emotional experience and pacing

- **Before:** planning - the day's work is ahead and the board reads like a clean desk.
- **During:** clear-eyed constraint while the bar fills; the reserve reads as care for the farm, not a penalty.
- **After:** satisfaction when the plan fits exactly, patience when the queue is honest.
- **Peak and ending:** the peak is a fully bound phase that still keeps its reserve; the ending is the day's capacity recap. Remove the frustration of a hidden limit.

## Juice and feedback moments

- **Slot binds** (level 1): the bar advances one notch and a truck pip clicks; reduced motion: instant fill; sound: a soft notch, opt-in.
- **Reserve binds** (level 2): the reserve segment pulses once and the queue notice appears; reduced motion: static notice; sound: a gentle low tone, opt-in.
- **Phase fully planned** (level 2): the board settles with hours and slots aligned and the caption turns to a check; reduced motion: final board; sound: a short planning chime, opt-in.

## Open questions

- Should the reserve be a fixed number, a percentage, or a player setting?
- Should a student be able to override the reserve for a big push, and what would that teach?
- Is truck capacity a separate resource or a machine subtype in the player's mind?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The reserve is visible and deducted from every phase's usable hours.
- [ ] Reported crew hours and truck slots match what the scheduler can bind.
- [ ] Extra orders queue rather than over-bind, and the queue names its reason.
- [ ] Live state overrides capacity defaults, and the source of each number is labelled.
- [ ] Unavailable capacity numbers show an honest state, never a stale default.

## Core dependencies (out of scope)

- The engine owns capacity derivation, the overhead reserve, crew-hour slots and truck bounds (`capacity.ts`, `scheduler/index.ts`); the UI displays them and never grants a slot itself.
- Hiring, morale and compensation determine the live crew; the board reflects the resulting state.
- The scheduler's binding decision is engine authority; the UI can only report bind or queue.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/components/game/` has no Capacity board. The reserve, schedulable crew hours and truck slots are engine-only.
  - `get_action_capacity` already returns `windowHours`, `crewHours`, `overheadReserveHours`, `overheadReserveHoursPerDay`, `availableCrewHours`, `crew`, `machines`, `trucks`, `boundMachines`, `schedulableMachines`, `schedulableCrew`, `queued`, `active` and `pausedOrders` (`registry/scheduler.ts:232-330`), but the primitive-only envelope summary (`manager.ts:273-285`) keeps only scalar keys and drops the nested `pausedOrders`, `apiaryChoreCapacity` and `livestockChoreCapacity`.
  - Truck-slot usage is enforced in dispatch (`scheduler/index.ts:802-825,1241-1246,1698-1706`) and counted by `boundTruckSlots` (`:521-540`), but the capacity tool has no `schedulableTrucks` field, so even Manual cannot see it.
  - `src/_astro/src/game/plan-tray.tsx:28-60` summarises a plan as chores, calls and rounds only; there is no capacity line before "Run plan".
  - `src/_astro/src/game/action-catalog.ts:1250-1265` files every uncurated tool under "specialist"; `GameScreen.tsx:865-880` hides those groups inside the "More chores" details, so capacity is three clicks deep.
  - The observation already publishes a small capacity block - `active`, `queued`, `paused`, `machineSlots`, `crewSlots`, `serviceableTrucks` (`observe-views.ts:4667-4680`) - but `TurnContext` carries no capacity field, so the dashboard cannot read it.
  - No copy anywhere says the reserve pays for chores, repairs and the unexpected, so the reserve can only feel like a hidden tax.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
