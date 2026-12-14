# Capacity binding - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/04-capacity-binding-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already treats an order as a reservation: seed is charged only when a machine and operator bind, a capacity read exists, and queueing is a normal outcome - but the planting flow shows no capacity line, no Intent/Slot/Seed strip, no queue position and no binding receipt.

## What the prompt asks for

- Available machines, crew hours and truck slots are visible before an order is placed.
- Creating an order registers the plan without spending seed.
- An order becomes active only when a scheduler slot is bound to it.
- A queued order keeps its place, its priority and its seed untouched.
- Seed is deducted exactly once, at binding, with a receipt.
- No seed is stranded in a queued order, and no order works without a slot.
- The student learns the difference between "ordered" and "planted".
- A three-step Intent -> Slot -> Seed strip, a live capacity line, and an order card that moves Queued -> Bound -> Working.
- A Capacity board with free slots per phase, and a seed-hold inspector.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Capacity visible before ordering | partial | partial | no | `get_action_capacity` returns window/crew hours, machines, trucks, queue depth and paused orders (`registry/scheduler.ts:192-330`), but it is a "specialist" tool hidden under More chores (`action-catalog.ts:1250-1275`) and the planting wizard shows no capacity line (`crop-season-wizard.tsx:12-80`) |
| Intent is free, seed waits for binding | yes | yes | n/a | `isBoundWorkOrder` gates the seed charge on `active`/`reserved` (`registry-work-order-planting.ts:95-110`); the seed settlement runs in the dispatch loop (`scheduler/index.ts:1419-1470`) |
| Slots are real | yes | yes | partial | `CapacityResources` and `phaseCapacity` derive machine/crew/truck slots from state (`capacity.ts:30-80,476-520`); bindings are counted at `scheduler/index.ts:794-830` |
| Queue keeps place, priority and seed | partial | partial | no | `queueWorkOrder` releases bindings and sets `queued` (`work-orders.ts:774-798`); `priority` is stored (`work-orders.ts:471`) and ordered by `sortWorkOrders` (`1512-1530`), but no queue rank is projected to the player |
| Spend seed exactly once | partial | partial | no | Seed is settled once and stamped `seedSettled` (`scheduler/index.ts:1419-1470`); the player sees only primitive envelope details in the journal (`journal-panel.tsx:200-225`) |
| Cancel a queued order without loss | partial | partial | no | `cancel_work_order` exists (`registry/scheduler.ts:486-533`); no copy states "no seed was spent", and the specialist form asks for an id |
| Three-step Intent/Slot/Seed strip | no | no | no | No strip component exists; `season-plan.ts:30-109` builds a field/operation preview only |
| Order card Queued -> Bound -> Working | no | no | no | Work orders are `unknown[]` (`protocol.ts:1201`); no card tracks status changes |
| Capacity board per phase | partial | no | no | The equipment desk has a machine booking strip (`equipment-desk.tsx:1146-1160`; `machine-dossier.ts:847-900`), but no crew-hour bar or truck-slot pips |
| Seed hold vs spent inspector | no | no | no | `effectData.seedSettled` exists on the order but no component reads it |
| Reorder the queue | partial | partial | no | `reorder_work_order` sets priority (`registry/scheduler.ts:534-575`); no queue UI consumes it |
| Binding receipt | no | no | no | No receipt surface; the tool envelope carries status fields that the journal flattens |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/_astro/src/components/game/crop-season-wizard.tsx:12-80` leads with field and operation but never shows seeders, crew hours or truck slots, so the player cannot see capacity before committing.
- `src/_astro/src/game/season-plan.ts:30-109` has no seed-hold line; a planting order can queue and the player is not told that the barn count is unchanged.
- `src/_astro/src/components/game/field-desk.tsx` shows soil and crop facts but no order card, no queue position and no bound-slot chips.
- `get_action_capacity` is available but its nested result (`pausedOrders`, `ownerStatus`, `livestockChoreCapacity`) is dropped by the primitive-only envelope summary (`manager.ts:273-286`); only scalar keys reach the journal.
- No frontend code sends or reads a queue position, because no such field is projected - the state stores `priority` and array order only (`work-orders.ts:471,1512-1530`).
- The scheduler tools do not accept `dry_run` (`registry/scheduler.ts:340-575`), so the planting confirmation cannot preview "will bind now" versus "will queue" with the engine's own numbers.
- `src/_astro/src/islands/PlayScreen.tsx:558-563` lists orders as generic entity records; the equipment desk (`equipment-desk.tsx:1146-1160`) is the only place a binding is visible, and only per machine.
- No cancellation copy reassures that seed stays in the barn; `language.ts:5-30` has no work-order or capacity entries at all.

## Proposed UX

- **Planting desk footer:** "This phase: 2 seeders free, 6 crew hours, 1 truck slot" - a live line read from `get_action_capacity`, with the binding phase named.
- **Three-step strip:** Intent (done), Slot (waiting or bound), Seed (held or spent), each with an icon and a word; the strip is the mental model of the whole feature.
- **Order dialog:** "This order will queue - no seeder is free this phase. Seed stays in the barn." or "This order can bind now and will spend 12 bags of corn seed." with the queued/bound outcome stated before the button.
- **Order card:** status chip, queue position ("position 2 of 4"), "Seed in the barn: 60 bags" while queued, "Seed spent: 12 bags on day 40" when bound, and the machine/operator chips once bound.
- **Seed receipt:** one line per deduction with order id, crop, amount and the binding event; the same receipt is re-shown on a retry instead of a second deduction.
- **Capacity board (Equipment tab):** machine cards, a crew-hour bar and truck-slot pips per phase, with bound and free counts side by side.
- **Cancel:** "Cancel this order? No seed has been spent - the 60 bags stay in the barn." with the queue position released.
- **Queue reorder:** move up/down with announced positions, leaving the seed step outlined.
- **Empty state:** "No orders this season. Place one from a field and it will queue until a slot is free."
- Primary flow: read capacity -> place intent -> see Queued or Bound -> inspect the seed hold -> plan or cancel without loss.

## Data and server needs

- Type `workOrders` (`protocol.ts:1201`) as `WorkOrderView` with `status`, `priority`, derived `queueRank`, `machineId`, `operatorId`, `progressPct`, `effectData.seedSettled` and the seed amount.
- Add a `CapacityView` projection to `TurnContext` from `get_action_capacity` (`registry/scheduler.ts:192-330`): free machines, crew hours after reserve, truck slots, queue depth and per-order paused reasons.
- Expose the seed hold as `{ heldUnits, spentUnits, spentDay, receiptId }` sourced from engine inventory, never from UI arithmetic.
- Add `acceptsDryRun` to the planting/activation tools (engine work) so the dialog can preview bind-versus-queue; until then, the app can call `get_action_capacity` before submitting and label the outcome as an estimate.
- Add a binding receipt to `TurnResultView` from the settlement line already posted at `scheduler/index.ts:1419-1470`.
- Route activation, cancellation and reorder through the existing tools (`registry/scheduler.ts:372-575`) with an order-scoped request body.

## Accessibility

- The three-step strip is text plus icon, never colour alone; "waiting" and "bound" are written out.
- Seed counts carry units and tabular figures; held and spent use different shapes as well as different words.
- The queue is keyboard-reorderable with announced positions ("Corn #12, position 2 of 4").
- Reduced motion: the strip changes state in place; the receipt appears without counting.
- Sound is opt-in: a soft click on queueing and a warmer chime on binding.

## Player mental model and learnability

- **Prerequisites:** seed is a finite resource and machines do the planting.
- **Likely misconception:** "Placing an order plants the field and spends seed." The three-step strip and the queued card's "seed in the barn" correct it immediately.
- **First success:** placing an order, seeing it queue, and confirming the barn count is unchanged.
- **Teaching order:** capacity line -> intent -> queue -> binding receipt -> cancellation without loss.
- **Safe practice:** Practice mode; cancelling a queued order costs nothing, so the student can experiment with the queue.

## Usability risks

- **A queued order spends seed early** - prevention: the Seed step stays "held" until binding and the card shows the barn count; recovery: cancel and the seed is untouched.
- **The capacity line disagrees with what binds** - prevention: the line reads the scheduler's own slot count; recovery: a mismatch is reportable with phase and order id.
- **Two bindings spend twice** - prevention: one receipt per order and the button becomes "Bound"; recovery: the barn ledger shows each deduction with its order id.
- **Trust risk - the UI subtracts seed itself** - prevention: every seed number comes from engine inventory, never local arithmetic; recovery: "Refresh" re-reads the barn.

## Emotional experience and pacing

- **Before:** planning - the field is chosen and the season is ahead.
- **During:** patient control while an order waits, with no fear of a hidden charge.
- **After:** satisfaction when the slot binds and the receipt is exactly one line.
- **Peak and ending:** the peak is the binding moment; the ending is the field starting work with the books balanced. Remove the anxiety of "did ordering already spend my seed?".

## Juice and feedback moments

- **Order queued** (level 1): the card slides into the queue with its position and the seed step stays outlined; reduced motion: card appears in place; sound: one soft click, opt-in.
- **Slot binds** (level 2): the machine and crew chips connect to the order and the seed receipts once; reduced motion: chips appear joined; sound: a two-note chime, opt-in.
- **First crop of a bound order** (level 3): the field card sprouts and the order card turns Working; reduced motion: static state change; sound: a short growing flourish, opt-in.

## Open questions

- Should binding ever be manual, or is it always the scheduler's decision?
- How much queue detail helps a student plan - position only, or an expected wait when the engine can estimate it?
- Should seed held by queued orders be reserved against future orders, or stay fully available?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Creating an order never spends seed; the barn count is unchanged until binding.
- [ ] An active order is bound to a real scheduler slot, and the capacity shown matches what can bind.
- [ ] Binding spends seed exactly once and produces a receipt with the order id.
- [ ] A queued order keeps its place and can be cancelled without losing seed.

## Core dependencies (out of scope)

- The engine owns capacity derivation, phase limits and the binding decision (`capacity.ts`, `scheduler/index.ts`); the UI displays slots and never grants one itself.
- Seed inventory and deduction are engine authority (`scheduler/index.ts:1419-1470`); the receipt reports the engine's number.
- Queue ordering and activation policy belong to the scheduler (`work-orders.ts:1512-1530`); the UI can only show and request.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/components/game/crop-season-wizard.tsx:12-80` leads with field and operation but never shows seeders, crew hours or truck slots, so the player cannot see capacity before committing.
  - `src/_astro/src/game/season-plan.ts:30-109` has no seed-hold line; a planting order can queue and the player is not told that the barn count is unchanged.
  - `src/_astro/src/components/game/field-desk.tsx` shows soil and crop facts but no order card, no queue position and no bound-slot chips.
  - `get_action_capacity` is available but its nested result (`pausedOrders`, `ownerStatus`, `livestockChoreCapacity`) is dropped by the primitive-only envelope summary (`manager.ts:273-286`); only scalar keys reach the journal.
  - No frontend code sends or reads a queue position, because no such field is projected - the state stores `priority` and array order only (`work-orders.ts:471,1512-1530`).
  - The scheduler tools do not accept `dry_run` (`registry/scheduler.ts:340-575`), so the planting confirmation cannot preview "will bind now" versus "will queue" with the engine's own numbers.
  - `src/_astro/src/islands/PlayScreen.tsx:558-563` lists orders as generic entity records; the equipment desk (`equipment-desk.tsx:1146-1160`) is the only place a binding is visible, and only per machine.
  - No cancellation copy reassures that seed stays in the barn; `language.ts:5-30` has no work-order or capacity entries at all.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
