# Overhead reserve and capacity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/11-overhead-reserve-capacity-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and the gap is narrower than it first appears. Work Orders now has a Capacity board with crew-slot and machine-slot pips, a serviceable-truck count and active/queued/paused totals (`src/_astro/src/components/game/work-orders-desk.tsx:152-219`), and it says openly "Crew-hour bar and overhead reserve are not published in the observation; schedulable trucks is not reported either" (`:203-206`). The engine's `get_action_capacity` tool already publishes `overheadReserveHours` and `overheadReserveHoursPerDay` (`src/farmbench/tools/registry/scheduler.ts:284-285`), but the served `CapacityView` drops them (`src/_elysia/app/src/protocol.ts:4347-4355`). So this is chiefly a projection/design gap, not an engine one. Bind-vs-queue decisions and the order footer are absent.

## What the prompt asks for

- Reported crew hours and truck slots match what the scheduler can bind this phase.
- The per-phase overhead reserve is shown and deducted, not hidden in a total.
- Crew-hour slots and machine/truck slots actually constrain dispatch.
- Live state overrides capacity defaults and the source of each number is labelled.
- Extra orders queue rather than over-bind.
- A Capacity board with a work/reserve crew-hour bar, truck pips and a per-phase line.
- An order-dialog footer naming free hours, the order's need and bind-or-queue with the deciding number.
- A reserve popover explaining what the reserve covers and how it was derived.
- An overload queue listing waiting orders with reason and phase.
- Crew members named as people, phases read as Morning/Afternoon/Evening/Night.
- Every number unit-labelled and source-labelled ("live" or "baseline"); missing is not zero.
- A test that schedulable hours equal total minus reserve and a hire raises the total without inflating the reserve-adjusted gain.

## Current UX support

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Capacity board exists | yes | partial | no | `work-orders-desk.tsx:152-219`; `protocol.ts:4347-4355` |
| Crew slots and machine slots | yes | yes | no | Pips with counts, `work-orders-desk.tsx:183-192` |
| Serviceable trucks count | partial | partial | no | "N serviceable truck(s)", `:193-196`; no bound/free split |
| Active / queued / paused totals | yes | yes | no | `:198-202` |
| Overhead reserve shown and deducted | no | partial | no | "not published" note, `:203-206`; tool publishes it, `registry/scheduler.ts:284-285` |
| Crew-hour bar split work/reserve | no | no | no | No bar; only slot pips |
| Bind-or-queue footer on order dialog | no | no | no | Generic action dialog, `action-dialog.tsx:506-560` |
| Overload queue with reason and phase | partial | partial | no | Queue list with priority/fairness, `work-orders-desk.tsx:291-354`; no capacity reason |
| Queue ordering by engine priority | yes | yes | no | `queueRows`, `:77-90` |
| Hire/dismiss from the board | partial | partial | no | `hire_worker` shortcut, `workforce-panel.tsx:15-28`, `:160-173` |
| Live source labelled | no | no | no | No "live"/"baseline" chip on any capacity number |
| Honest unavailable state | partial | partial | no | "Capacity not published by the observation", `work-orders-desk.tsx:161-166` |
| Per-phase selector | no | partial | no | Phase comes from `context.session.phase`; no board selector |
| Enabling tool link | yes | yes | no | "Open capacity details" button, `:207-216` |

## Gaps

- **No reserve on the wire to the board.** `CapacityView` has only `active`, `queued`, `paused`, `machineSlots`, `crewSlots` and `serviceableTrucks` (`protocol.ts:4348-4355`). The board's note (`:203-206`) is honest but means the prompt's central requirement is unmet on the Guided Farm surface.
- **The tool already knows the reserve.** `get_action_capacity` returns `overheadReserveHours` and `overheadReserveHoursPerDay` (`registry/scheduler.ts:284-285`), and the engine computes schedulable hours (`engine/workforce.ts:910-926`). The projection simply does not carry them forward; this is the highest-value fix.
- **No bind-or-queue footer.** The order action is a generic schema form with a preview (`action-dialog.tsx:506-560`); nothing says "4 h free - this order needs 2 h. It will bind" or "No hours free - it will queue" before confirm.
- **No overload queue semantics.** `queueRows` (`:77-90`) and the fairness section (`:356-380`) explain priority and starvation, but not `phase_capacity`, which is the engine's actual queue reason (`registry-work-orders.ts:2769-2773`). A player cannot tell a fair queue from a capacity queue.
- **Truck capacity is a single count.** "1 serviceable truck" (`:193-196`) does not show bound versus free slots, so an over-bound truck order looks like a success.
- **No phase-specific board.** `CapacityView` is a single slice, not one board per phase; the four-phase planning the prompt assumes has no UI.
- **No source labels.** Numbers are not marked "live" or "baseline"; the prompt's stale-default risk is unhandled. The provider prompt does at least tell the model to call the capacity tool before hiring (`providers/prompt.ts:152`).
- **Raw tool name in the button title.** The capacity button uses `title="get_action_capacity"` (`work-orders-desk.tsx:211`), a raw tool name exposed on a player surface.

## Proposed UX

- **Capacity board, completed.** Keep the pips and totals (`work-orders-desk.tsx:180-202`) and add a crew-hour bar with two labelled segments, "work" and "reserve": "12 h total - 3 h reserve = 9 h schedulable". The reserve segment carries a popover: "The reserve pays for chores, repairs and the unexpected. It is kept out of every phase's schedulable hours." Source the numbers from the projected `overheadReserveHours`, not a client constant.
- **Truck pips.** Replace the single truck count with one pip per slot, "1 of 2 bound", and link each bound pip to the order holding it. Where the observation cannot publish schedulable trucks, keep the honest "not reported" line.
- **Phase selector.** A four-tab list (Morning / Afternoon / Evening / Night) with the current phase announced; each tab shows its own board. No phase codes.
- **Order footer.** In the action dialog's preview stage (`action-dialog.tsx:506-560`), add a persistent footer: "This phase: 4 h free - this order needs 2 h - it will bind" or "No hours free - it will queue." The deciding number is shown before confirm and repeated in the receipt. The crew picker lists real people, not ids.
- **Overload queue.** Extend the queue section (`work-orders-desk.tsx:291-354`) with a capacity reason chip: "queued - no schedulable crew hours this phase" and the phase it waits for. Distinguish this from the fairness note so the two are never confused.
- **Sources and empty states.** Label each number "live" or "baseline" and offer Refresh. "No crew hired yet. Hire a worker to unlock scheduling." Reuse the Crew panel's hire shortcut (`workforce-panel.tsx:160-173`) but relabel the button; remove the raw `title` on the capacity button.
- **Mode variants.** Manual keeps the `get_action_capacity` form with the phase picker; the AI cockpit shows the capacity call and the scheduler's bind/queue decision side by side. No new desk.

## Data and server needs

- Project `overheadReserveHours` and `overheadReserveHoursPerDay` from `get_action_capacity` (`registry/scheduler.ts:284-285`) into `CapacityView` (`protocol.ts:4347-4355`), plus per-phase totals, bind decisions and bound/free truck slots.
- Publish the reason a work order is queued (`phase_capacity` versus fairness preemption) on `WorkOrderView` (`protocol.ts:4623-4673`); the frontend currently infers ordering only.
- Label each capacity field with its source: live observation or catalog baseline. Where a number is uncomputable, omit it rather than sending `0`.
- Keep live crew state as the authority over defaults; the engine already does this (`engine/workforce.ts:910-926`, `scheduler/capacity.ts:514-527`).
- Redaction: crew members are named people on the surface; ids may remain in a details disclosure. Machine/equipment ids should not headline a pip.

## Accessibility

- The crew-hour bar has a text equivalent and never relies on segment width alone; truck slots are pips plus "1 of 2", not colour.
- Reserve and schedulable numbers use tabular figures with units ("3 h", "9 h"); a missing number says "not available", not "0 h".
- The phase selector is a tablist with arrow keys and an announced current phase; the order footer is announced when the dialog opens so a screen-reader user hears bind-or-queue first.
- Reduced motion: bars and pips update instantly. Sound is opt-in: a soft notch when a slot binds and a calm queue tone.
- At 360 px the crew-hour bar stacks above the pips and the reserve popover opens as a bottom sheet, with no horizontal overflow and 44 px targets on pips and tabs. Axe must be clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows crew and machines do the work and a day has phases.
- **Likely misconception:** "Reported crew hours are what I can schedule." The reserve segment and the "12 h - 3 h = 9 h" caption correct it; today the board does not even show the reserve.
- **First success:** placing an order that binds exactly when the board says it will.
- **Teaching order:** total hours -> reserve -> schedulable -> truck pips -> bind or queue -> overload queue.
- **Safe practice:** Practice mode; cancel a queued order and the board returns to its prior state.

## Usability risks

- **Reported capacity exceeds what binds** - prevention: the board uses reserve-adjusted slots; recovery: a mismatch is reportable with phase and order id.
- **The reserve is invisible** - prevention: it is a labelled segment with a popover; recovery: the order footer repeats the schedulable number.
- **Over-ordering silently over-binds** - prevention: the scheduler queues and the dialog says so; recovery: the overload queue lists every waiting order.
- **Trust risk - a stale default is shown as live capacity** - prevention: live state overrides defaults and the source is labelled; recovery: Refresh re-reads the state.
- **An order silently queues while the player believes it bound** - prevention: the footer says "will queue" before confirm and the receipt repeats the position; recovery: the overload queue lists it with its phase.
- **A missing capacity number reads as zero free hours** - prevention: "not available", not "0 h"; recovery: Refresh or the AI cockpit shows raw state.

## Emotional experience and pacing

- **Before:** planning - the day's work is ahead.
- **During:** clear-eyed constraint while the bar fills; the reserve should feel like care, not a tax.
- **After:** satisfaction when the plan fits; patience when the queue is honest.
- **Peak and ending:** the peak is a fully bound phase that still keeps its reserve; the ending is the day's capacity recap. Remove the frustration of a hidden limit.
- The current board provides the totals but none of the "why", so the reserve cannot feel like care.

## Juice and feedback moments

- **Slot binds** (level 1): the bar fills one notch and the truck pip clicks; reduced motion: instant fill; sound: a soft notch, opt-in.
- **Reserve binds** (level 2): the reserve segment pulses once and the queue notice appears; reduced motion: static notice; sound: a gentle low tone, opt-in.
- **Phase fully planned** (level 2): the board settles with hours and slots aligned; reduced motion: final board; sound: a short planning chime, opt-in.
- Decision surfaces stay at level 1; no celebration for merely viewing capacity.

## Open questions

- Should the reserve be a fixed number, a percentage, or a player setting? The engine currently derives it (`engine/upkeep.ts:83`).
- Should a student be able to override the reserve for a big push, and what would that teach?
- Is truck capacity a separate resource or a machine subtype in the player's mind? The UI currently treats it as a count.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The reserve is visible and deducted from every phase's usable hours.
- [ ] Reported crew hours and truck slots match what the scheduler can bind.
- [ ] Extra orders queue rather than over-bind.
- [ ] Live state overrides capacity defaults and the source of each number is labelled.
- [ ] Unavailable capacity numbers show an honest state, never a stale default.
- [ ] No raw tool name, phase code or JSON appears on a player surface; the button title is relabelled.
- [ ] Every number carries a unit and source ("3 h live", "9 h schedulable"), and the reserve is labelled where deducted.
- [ ] The order footer states bind or queue with the deciding number before confirm and repeats it in the receipt.
- [ ] A test names the reserve deduction: schedulable hours equal total minus reserve, and a hire raises the total without raising reserve-adjusted free hours beyond the true gain.
- [ ] At 360 px the board has no horizontal overflow and pips/tabs meet 44 px targets.

## Core dependencies (out of scope)

- The engine owns capacity derivation, the overhead reserve, crew-hour slots and truck bounds (`engine/workforce.ts:910-926`, `engine/scheduler/capacity.ts:514-527`); the UI displays them.
- Hiring, morale and comp determine live crew; the board reflects the resulting state.
- The scheduler's bind-or-queue decision is engine authority (`registry-work-orders.ts:2721-2773`); the UI can only report it.
- The reserve value is already published by a tool (`registry/scheduler.ts:284-285`); bringing it to the board is a server projection and frontend task, not an engine redesign.
