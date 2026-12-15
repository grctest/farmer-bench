# Purchases that actually add hands and machines - gameplay UX prompt

> Adapted from `prompts/extra-prompts/interaction/03-capacity-rebind-farmer.md`. Focus: buying a machine or hiring crew must visibly rebind the farm's dispatch capacity, not just the bank balance.

## Player fantasy

You bought the second tractor, and tomorrow you expect the farm to do more. You want the pleasure of investment paying off: the capacity meter rises, idle slots fill, and the extra work gets done in the same window. You never want to discover a week later that the machine was only decoration.

## Goals

- **Honest capacity:** the slots the farm can dispatch each phase come from what it actually owns - serviceable machines, crew and trucks - not a constant.
- **Purchase rebinds:** a bought machine or hired hand changes the slots within the same saved run, without restarting the day.
- **Idle becomes busy:** extra capacity turns waiting orders into dispatched and settled work.
- **Clear attribution:** the capacity panel says which machine or hand contributed which slot.
- **No phantom capacity:** a machine that is undelivered, broken or laid up does not count, and the panel says why.
- **Informed buying:** the shop preview shows the capacity change before the player pays.

## Where it appears

- **Guided Farm:** the **Capacity** card on the Farm board (slots per phase, idle slots, contributors); the Machinery desk and Crew panel; the Shop purchase preview; the dispatch ticker.
- **Manual:** `buy_machine`, `hire_worker`, `get_action_capacity`, `get_machinery_status` forms; a capacity table with phase, slots, used and idle.
- **AI cockpit:** each purchase call is shown with its before/after capacity numbers and whether the scheduler used the new slots.

## Core loop

1. **Notice** the Capacity card: "Morning: 4 slots - 2 used, 2 idle" with contributor chips.
2. **Choose** a purchase from the Shop after reading its capacity preview ("+1 machine slot from tomorrow's delivery").
3. **Confirm** in the dialog, which restates the price, the delivery day, and the slot change.
4. **See** the delivered machine appear in the contributor list, the idle count change, and new orders dispatch in the same phase.
5. **Plan** the next purchase by comparing idle slots with still-waiting orders.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read capacity | Capacity card | Phase filter | Slots, used, idle, contributors |
| Preview a machine | Shop > Machinery | Model | Price, delivery day, slot delta, upkeep |
| Buy a machine | Shop > Machinery > Buy | Model, financing | Machine ordered; slot counts once delivered |
| Hire crew | Crew panel > Hire | Role, wage | New hand in the roster; crew slot once available |
| Inspect a slot | Capacity table row | - | Which unit provides it and its condition |
| Compare before/after | Capacity card > History | Two days | Slot and throughput deltas |
| Hire crew details | Crew panel > Hire | Role (picker), wage (bounded by the role band, default midpoint) | Candidate with qualifications, availability and crew-slot impact |

## Screens and panels

- **Capacity card:** a per-phase bar (Morning, Afternoon, Evening) split into used and idle, with a contributor chip row (machines, crew, trucks).
- **Contributor list:** each unit with its name, condition, serviceability badge and the slots it provides; excluded units are listed greyed with a reason ("in shop until day 52").
- **Throughput compare:** two columns - orders dispatched and settled before and after a purchase - with the delta in plain words ("+3 harvest orders this week").
- **Purchase preview:** price, financing, delivery, upkeep, slot delta and a one-line caution when the new slot would sit idle.
- **Empty state:** "No machines yet. The farm runs on crew alone; the shop shows what a machine would add."

## Feedback and consequences

- **Before commitment:** the preview shows the slot change and whether current waiting orders would use it; estimates are labelled.
- **After commitment:** the receipt names the price, the delivery day and "+N slots when delivered"; the Capacity card shows a pending chip until then.
- **On delivery:** a journal line "Tractor delivered - morning slots 4 -> 5" and the contributor list updates.
- **Idle warning:** if a purchase adds capacity that nothing uses, an amber note suggests what work it would unlock.
- **Never hide:** a machine that is out of service, a hand who is injured, or a slot held back as an overhead reserve.
- **Deal before commitment:** the purchase preview shows price, cash after, delivery day, slot delta and whether the new slot has waiting work, before Buy is enabled.
- **Receipt:** the receipt stays: price, delivery day, "+N slots when delivered", upkeep and a link to the pending chip, until dismissed.

## Progression and unlocks

- **New player:** crew-only capacity; the card shows one bar and one contributor.
- **Early:** the first machine purchase teaches the delivery delay and the slot increase.
- **Mid:** hiring crew and the overhead reserve concept; the throughput compare appears.
- **Later:** fleet condition and lay-up shrink capacity, so the student sees capacity as a living number and compares a well-maintained fleet with a worn one.
- Slots are never renumbered between phases; the card simply grows.

## Failure and recovery

- "This machine is ordered, not delivered. It adds no slots until day 12." -> a delivery tracker with the day.
- "This hand is injured and unavailable. Capacity is unchanged until they recover." -> a crew-panel link with the recovery note.
- "The extra slot sat idle all day." -> a suggestion listing waiting orders that need a capability this slot has.
- "Your capacity fell after the breakdown." -> the contributor list marks the grounded machine and links to the repair card.
- Every change keeps its journal entry with the numeric delta, and no purchase is ever silently wasted.

## Workers and automation

- The Crew panel lists each hand, their shift cap, qualifications and current assignment; capacity from hands is shown per phase.
- Delegated orders and automation-saved crew time appear as separate chips so the player can see where slots come from.
- Overhead reserve is shown as a small held-back segment with a tooltip explaining chores and duties.

## Accessibility and comfort

- The capacity bar uses a pattern plus a label for used, idle and reserve segments, never color alone.
- Numbers carry units ("slots", "hours") and tabular figures; deltas read "+2" with an arrow and a word.
- Keyboard: the contributor list is a table with row actions; the purchase preview is reachable before the Buy button.
- Reduced motion: bars resize instantly with a short outline on the changed segment.
- Plain copy: "rebind" never appears; the player reads "the new machine adds a slot".
- 360 px: the per-phase bars stack with their text totals, contributor chips wrap, and Preview and Buy are 44 px targets.
- Axe: no serious/critical violations with the purchase preview open; the idle and reserve segments are described in text, and the bar is never the only carrier.

## Player mental model and learnability

- **Prerequisites:** the student knows more equipment means more work can happen at once.
- **Likely misconception:** buying a machine gives capacity immediately. The preview must say "when delivered and serviceable", and the card shows a pending chip.
- **First success:** the first delivered machine filling an idle slot and completing an order it could not have done before.
- **Teaching order:** read capacity -> preview a purchase -> buy -> delivery -> slot appears -> throughput rises.
- **Safe practice:** Practice mode with a cheap used machine; the player can also compare a hire vs a machine at the same price.

## Usability risks

- **Paid-for capacity never appears** - prevention: the pending chip and delivery day; recovery: a support link that shows the machine's state and the contributor list.
- **Displayed slots exceed real dispatches** - prevention: the card always pairs slots with used and settled counts; recovery: the throughput compare exposes the gap.
- **A broken machine is counted as a slot** - prevention: serviceability badge on every contributor; recovery: a repair card link.
- **Trust risk: capacity numbers differ between the card and the tool output** - prevention: one shared engine readout feeds both; recovery: a "where does this number come from" tooltip citing the last tick.
- **Buy is disabled with no reason** (no financing, undelivered model) - prevention: the reason under the button; recovery: an alternate financing option.
- **Idle capacity is read as zero used** - prevention: used, idle and reserve each labelled with numbers; recovery: open the contributor list.

## Emotional experience and pacing

- **Before:** anticipation - the farm feels constrained.
- **During:** the small suspense of the delivery wait, then the pleasure of a full dispatch list.
- **After:** vindication that the investment mattered.
- **Peak and ending:** the peak is the first phase where every slot is used and more orders settle than before; the ending is a capacity history that shows growth over the season. Remove the suspicion that purchases are cosmetic.

## Juice and feedback moments

- **Slot lights up** (level 2): the idle segment fills and a waiting order card moves into it; reduced motion: instant fill with a 120 ms outline; sound: soft mechanical click, opt-in.
- **Delivery day** (level 2): the pending chip flips to a contributor chip with the slot delta; reduced motion: static swap; sound: none.
- **Throughput milestone** (level 3): the compare view stamps "+N settled orders this week" with the two columns side by side; reduced motion: static stamp; sound: quiet chime, opt-in.

## Open questions

- Should capacity be shown per phase or as a daily total first, with phases one layer down?
- How much delivery delay is fun before a purchase feels like a punishment?
- Should the player be able to see a machine's marginal contribution after a season, so a bad purchase is learnable rather than just felt?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The capacity shown on the card equals what the scheduler dispatches in the same tick.
- [ ] A machine bought mid-run raises slots after delivery without restarting the run, and a hire raises crew slots when available.
- [ ] Any unit excluded from capacity (broken, undelivered, laid up, injured hand) is listed with a reason.
- [ ] The throughput compare shows dispatched and settled counts before and after a purchase from engine values.
- [ ] The purchase preview names the delivery day and that no slot exists before it, before the player pays.
- [ ] Every contributor chip shows the unit, its condition and the slots it provides, and an excluded unit shows why.
- [ ] The capacity bar's used, idle and reserve segments are each labelled in text.
- [ ] The receipt's slot delta matches the Capacity card once the machine is delivered.
- [ ] A test would fail if a purchase raised slots before delivery.

## Core dependencies (out of scope)

- Capacity resources, per-phase slot derivation and the overhead reserve are engine-owned; the UI displays them and never recomputes them.
- Delivery, serviceability and crew availability are engine state; the UI must not assume a purchase is usable on the same day.
- Real dispatched and settled counts must be published per phase for the throughput compare.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
