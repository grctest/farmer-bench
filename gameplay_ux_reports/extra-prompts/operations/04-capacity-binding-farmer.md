# Capacity binding - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/04-capacity-binding-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The game already behaves like a reservation system underneath: an order can wait without work, the Crew tab publishes a capacity board with crew and machine slots, and the queue is shown with priority, wait ticks and an honest "Why this order?" note. None of that is joined to the act of planting. The Planting desk is still a Plant button on a crop card, capacity is a thin count with "crew-hour bar and overhead reserve are not published", and no order card shows held-versus-spent seed, a queue position or a binding receipt. The player can see *that* capacity exists but cannot see the reservation contract the prompt asks them to trust.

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
- Field, crop and machine come from served pickers with context, never typed ids; the seed amount is a bounded whole number in bags with a default and the barn count beside it.
- The order button states whether it will queue or bind, and the seed consequence, before it is pressed.
- Both outcomes end in a receipt: "queued - no seed spent" with a position, or a one-line binding receipt with the order id.

## Current UX support

Legend: **yes** = present and complete for this mode; **partial** = present but generic, thin or only on another surface; **no** = absent from the player-facing surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Capacity visible before ordering | partial | partial | no | Capacity board shows crew/machine slots and trucks (`work-orders-desk.tsx:182-197`); the crop card has a Plant button only (`crop-desk.tsx:423-428`) |
| Capacity board with bound vs free | partial | no | no | Counts and active/queued/paused totals (`work-orders-desk.tsx:198-201`); "crew-hour bar and overhead reserve are not published" (`:203-206`) |
| Capacity per phase | no | no | no | `CapacityView` has no phase field (`src/_elysia/app/src/protocol.ts:4348-4355`) |
| Intent is free, seed waits for binding | partial | partial | partial | No player copy states it; `WorkOrderView` carries no seed fields (`protocol.ts:4624-4673`); receipts are generic (`journal-panel.tsx:344-374`) |
| Slots are real | yes | partial | partial | Capacity counts and an "Open capacity details" verb (`work-orders-desk.tsx:207-216`); the board reads the engine projection (`protocol.ts:4348-4355`) |
| Queue keeps place and priority | partial | partial | no | Client mirror by priority, due day, id (`work-orders-desk.tsx:72-90`); comparator explicitly not published (`:332-339`) |
| Engine queue position | no | no | no | `WorkOrderView` has no position field (`protocol.ts:4624-4673`); rows are numbered locally (`work-orders-desk.tsx:302-304`) |
| Spend seed once, with receipt | partial | partial | no | No seed deduction line exists in the published view (`protocol.ts:4624-4673`) or the receipt (`journal-panel.tsx:344-374`) |
| Three-step Intent/Slot/Seed strip | no | no | no | No such component exists in `components/game/` |
| Order card Queued → Bound → Working | partial | no | no | Orders appear in status groups only (`work-orders-desk.tsx:278-288`); no per-order staging card |
| Seed held vs spent inspector | no | no | no | No surface reads a held or spent seed amount |
| Reorder the queue | no | partial | no | Plan tray reorders staged calls only (`plan-tray.tsx:68-95`); no engine queue reorder verb on a card |
| Field / crop / machine pickers | yes | yes | partial | Plant action resolved from served records (`crop-desk.tsx:1604-1607`); seed lots carry identity in `entity-options.ts:331` |
| Bounded seed bags with barn count | partial | partial | no | Seed lots and rates are listed (`crop-desk.tsx:1021-1045`); a "lot picker … Not published" note (`:1182-1184`); no barn count beside the seed input |
| Cancel a queued order without loss | partial | partial | no | Cancel arrives as a generic verb (`work-orders-desk.tsx:478-492`); no "seed stays in the barn" copy |
| Binding receipt with order id | no | no | no | No binding receipt surface exists |

## Gaps

- `src/_astro/src/components/game/crop-desk.tsx:423-428` is the whole planting entry: a Plant button disabled when the action is unavailable. There is no field preview, no live capacity footer, no "this will queue" or "this will bind" statement and no seed consequence.
- `src/_astro/src/components/game/crop-desk.tsx:515-519` already tells the player "Slot capacity not published" for amendment slots. The same desk assumes slot capacity is meaningful, which makes the planting path's silence conspicuous.
- `src/_elysia/app/src/protocol.ts:4348-4355` `CapacityView` carries only `active`, `queued`, `paused`, `machineSlots`, `crewSlots` and `serviceableTrucks` — no free crew hours, truck slots per phase, overhead reserve or bound-to-free pairs, so a board cannot promise what binding will find.
- `src/_astro/src/components/game/work-orders-desk.tsx:203-206` states outright that the crew-hour bar, overhead reserve and schedulable trucks are not published; the board is a snapshot, not a reservation ledger.
- `src/_astro/src/components/game/work-orders-desk.tsx:72-90` sorts queued rows locally. The "Why this order?" disclosure at `:332-339` admits the scheduler's comparator is not published, so a "position 2 of 4" shown today could disagree with the engine.
- `src/_elysia/app/src/protocol.ts:4624-4673` `WorkOrderView` has no seed amount, no held/spent flag, no binding event and no queue position. A queued order and a bound order are indistinguishable in the list.
- `src/_astro/src/game/action-intents.ts:104-116` says the engine publishes no flat cash price per action. The button cannot honestly say "12 bags" from the catalog; the amount must arrive from a preview projection.
- `src/_astro/src/components/game/plan-tray.tsx:68-95` reorders staged calls, not the engine queue. Reordering work orders exists only as a generic tool form, not as a card control with announced positions.
- No receipt is projected for a binding event; the journal flattens envelope details into generic lines (`journal-panel.tsx:344-374`).

## Proposed UX

- **Planting desk (extend the existing Crop/Field desk, no new desk):** a three-step strip at the top — Intent (done), Slot (waiting or bound), Seed (held or spent) — each with an icon and a word; a footer line "This phase: 2 seeders free · 6 crew hours · 1 truck slot" read from capacity; a field preview and crop picker showing seed available. Reuse the `Chip`, `Badge` and card primitives already on the desk.
- **Order dialog:** after field, crop and operation are chosen, the summary states the outcome before the button — "This order will queue - no seeder is free this phase. Seed stays in the barn." or "This order can bind now and will spend 12 bags of corn seed." The button reads "Queue - seed stays in the barn" or "Place and bind - 12 bags". Amounts come from the served preview, never local arithmetic.
- **Order card:** status chip (Queued / Bound / Working), an engine queue position when published, "Seed in the barn: 60 bags" while queued, "Seed spent: 12 bags on day 40" when bound, machine and operator chips once bound, and the next legal verb (Activate when offered, Cancel).
- **Cancel:** "Cancel this order? No seed has been spent - the 60 bags stay in the barn." with the position released.
- **Seed receipt:** one line per deduction with the order in words, crop, bags and binding day, re-shown on retry instead of a second deduction.
- **Capacity board:** a per-phase picker (Morning / Afternoon / Evening / Night), machine cards, a crew-hour bar and truck-slot pips with bound and free side by side, and a link from each order to its bound slot. Keep the current board as the collapsed default and expand on demand.
- **Queue reorder:** move up/down on the order card with an announced position ("Corn, position 2 of 4"); the Seed step stays outlined while queued.
- **Empty state:** "No orders this season. Place one from a field and it will queue until a slot is free."
- **Manual:** planting and crop work-order forms gain slot and seed fields from the served schema, with the barn count beside the seed input; keep it quiet at level 1.
- **AI cockpit:** the order's call trail shows creation, queue, activation and the seed receipt as sober rows; no celebration, no inferred numbers.
- **Primary flow:** read capacity → place intent → see the queue or bind outcome → confirm → read the one-line receipt → plan the next order against the queue.

## Data and server needs

- Extend `CapacityView` (`protocol.ts:4348-4355`) with free crew hours, truck slots, overhead reserve and per-phase capacity, or expose the richer capacity payload as a typed desk projection instead of the current count-only envelope.
- Add an engine-computed queue position (and an expected wait when the scheduler can estimate it) to `WorkOrderView` (`protocol.ts:4624-4673`); `priority` and array order are not the scheduler's rank.
- Publish held-versus-spent seed per order and a binding event with its receipt id and day; today neither is in the view.
- Make the plant action's preview return `willQueue` or `willBind`, the seed amount and the phase capacity it checked, so the button copy comes from the engine (`manager.ts:792-824` already runs previews).
- Surface the barn count for the chosen crop beside the seed input; use served seed lots (`entity-options.ts:331`) so the picker never asks for a typed id.
- Keep `redactSeeds` unchanged: order and inventory amounts are not the run seed.

## Accessibility

- The three-step strip is text plus icon, never colour alone; "waiting" and "bound" are written out.
- Seed counts carry units and tabular figures; held and spent differ by shape and word, not just tone.
- The queue is keyboard-reorderable with announced positions, and focus stays on the moved row.
- Reduced motion: the strip changes state in place and the receipt appears without counting; do not let a count-up rewrite a settled seed number.
- Sound is opt-in: a soft click on queueing and a warmer chime on binding.
- At 360 px the Planting desk stacks preview, pickers and the capacity line with no horizontal overflow, and the primary button keeps a 44 px target. Axe clean on the desk; the strip's accessible name reads "Intent done, Slot waiting, Seed held" and matches the visible words.

## Player mental model and learnability

- **Prerequisites:** the student knows seed is a finite resource and machines do the planting.
- **Likely misconception:** "Placing an order plants the field and spends seed." The three-step strip and the queued card's "seed in the barn" correct it immediately.
- **First success:** placing an order, seeing it queue, and confirming the barn count is unchanged.
- **Teaching order:** capacity line → intent → queue → binding receipt → cancellation without loss.
- **Safe practice:** Practice mode; cancelling a queued order costs nothing, so the student can experiment with the queue.

## Usability risks

- **A queued order spends seed early** - prevention: the Seed step stays "held" until binding and the card shows the barn count; recovery: cancel and the seed is untouched.
- **The capacity line disagrees with what binds** - prevention: the line reads the engine's own slot count from the same projection the scheduler uses; recovery: a mismatch is reportable with the phase and the order in words.
- **Two bindings spend twice** - prevention: one receipt per order and the button becomes "Bound"; recovery: the barn ledger shows each deduction with its order.
- **Trust risk - the UI subtracts seed itself** - prevention: every seed number comes from engine inventory, never local arithmetic; recovery: a manual Refresh re-reads the barn.
- **Disabled-option risk - Activate is absent with no reason** - prevention: show "Activate - no seeder free this phase" greyed with the capacity line beside it; recovery: the card links to the Capacity board to see when a slot frees.
- **A queued order looks like it will plant soon** - prevention: the card says "queued - no machine or crew held" with its position, not a spinner; recovery: the Capacity board shows what is free and when.

## Emotional experience and pacing

- **Before:** planning — the field is chosen and the season is ahead.
- **During:** patient control while an order waits, with no fear of a hidden charge.
- **After:** satisfaction when the slot binds and the receipt is exactly one line.
- **Peak and ending:** the peak is the binding moment; the ending is the field starting work with the books balanced. Remove the anxiety of "did ordering already spend my seed?".

## Juice and feedback moments

- **Order queued** (level 1): the card slides into the queue with its position and the seed step stays outlined; reduced motion: card appears in place; sound: one soft click, opt-in.
- **Slot binds** (level 2, Guided Farm milestone): machine and crew chips connect to the order and the seed receipts once; reduced motion: chips appear joined; sound: a two-note chime, opt-in. Manual keeps this at level 1; AI cockpit stays at 0-1.
- **First crop of a bound order** (level 3, Guided Farm milestone only, rare and player-caused): the field card sprouts and the order card turns Working; reduced motion: static state change; sound: a short growing flourish, opt-in. Never on a routine pass.

## Open questions

- Should binding ever be manual, or is it always the scheduler's decision?
- How much queue detail helps a student plan — position only, or an expected wait when the engine can estimate it?
- Should seed held by queued orders be reserved against future orders, or stay fully available?
- Is a per-phase capacity board useful enough to justify a picker, or should only the current phase be shown with a "next phase" note?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Creating an order never spends seed; the barn count is unchanged until binding.
- [ ] An active order is bound to a real scheduler slot, and the capacity shown matches what can bind.
- [ ] Binding spends seed exactly once and produces a receipt with the order in words.
- [ ] A queued order keeps its place and can be cancelled without losing seed.
- [ ] Field, crop and machine are pickers, and the seed amount is bounded in bags with a default and the barn count beside it.
- [ ] The order button states whether it will queue or bind, and the seed consequence, before it is pressed.
- [ ] Both outcomes end in a receipt: "queued - no seed spent" with a position, or a one-line binding receipt.
- [ ] Every number is bounded, unit-labelled and defaulted where safe; estimates are labelled and missing is not zero.
- [ ] At 360 px the Planting desk has no horizontal overflow and the primary button keeps a 44 px target.
- [ ] Axe reports no serious or critical violations; the three-step strip is readable as text, not colour alone.
- [ ] A regression test fails if a queued order's seed amount changes before a binding event.

## Core dependencies (out of scope)

- The engine owns capacity derivation, phase limits and the binding decision; the UI displays slots and never grants one itself.
- Seed inventory and deduction are engine authority; the receipt reports the engine's number, never a client-side subtraction.
- Queue ordering and activation policy belong to the scheduler; the UI can only show and request, and an engine queue position must be published before a "position 2 of 4" can be shown.
- An expected-wait estimate and a per-phase free-slot list need scheduler/observation support before the UI can show them.
- Whether held seed is reserved against future orders is engine policy, not a UI setting.
