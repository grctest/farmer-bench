# Capacity binding - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/04-capacity-binding-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already treats an order as a reservation and charges seed only at binding, and the Crew tab publishes a capacity board plus a fairness-aware queue, but the Planting desk has no capacity line, no Intent/Slot/Seed strip, no order card with held versus spent seed, no queue position and no binding receipt.

## What the prompt asks for

- Available machines, crew hours and truck slots are visible before an order is placed.
- Creating an order registers the plan without spending seed.
- An order becomes active only when a scheduler slot is bound to it.
- A queued order keeps its place, its priority and its seed untouched.
- Seed is deducted exactly once, at binding, with a receipt.
- No seed is stranded in a queued order, and no order works without a slot.
- The student learns the difference between "ordered" and "planted".
- A three-step Intent → Slot → Seed strip, a live capacity line and an order card that moves Queued → Bound → Working.
- A Capacity board with free slots per phase and a seed-hold inspector.
- Both outcomes end in a receipt: "queued - no seed spent" with a position, or a one-line binding receipt with the order id.
- The order button states whether it will queue or bind, and the seed consequence, before it is pressed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Capacity visible before ordering | partial | partial | no | `work-orders-desk.tsx:152-219` shows crew slots, machine slots, serviceable trucks and active/queued/paused on the Crew tab, and says crew-hour bar and overhead reserve are not published (`:203-206`); `get_action_capacity` exists (`registry/scheduler.ts:192-330`) but the Planting desk (`crop-desk.tsx:1599-1603`) shows no capacity line |
| Intent is free, seed waits for binding | yes | yes | partial | Engine: `seedSettlementRequired`/`seedInventoryRequired` are booked when a queued planting dispatches (`registry-work-order-planting.ts:1509-1513,2077-2080`); no player-facing copy states it |
| Slots are real | yes | partial | partial | `CapacityView` (`protocol.ts:3870-3878`) and `capacity` counts (`observe-views.ts:5343-5345`); the board shows bound counts but no per-phase free list |
| Queue keeps place, priority and seed | partial | partial | no | `queueRows` sorts by priority, due day, id (`work-orders-desk.tsx:77-90`) and says the scheduler comparator is not published (`:330-351`); fairness rows (`:358-382`); no engine queue position is shown |
| Spend seed exactly once, with receipt | partial | partial | no | `seedSettled` is engine state; the only receipt is the generic turn receipt (`journal-panel.tsx:194-252`), with no seed line per order |
| Cancel a queued order without loss | partial | partial | no | `cancel_work_order` exists (`registry/scheduler.ts:500`); no copy says no seed was spent and the barn count is unchanged |
| Three-step Intent/Slot/Seed strip | no | no | no | No such component exists under `components/game/` |
| Order card Queued → Bound → Working | partial | no | no | Orders appear only in the status-grouped desk list (`work-orders-desk.tsx:279-291`); no card tracks a single order's binding stages |
| Capacity board per phase | partial | no | no | The board shows the current phase only; no per-phase picker, no truck-slot pips per phase, no crew-hour bar |
| Seed hold vs spent inspector | no | no | no | `seedSettled`/`seedExpenseCents` exist on the engine order but no component reads them |
| Reorder the queue | no | partial | no | `reorder_work_order` sets priority (`registry/scheduler.ts:534-575`); no UI reorders the engine queue (the Plan tray reorders staged calls only, `plan-tray.tsx:51-97`) |
| Field/crop/machine pickers | yes | yes | partial | Crop cards prefill the plant action (`crop-desk.tsx:395-421`); entity options come from served records (`entity-options.ts`); machine inputs are schema-driven |
| Bounded seed amount in bags with barn count | partial | partial | no | Number inputs are validated by `action-catalog.ts:2428-2504`; seed lots are listed in the crop desk (`crop-desk.tsx:1014-1038`) but the barn count is not beside the seed field |
| Binding receipt with order id | no | no | no | No receipt surface for a binding event |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/_astro/src/components/game/crop-desk.tsx:1599-1603` is the whole planting entry: a Plant button on a crop card that opens the generic action dialog; there is no field preview, no live capacity footer, no "this will queue" or "this will bind" statement and no seed consequence.
- `src/_astro/src/components/game/crop-desk.tsx:513` shows "Slot capacity not published" for amendment slots - the same desk already assumes the player can read slot capacity, so the planting path's silence stands out.
- `src/_elysia/app/src/protocol.ts:3870-3878` `CapacityView` carries only slot counts; there is no free crew hours, truck slots per phase, queue depth by phase or bound-to-free pair, so the board cannot promise what binding will find.
- `src/_astro/src/components/game/work-orders-desk.tsx:330-351` explicitly states the scheduler's comparator is not published; the queue list is a client-side sort, so a "position 2 of 4" shown to the player could disagree with the scheduler.
- `src/_astro/src/game/action-intents.ts:108-120` says the engine publishes no flat cash price per action, so the order button cannot state "12 bags" from the catalog - it says "1 round · priced in preview". The prompt's button copy needs preview data at the button, not a new invented number.
- No surface reads `seedSettled`, `seedExpenseCents` or the bag count per order, so held versus spent seed is invisible; a queued order looks the same as a bound one in the list.
- `src/_astro/src/components/game/work-orders-desk.tsx:384-456` is the only place an order's waiting cost is visible (paused TTL, bumps), and it is framed as an overdue problem rather than as a reservation.
- `cancel_work_order` and `activate_work_order` exist (`registry/scheduler.ts:386,500`) but arrive as generic form tools with a typed id, not as card verbs.
- No binding receipt is projected; the journal flattens primitive envelope details (`journal-panel.tsx:194-252`).
- The equipment desk's machine dossier (`machine-dossier.ts:447-590`) knows queue-ahead counts per machine, so a queue position exists locally per machine but is never joined to the order card.

## Proposed UX

- **Planting desk (Field/Crop tab):** a three-step strip at the top - Intent (done), Slot (waiting or bound), Seed (held or spent) - each with an icon and a word; a footer line "This phase: 2 seeders free · 6 crew hours · 1 truck slot" read from capacity; a field preview and crop picker with seed available.
- **Order dialog:** after the field, crop and operation are chosen, the summary states the outcome before the button: "This order will queue - no seeder is free this phase. Seed stays in the barn." or "This order can bind now and will spend 12 bags of corn seed." The button reads "Queue - seed stays in the barn" or "Place and bind - 12 bags".
- **Order card:** status chip (Queued/Bound/Working), queue position with "position 2 of 4" when the engine publishes it, "Seed in the barn: 60 bags" while queued, "Seed spent: 12 bags on day 40" when bound, machine and operator chips once bound, and the next legal verb (Activate when offered, Cancel).
- **Cancel:** "Cancel this order? No seed has been spent - the 60 bags stay in the barn." with the queue position released.
- **Seed receipt:** one line per deduction with the order id, crop, bags and binding day, re-shown on retry instead of a second deduction.
- **Capacity board:** per-phase picker (Morning/Afternoon/Evening/Night), machine cards, a crew-hour bar and truck-slot pips with bound and free side by side, and a link from each order to its bound slot.
- **Queue reorder:** move up/down on the order card with an announced position; the seed step stays outlined while queued.
- **Empty state:** "No orders this season. Place one from a field and it will queue until a slot is free."
- **Primary flow:** read capacity → place intent → see the queue or bind outcome → confirm → read the one-line receipt → plan the next order against the queue.

## Data and server needs

- Extend `CapacityView` (`protocol.ts:3870-3878`) with free crew hours, truck slots, overhead reserve and per-phase capacity, or expose the `get_action_capacity` payload as a typed desk projection instead of a primitive envelope.
- Add engine queue position (and expected wait when the scheduler can estimate it) to `WorkOrderView` (`protocol.ts:4105-4154`); `priority` and array order exist but are not the scheduler's rank.
- Publish held versus spent seed per order (`seedSettled`, `seedExpenseCents`, bags) and a binding event with its receipt id.
- Make the plant action's preview return `willQueue` or `willBind`, the seed amount, and the phase capacity it checked, so the button copy comes from the engine.
- Surface the barn count for the chosen crop beside the seed input.
- Keep `redactSeeds` unchanged: order and inventory amounts are not the run seed.

## Accessibility

- The three-step strip is text plus icon, never colour alone; "waiting" and "bound" are written out.
- Seed counts carry units and tabular figures; held and spent differ by shape and word, not just tone.
- The queue is keyboard-reorderable with announced positions ("Corn #12, position 2 of 4").
- Reduced motion: the strip changes state in place and the receipt appears without counting (`fb-rise` is suppressed by `global.css:263-269`).
- Sound is opt-in: a soft click on queueing and a warmer chime on binding.
- At 360 px the Planting desk stacks preview, pickers and the capacity line with no horizontal overflow, and the primary button keeps a 44 px target.
- Axe is clean on the desk; the strip's accessible name reads "Intent done, Slot waiting, Seed held" and matches the visible words.

## Player mental model and learnability

- **Prerequisites:** seed is a finite resource and machines do the planting.
- **Likely misconception:** "Placing an order plants the field and spends seed." The three-step strip and the queued card's "seed in the barn" correct it immediately.
- **First success:** placing an order, seeing it queue, and confirming the barn count is unchanged.
- **Teaching order:** capacity line → intent → queue → binding receipt → cancellation without loss.
- **Safe practice:** Practice mode; cancelling a queued order costs nothing, so the student can experiment with the queue.

## Usability risks

- **A queued order spends seed early** - prevention: the Seed step stays "held" until binding and the card shows the barn count; recovery: cancel and the seed is untouched.
- **The capacity line disagrees with what binds** - prevention: the line reads the scheduler's own slot count; recovery: a mismatch is reportable with phase and order id.
- **Two bindings spend twice** - prevention: one receipt per order and the button becomes "Bound"; recovery: the barn ledger shows each deduction with its order id.
- **Trust risk - the UI subtracts seed itself** - prevention: every seed number comes from engine inventory, never local arithmetic; recovery: "Refresh" re-reads the barn.
- **A queued order looks like it will plant soon** - prevention: the card says "queued - no machine or crew held" with its position, not a spinner; recovery: the capacity board shows what is free and when.

## Emotional experience and pacing

- **Before:** planning - the field is chosen and the season is ahead.
- **During:** patient control while an order waits, with no fear of a hidden charge.
- **After:** satisfaction when the slot binds and the receipt is exactly one line.
- **Peak and ending:** the peak is the binding moment; the ending is the field starting work with the books balanced. Remove the anxiety of "did ordering already spend my seed?".

## Juice and feedback moments

- **Order queued** (level 1): the card slides into the queue with its position and the seed step stays outlined; reduced motion: card appears in place; sound: one soft click, opt-in.
- **Slot binds** (level 2): the machine and crew chips join the order and the seed receipts once; reduced motion: chips appear joined; sound: a two-note chime, opt-in.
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
- [ ] Field, crop and machine are pickers, and the seed amount is bounded in bags with a default and the barn count beside it.
- [ ] The order button states whether it will queue or bind, and the seed consequence, before it is pressed.
- [ ] Both outcomes end in a receipt: "queued - no seed spent" with a position, or a one-line binding receipt with the order id.
- [ ] At 360 px the Planting desk has no horizontal overflow and the primary button keeps a 44 px target.
- [ ] Axe reports no serious or critical violations; the three-step strip is readable as text, not colour alone.

## Core dependencies (out of scope)

- The engine owns capacity derivation, phase limits and the binding decision; the UI displays slots and never grants one itself.
- Seed inventory and deduction are engine authority; the receipt reports the engine's number.
- Queue ordering and activation policy belong to the scheduler; the UI can only show and request.
- An expected-wait estimate needs scheduler support before the UI can show it.
