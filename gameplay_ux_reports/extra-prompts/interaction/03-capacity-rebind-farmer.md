# Purchases that actually add hands and machines - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/03-capacity-rebind-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Capacity board shows the engine's crew and machine slot totals, and the equipment desk shows condition and out-of-service state, but there is no per-contributor binding, pending delivery chip, slot delta in a purchase preview, idle warning or throughput compare.

## What the prompt asks for

- **Honest capacity:** the slots dispatchable each phase come from what the farm owns - serviceable machines, crew, trucks - not a constant.
- **Purchase rebinds:** a bought machine or hired hand changes slots within the same saved run, without restarting the day.
- **Idle becomes busy:** extra capacity turns waiting orders into dispatched and settled work.
- **Clear attribution:** the capacity panel says which machine or hand contributed which slot.
- **No phantom capacity:** an undelivered, broken or laid-up machine does not count, and the panel says why.
- **Informed buying:** the shop preview shows the capacity change before the player pays.
- **Where it appears:** the Capacity card on the Farm board, the Machinery desk and Crew panel, the Shop purchase preview and the dispatch ticker; Manual's `buy_machine`, `hire_worker`, `get_action_capacity`, `get_machinery_status` forms and a capacity table with phase, slots, used and idle; the AI cockpit's before/after capacity numbers per purchase.
- **Screens:** a per-phase bar split into used and idle with contributor chips, an excluded-units list with reasons, a throughput compare, a purchase preview with slot delta, and the empty state "No machines yet. The farm runs on crew alone; the shop shows what a machine would add."
- **Never hide:** a machine out of service, an injured hand, or a slot held back as overhead reserve.
- **Estimates vs settled:** the preview labels estimates; delivery and settlement are engine values.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Capacity visible | partial | partial | partial | `CapacityBoard` shows crew slots, machine slots, serviceable trucks and active/queued/paused counts (`work-orders-desk.tsx:152-219`); `CapacityView` carries exactly six numbers (`protocol.ts:3838-3846`, `observation.ts:5086-5100`) |
| Per-phase used / idle split | no | no | no | No phase breakdown or idle count is rendered; the board says "Crew-hour bar and overhead reserve are not published" (`work-orders-desk.tsx:203-206`) |
| Contributor list (unit, condition, slots) | partial | partial | partial | Fleet chips show machines, average condition, out of service and laid up (`equipment-desk.tsx:766-773`); machine detail shows condition and out-of-service (`equipment-desk.tsx:1217-1291`); no unit-to-slot mapping exists |
| Excluded units listed with a reason | partial | partial | no | Equipment shows out-of-service badges and repair time (`equipment-desk.tsx:1278-1291`); the capacity board never lists grounded, undelivered, laid-up or injured contributors |
| Purchase preview with slot delta | no | partial | no | Shop compares new/used/lease with price, delivery and cash after (`shop-dialog.tsx:324-395`); the action summary shows delivery lead only (`action-summary.ts:274-330`); no slot delta |
| Pending chip until delivery | no | no | no | Delivery ladder is a fuel-tier list (`equipment-desk.tsx:876-898`), not a machinery delivery tracker; no pending capacity chip |
| Hire crew slot impact | partial | partial | no | Hire form has role, skill, wage, candidate slot (`action-fields.ts:624-634`); the Crew panel lists hands, wages, fatigue and owner hours (`workforce-panel.tsx:44-173`); no crew-slot delta |
| Idle slot warning / suggestion | no | no | no | The board shows queued counts but no idle count and no "this slot would sit idle" note (`work-orders-desk.tsx:180-206`) |
| Throughput compare before/after | no | no | no | No dispatched/settled history per phase is available or rendered |
| Capacity from owned, serviceable units | yes | yes | yes | Engine derives slots from delivered, serviceable, ungrounded machines and real staff (`scheduler/capacity.ts:355-420`); trucks follow the serviceable fleet (`scheduler/capacity.ts:391-417`) |
| Overhead reserve shown | no | no | no | The reserve exists in the engine but the board says it is not published (`work-orders-desk.tsx:203-206`); `get_action_capacity` publishes it (`scheduler.ts:258-330`) |
| Owner hours beside slots | partial | partial | no | Owner hours appear in the Crew panel and Owner's day card (`workforce-panel.tsx:67-80`, `people-desk.tsx:708-795`), not on the capacity board |
| Receipt's slot delta matches the card | no | no | no | The receipt is generic (`journal-panel.tsx:192-251`); no slot delta is ever printed |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

## Gaps

- **The wire contract is thinner than the engine.** `get_action_capacity` publishes crew hours, reserves, owner hours, machines, trucks, bound machines, schedulable machines and crew (`scheduler.ts:258-330`), but `TurnContext.capacity` keeps only six totals (`protocol.ts:3838-3846`). The rich readout is one specialist action away, and the board's "Open capacity details" button only renders if that action is in the catalog (`work-orders-desk.tsx:207-216`, `251-253`).
- **No attribution.** Nothing joins a slot to the machine, truck or hand that provides it; the equipment desk knows each machine's condition and out-of-service flag but never says "this one contributes a slot".
- **No pending state.** A bought machine is invisible to the capacity board until the day it delivers; the shop shows a lead time (`shop-dialog.tsx:352-358`) but no "+1 slot from day N" chip.
- **No idle/waiting join.** The board knows `queued` as a number (`work-orders-desk.tsx:199-201`) but cannot say which waiting orders a new slot would serve.
- **No before/after throughput.** Dispatched and settled counts per phase are not on the wire, so the compare view cannot be honest yet.
- **Reserve is hidden.** The overhead reserve and crew-hour bar exist in the engine readout (`scheduler.ts:258-330`) but are explicitly declared unpublished in the board (`work-orders-desk.tsx:203-206`).
- **Hire preview is a raw form.** `hire_worker` is a schema form with role, skill, wage and candidate slot (`action-fields.ts:624-634`); it does not name the crew slot or availability the hire would add.

## Proposed UX

- **Capacity card (Farm board or Crew tray, above Work orders):** a per-phase bar for Morning, Afternoon and Evening split into used, idle and reserve, with the numbers written beside each segment. A contributor chip row follows: one chip per machine, truck and crew group with a small icon, a name, a condition badge and "+N slots"; excluded units sit greyed with a reason ("in shop until day 52", "not delivered - day 12").
- **Contributor row (expands):** unit name, condition, serviceability, the slots it provides, and a link to its record or repair action.
- **Purchase preview (Shop and action dialog):** a capacity block - "Slots now 4 -> 5 when delivered on day 12", the upkeep, and one caution line when the new slot would sit idle ("3 queued orders could use it").
- **Pending chip:** the Capacity card shows a dashed chip "+1 machine slot - tractor, day 12" until delivery flips it to a real contributor chip with a short journal line.
- **Throughput compare:** two columns - orders dispatched and settled before and after a purchase - with a plain delta ("+3 harvest orders this week") and the window stated.
- **Idle warning:** an amber note when a purchase adds capacity nothing uses, listing the waiting orders that need a capability the slot has.
- **Empty state:** "No machines yet. The farm runs on crew alone; the shop shows what a machine would add."
- **Primary flow:** read the phase bar -> open a contributor -> preview a purchase -> pay -> watch the pending chip -> see the delivered chip and a dispatched order.

## Data and server needs

- Extend `CapacityView` (`protocol.ts:3838-3846`) with per-phase `windowHours`, `used`, `idle`, `reserve`, contributor rows (unit id, kind, condition, serviceable, slots) and excluded rows with a reason; the engine already computes the first set in `get_action_capacity` (`scheduler.ts:258-330`) and the exclusions in `capacityResourcesForState` (`scheduler/capacity.ts:355-420`).
- Publish pending deliveries per machine with the day the slot begins (`machine-dossier.ts:1071-1075` already recognizes delivery fields).
- Publish dispatched and settled order counts per phase for the throughput compare.
- Add the crew-slot delta and availability to the `hire_worker` preview.
- Ensure one engine readout feeds both the Capacity card and `get_action_capacity`, so the numbers cannot disagree.

## Accessibility

- The capacity bar uses a pattern plus a label for used, idle and reserve segments, never colour alone.
- Numbers carry units ("slots", "hours") and tabular figures; deltas read "+2" with an arrow and a word.
- The contributor list is a table with row actions; the purchase preview is reachable before the Buy button.
- Reduced motion: bars resize instantly with a short outline on the changed segment.
- Plain copy: "rebind" never appears; the player reads "the new machine adds a slot".
- 360 px: the per-phase bars stack with their text totals, contributor chips wrap, and Preview and Buy are 44 px targets.
- Axe: no serious/critical violations with the purchase preview open; the idle and reserve segments are described in text and the bar is never the only carrier.

## Player mental model and learnability

- **Prerequisites:** the student knows more equipment means more work can happen at once.
- **Likely misconception:** buying a machine gives capacity immediately; the preview must say "when delivered and serviceable" and the card shows a pending chip.
- **First success:** the first delivered machine fills an idle slot and completes an order it could not have done before.
- **Teaching order:** read capacity -> preview a purchase -> buy -> delivery -> slot appears -> throughput rises.
- **Safe practice:** Practice mode with a cheap used machine; the player can compare a hire and a machine at the same price.

## Usability risks

- **Paid-for capacity never appears** - prevention: the pending chip and delivery day; recovery: a support link that shows the machine's state and the contributor list.
- **Displayed slots exceed real dispatches** - prevention: the card always pairs slots with used and settled counts; recovery: the throughput compare exposes the gap.
- **A broken machine is counted as a slot** - prevention: a serviceability badge on every contributor; recovery: a repair card link.
- **Capacity numbers differ between card and tool output** - prevention: one shared engine readout feeds both; recovery: a "where does this number come from" tooltip citing the last tick.
- **Buy is disabled with no reason** - prevention: the reason under the button; recovery: an alternate financing option.
- **Idle capacity is read as zero used** - prevention: used, idle and reserve each labelled with numbers; recovery: open the contributor list.

## Emotional experience and pacing

- **Before:** anticipation - the farm feels constrained.
- **During:** the small suspense of the delivery wait, then the pleasure of a full dispatch list.
- **After:** vindication that the investment mattered.
- **Peak and ending:** the peak is the first phase where every slot is used and more orders settle than before; the ending is a capacity history that shows growth over the season. Remove the suspicion that purchases are cosmetic.

## Juice and feedback moments

- **Slot lights up** (level 2): the idle segment fills and a waiting order card moves into it; reduced motion: instant fill with a 120 ms outline; sound: soft mechanical click, opt-in.
- **Delivery day** (level 2): the pending chip flips to a contributor chip with the slot delta; reduced motion: static swap; sound: none.
- **Throughput milestone** (level 3, earned): the compare view stamps "+N settled orders this week" with the two columns side by side; reduced motion: static stamp; sound: quiet chime, opt-in.

## Open questions

- Should capacity be shown per phase or as a daily total first, with phases one layer down?
- How much delivery delay is fun before a purchase feels like a punishment?
- Should the player see a machine's marginal contribution after a season, so a bad purchase is learnable rather than just felt?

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

- Capacity resources, per-phase slot derivation and the overhead reserve are engine-owned (`scheduler/capacity.ts:355-420`); the UI displays them and never recomputes them.
- Delivery, serviceability and crew availability are engine state; the UI must not assume a purchase is usable the same day.
- Real dispatched and settled counts must be published per phase for the throughput compare.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
