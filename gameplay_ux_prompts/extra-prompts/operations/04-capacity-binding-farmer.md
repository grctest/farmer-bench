# Capacity-binding farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/04-capacity-binding-farmer.md`. Focus: an order is a reservation - the seed stays in the barn until a real machine and crew slot are bound.

## Player fantasy

You keep a reservation book for your fields. You can write a planting order any time, but the seed leaves the barn only when a machine and a crew slot are actually held for it. Queued work is honest waiting, not a quiet charge.

## Goals

- **See capacity first:** available machines, crew hours and truck slots are visible before an order is placed.
- **Intent is free:** creating an order registers the plan without spending seed.
- **Slots are real:** an order becomes active only when a scheduler slot is bound to it.
- **Queue is safe:** a queued order keeps its place, its priority and its seed untouched.
- **Spend once:** seed is deducted exactly once, at binding, with a receipt.
- **Economic:** no seed is stranded in a queued order, and no order works without a slot.
- **Learning:** the student learns the difference between "ordered" and "planted".

## Where it appears

- **Guided Farm:** the Planting desk - a three-step strip (Intent -> Slot -> Seed), a field and machine picker, a live capacity line, and the order card that changes from Queued to Bound to Working. The Capacity board shows free slots per phase.
- **Manual:** the planting and crop work-order forms with slot and seed fields - brief.
- **AI cockpit:** the order's call trail with creation, queue, activation and the seed receipt - brief.

## Core loop

1. **Notice** the capacity line: free seeders, crew hours and truck slots for this phase.
2. **Choose** a field, a crop and an operation, then place the order as an intent.
3. **Confirm** the order dialog, which states whether it will bind now or queue, and that no seed moves yet.
4. **See** the order card: Queued with a position, or Bound with a one-time seed receipt.
5. **Plan** the next order against the queue, or cancel a queued order knowing the seed is still in the barn.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Place a planting order | Planting desk | Field, crop, operation | Order created; seed untouched |
| Check capacity | Capacity board | Phase | Free machine, crew and truck slots |
| Bind an order | Queued order > Activate (when offered) | - | A slot is bound and seed is spent once |
| Cancel a queued order | Order card > Cancel | Confirmation | Order cancelled; no seed spent |
| Inspect the seed hold | Order card > Seed | - | Held versus spent, with the source of each number |
| Reorder the queue | Queue list | Move up/down | Position changes; seed still untouched |

- Field, crop and machine come from served pickers with their context (acres, seed available, free this phase), never typed ids; the seed amount is a bounded whole number in bags with a default and the barn count beside it.

## Screens and panels

- **Planting desk:** field preview, crop picker with seed available, and a footer line "This phase: 2 seeders free, 6 crew hours, 1 truck slot".
- **Three-step strip:** Intent (done), Slot (waiting or bound), Seed (held or spent), each with an icon and a word.
- **Order card:** status chip, queue position, "Seed in the barn: 60 bags" while queued, "Seed spent: 12 bags on day 40" when bound.
- **Seed receipt:** one line per deduction with the order id, crop, amount and the binding event.
- **Capacity board:** machine cards, crew-hour bar and truck-slot pips per phase, with what is bound and what is free.
- **Empty state:** "No orders this season. Place one from a field and it will queue until a slot is free."

## Feedback and consequences

- **Before commitment:** the dialog says "This order will queue - no seeder is free this phase. Seed stays in the barn." or "This order can bind now and will spend 12 bags of corn seed."
- **After commitment:** the card updates, and a binding shows the receipt; a queue shows the position, not a spinner.
- **Cancellation:** "Cancelled. No seed was spent - the 60 bags are still in the barn."
- **Never hide:** held versus spent seed, the slot an order is bound to, or a queue position the engine cannot compute - it says "position not available" rather than guessing.
- **Deal in the button:** the order button reads "Queue - seed stays in the barn" or "Place and bind - 12 bags", so the spend is decided at the click.
- **Receipt:** binding ends in a one-line seed receipt (order id, crop, bags, binding day) and queueing ends in a "queued - no seed spent" receipt with the position, so both outcomes are settled in the card rather than a toast.

## Progression and unlocks

- **New player:** one field, one crop and a single "Place order" button with the capacity line.
- **First queue:** the queue card and "seed stays in the barn" copy appear the first time no slot is free.
- **Mid game:** the Capacity board, queue reordering and the binding receipt.
- **Later:** planning a phase around limited seeders and truck slots becomes the normal rhythm.

## Failure and recovery

- "No free seeder this phase. Your order is queued - you can cancel it without losing seed." -> the cancel verb is inline.
- "Not enough seed to bind: 4 bags short. The order waits in the queue." -> the seed card links to the barn.
- "This order is already bound. Cancel it before changing its field." -> the card shows the bound slot.
- "That order already spent its seed once." -> the receipt is shown instead of a second deduction.
- Every refusal leaves the order and the barn unchanged and stays in the journal.

## Workers and automation

Binding is where the crew meets the field: the card names the machine and the operator slot it holds, and the capacity board counts those slots. A queued order holds no crew. When an order completes, its slot returns to the board and the receipt says so. Night automation can bind an order, and the morning receipt marks it as bound by automation with the same one-time seed line.

## Accessibility and comfort

- The three-step strip is text plus icon, never color alone; "waiting" and "bound" are written out.
- Seed counts carry units and tabular figures; held and spent use different shapes as well as different words.
- The queue is keyboard-reorderable with announced positions ("Corn #12, position 2 of 4").
- Reduced motion: the strip changes state in place; the receipt appears without counting.
- Sound is opt-in: a soft click on queueing and a warmer chime on binding.
- At 360 px the Planting desk stacks preview, pickers and the capacity line with no horizontal overflow, and the primary button keeps a 44 px target.
- Axe is clean (no serious/critical) on the desk; the three-step strip's accessible name reads "Intent done, Slot waiting, Seed held" and matches the visible words.

## Player mental model and learnability

- **Prerequisites:** the student knows seed is a finite resource and machines do the planting.
- **Likely misconception:** "Placing an order plants the field and spends seed." The three-step strip and the queued card's "seed in the barn" correct it immediately.
- **First success:** placing an order, seeing it queue, and confirming the barn count is unchanged.
- **Teaching order:** capacity line -> intent -> queue -> binding receipt -> cancellation without loss.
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
- [ ] Field, crop and machine are pickers, and the seed amount is bounded in bags with a default and the barn count beside it.
- [ ] The order button states whether it will queue or bind, and the seed consequence, before it is pressed.
- [ ] Both outcomes end in a receipt: "queued - no seed spent" with a position, or a one-line binding receipt with the order id.
- [ ] At 360 px the Planting desk has no horizontal overflow and the primary button keeps a 44 px target.
- [ ] Axe reports no serious or critical violations; the three-step strip is readable as text, not color alone.

## Core dependencies (out of scope)

- The engine owns capacity derivation, phase limits and the binding decision; the UI displays slots and never grants one itself.
- Seed inventory and deduction are engine authority; the receipt reports the engine's number.
- Queue ordering and activation policy belong to the scheduler; the UI can only show and request.

