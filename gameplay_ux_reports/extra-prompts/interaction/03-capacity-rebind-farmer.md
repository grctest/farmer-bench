# Capacity rebind - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/03-capacity-rebind-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine publishes a bounded capacity slice - active, queued, paused, machine slots, crew slots and serviceable trucks (`src/_elysia/app/src/protocol.ts:4348-4355`) - and the Work Orders desk renders crew and machine slots as pips with a "Not published" note for the crew-hour bar and overhead reserve (`src/_astro/src/components/game/work-orders-desk.tsx:180-206`). Dealer machines carry lead times and machine records carry condition, out-of-service and repair days (`src/_elysia/app/src/protocol.ts:3366-3389, 3450-3504`). What the prompt asks for is a purchase-to-capacity story the dashboard does not tell: there is no Capacity card on the Farm board, no contributor list naming which machine or hand provides which slot, no pending chip between order and delivery, no shop preview of the slot delta, and no throughput compare showing that waiting work actually settled after the slot appeared.

## What the prompt asks for

- **Honest capacity:** slots per phase come from serviceable machines, crew and trucks, not a constant.
- **Purchase rebinds:** a bought machine or hired hand changes slots in the same saved run, without restarting the day.
- **Idle becomes busy:** extra capacity turns waiting orders into settled work.
- **Clear attribution:** the capacity panel says which unit contributed which slot.
- **No phantom capacity:** undelivered, broken or laid-up machines do not count, and the panel says why.
- **Informed buying:** the shop preview shows the capacity change before payment.
- **Surfaces:** Capacity card, Machinery desk, Crew panel, Shop purchase preview, dispatch ticker, throughput compare.
- **Feedback:** receipt names price, delivery day and "+N slots when delivered"; a journal line marks delivery.
- **Accessibility:** used/idle/reserve labelled with pattern + text, tabular units, keyboard contributor table, 360 px bars, 44 px Preview/Buy.
- **Progression:** crew-only -> first delivery -> hires and reserve -> worn fleet and capacity compare.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" = what the agent can call or read through tools and `TurnContext`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Slot counts published from owned resources | partial | partial | partial | `CapacityView` (`src/_elysia/app/src/protocol.ts:4348-4355`); rendered as pips (`src/_astro/src/components/game/work-orders-desk.tsx:184-196`) |
| Used / idle / reserve segments labelled in text | partial | no | no | Active/queued/paused counts are shown (`src/_astro/src/components/game/work-orders-desk.tsx:198-202`); the crew-hour bar and overhead reserve are explicitly not published (`:203-205`) |
| Capacity card on the Farm board | no | no | no | The Farm desk shows an Active domains disclosure and notices (`src/_astro/src/components/game/farm-desk.tsx:172, 624-638`), no capacity panel |
| Contributor list naming each machine/hand and slots | no | no | no | Machine records carry condition and service state (`src/_elysia/app/src/protocol.ts:3450-3504`), but no slot attribution view exists |
| Excluded units listed with a reason | partial | no | partial | `outOfService`, `laidUp`, `repairTimeDays` and `partsStatus` are published (`src/_elysia/app/src/protocol.ts:3472-3484`) and the equipment desk badges Laid up / Repair Nd (`src/_astro/src/components/game/equipment-desk.tsx:256-284`) |
| Pending chip between order and delivery | partial | no | partial | `leadTimeDays` and `availableDay` are published (`src/_elysia/app/src/protocol.ts:3386, 3480-3482`); no pending capacity chip is rendered |
| Per-phase slot breakdown | no | no | no | `CapacityView` has no phase dimension (`src/_elysia/app/src/protocol.ts:4348-4355`) |
| Shop preview shows slot delta and delivery day | partial | partial | partial | Dealer rows show price and lead time (`src/_elysia/app/src/protocol.ts:3370-3389`; `src/_astro/src/components/game/shop-dialog.tsx:500-575`); action summaries show price/cash after (`src/_astro/src/game/action-summary.ts:230-318`), no slot delta |
| Receipt names "+N slots when delivered" | no | no | no | Generic ToolReceipt stage (`src/_astro/src/components/game/action-dialog.tsx:1043-1090`) with no capacity line |
| Throughput compare dispatched vs settled before/after | no | no | no | Day recap lists completed work orders (`src/_elysia/app/src/protocol.ts:4292-4297`); no compare view joins them to a purchase |
| Bounded hire inputs | partial | partial | partial | `head`/`headCount` have `min: 1` (`src/_astro/src/game/action-fields.ts:847-849`); wage has a unit but no role band (`src/_astro/src/game/action-fields.ts:664`) |
| Live capacity tool for experts | partial | partial | partial | A "Open capacity details" button opens `get_action_capacity` (`src/_astro/src/components/game/work-orders-desk.tsx:207-216`) |
| Idle warning suggesting waiting work | no | no | no | No suggestion links idle slots to queued orders; suggestions cover fatigue and deadlines (`src/_astro/src/game/suggestions.ts:397-406`) |
| 360 px bars and 44 px targets | no | no | no | Pips are inline spans (`src/_astro/src/components/game/work-orders-desk.tsx:180-202`); the button is `size="sm"` (`:208-215`) |

## Gaps

- **[Critical] No capacity-to-purchase link.** `CapacityView` is a single undated snapshot (`protocol.ts:4348-4355`) and the dealer view publishes `leadTimeDays` (`protocol.ts:3386`), but no surface shows "+1 slot from tomorrow's delivery" before payment or a pending chip afterwards. The prompt's first success - a delivered slot completing an order it could not have done - has no UI.
- **[Critical] No contributor attribution.** The slot counts are anonymous pips (`work-orders-desk.tsx:184-190`). Nothing says which machine or hand provides a slot, so "paid-for capacity never appears" has no diagnosis path.
- **[High] No per-phase view or overhead reserve.** The capacity view has no phase field (`protocol.ts:4348-4355`), and the desk states the crew-hour bar and overhead reserve are unpublished (`work-orders-desk.tsx:203-205`). A player cannot see a slot held back for chores.
- **[High] No throughput compare.** Completed work orders are published with id, operation, field and acres (`protocol.ts:4292-4297`), but no view compares dispatched and settled counts before and after a purchase. The prompt's "vindication that the investment mattered" is absent.
- **[Medium] Empty fleet / broken machine language is partial.** The equipment desk lists average condition, out-of-service count and laid-up count (`equipment-desk.tsx:326-338, 808-810`) and the machine detail shows condition, repair days and out-of-service (`equipment-desk.tsx:1404-1478`), but not as capacity exclusions.
- **[Medium] The receipt carries no capacity line.** The settlement/action receipt renders `receiptLinesFromDetails` over top-level primitives (`action-dialog.tsx:984-1012, 1043-1090`), so a slot delta cannot survive to the receipt.
- **[Medium] An idle slot raises no suggestion.** `suggestions.ts` handles fatigue and deadlines (`suggestions.ts:397-406`), not idle capacity against waiting orders.
- **[Medium] Small targets and no small-screen layout.** The only control is a `size="sm"` button (`work-orders-desk.tsx:207-216`); bars are inline spans with no stacked text layout.

## Proposed UX

- **Capacity card on the Farm board.** A compact panel with one bar per phase (Morning, Afternoon, Evening) split into used, idle and reserve, each segment labelled with a number and a pattern, plus a contributor chip row. Reuse the existing `CapacityView` numbers (`protocol.ts:4348-4355`); do not compute slots locally.
- **Contributor list.** A keyboard-navigable table: unit name, condition, serviceability badge and slots provided; excluded units greyed with a reason ("in shop until day 52", "laid up", "injured hand"). The machine record already carries `outOfService`, `repairTimeDays`, `laidUp` and `partsStatus` (`protocol.ts:3472-3484`).
- **Shop capacity preview.** Extend the ActionDialog Review stage (`action-dialog.tsx:474-506`) with price, financing, delivery day, slot delta and a caution when the new slot would sit idle. The dealer lead time is the source (`protocol.ts:3386`); the estimate is labelled as an estimate.
- **Pending chip and delivery line.** After purchase the Capacity card shows a pending chip with the delivery day; on delivery a journal line reads "Tractor delivered - morning slots 4 -> 5". No new desk: this is the existing card plus journal.
- **Throughput compare.** Two columns of dispatched and settled orders before and after the purchase from day-recap data (`protocol.ts:4292-4297`), with a plain delta ("+3 harvest orders this week").
- **Idle suggestion.** Reuse the suggestions panel (`src/_astro/src/components/game/suggestions-panel.tsx`) to list waiting orders a new capability would unlock.
- **Empty state and copy.** "No machines yet. The farm runs on crew alone; the shop shows what a machine would add." Avoid the word "rebind" entirely.

## Data and server needs

- Keep `CapacityView` as the single source (`protocol.ts:4348-4355`); add per-phase slots, used/idle/reserve, contributor id/name/condition/slots, and exclusion reasons. The current view cannot support the card on its own.
- A `capacityDelta` block is needed on the purchase preview and receipt: `slotDelta`, `deliveryDay`, `serviceableOnDay`, `cashAfterCents` and `upkeepCents`. Dealer rows already carry price and lead time (`protocol.ts:3370-3389`).
- Delivery and breakdown journal lines need a capacity delta field; `FarmDelta` currently has cash, inbox, alerts and deadlines only (`src/_astro/src/game/feedback.ts:5-22`).
- Throughput compare needs published dispatched and settled counts per phase; `CapacityView.active/queued/paused` is a snapshot and day recap carries completed orders (`protocol.ts:4292-4297`).
- The crew-hour bar and overhead reserve are explicitly unpublished (`work-orders-desk.tsx:203-205`); the UI must say "not published" rather than draw a reserve segment.
- Redaction: machine and worker ids are internal; show the unit name and condition, with a short reference where a receipt needs one.

## Accessibility

- The capacity bar uses a pattern plus a label for used, idle and reserve, never colour alone; today the pips are colour spans with a number (`work-orders-desk.tsx:184-190`).
- Numbers carry units ("slots", "hours") and tabular figures; deltas read "+2" with a word. The pips are already `tabular-nums` (`:185-195`).
- Keyboard: the contributor list is a table with row actions, and the purchase preview is reachable before Buy. Today there is no contributor table and the only button follows the pips (`:207-216`).
- Reduced motion: bars resize instantly with a short outline on the changed segment. Guided Farm allows level 2, Manual 1 and AI 0-1 (`src/_astro/src/game/juice.ts:6-16`).
- Plain copy: "rebind" never appears; the player reads "the new machine adds a slot".
- At 360 px per-phase bars stack with their text totals, contributor chips wrap, and Preview and Buy are 44 px targets. Axe cleanliness with the preview open is `unverified static` until run.

## Player mental model and learnability

- **Prerequisites:** the student knows more equipment means more work can happen at once; the capacity pips teach a first reading (`work-orders-desk.tsx:180-202`).
- **Likely misconception:** buying a machine gives capacity immediately. The preview says "when delivered and serviceable" and the card shows a pending chip - neither exists today.
- **First success:** the first delivered machine filling an idle slot and completing an order it could not have done before.
- **Teaching order:** read capacity -> preview purchase -> buy -> delivery -> slot appears -> throughput rises.
- **Safe practice:** the practice flag at session start (`src/_astro/src/islands/PlayScreen.tsx:501-507`) can host a cheap used machine; no such scenario exists today.

## Usability risks

- **Paid-for capacity never appears** - prevention: pending chip and delivery day; recovery: a support link showing machine state and contributor list. Today only generic machine status exists (`equipment-desk.tsx:1404-1478`).
- **Displayed slots exceed real dispatches** - prevention: pair slots with used and settled counts; recovery: throughput compare exposes the gap. Today only active/queued/paused counts exist (`work-orders-desk.tsx:198-202`).
- **A broken machine counted as a slot** - prevention: serviceability badge on every contributor; recovery: repair-card link. The data exists (`protocol.ts:3472-3484`) but is not joined to capacity.
- **Trust risk: capacity numbers differ between card and tool output** - prevention: one engine readout feeds both (`get_action_capacity` via the existing button, `work-orders-desk.tsx:207-216`); recovery: a "where does this number come from" tooltip citing the last tick.
- **Buy is disabled with no reason** - prevention: reason under the button (no financing, undelivered model); recovery: alternate financing. The shop currently shows price rows (`shop-dialog.tsx:500-575`) with no capacity reason.
- **Idle capacity is read as zero used** - prevention: used, idle and reserve each labelled with numbers; recovery: open the contributor list.

## Emotional experience and pacing

- **Before:** anticipation - the farm feels constrained; the capacity card makes the constraint legible.
- **During:** the small suspense of the delivery wait, then the pleasure of a full dispatch list; decision surfaces stay at level 1 (`juice.ts:6-16`).
- **After:** vindication that the investment mattered, shown in the throughput compare.
- **Peak and ending:** the peak is the first phase where every slot is used and more orders settle; the ending is a capacity history showing growth over the season. Remove the suspicion that purchases are cosmetic.

## Juice and feedback moments

- **Slot lights up** (level 2): the idle segment fills and a waiting order card moves into it; reduced motion: instant fill with a 120 ms outline; sound: soft mechanical click, opt-in.
- **Delivery day** (level 2): the pending chip flips to a contributor chip with the slot delta; reduced motion: static swap; sound: none.
- **Throughput milestone** (level 3): the compare view stamps "+N settled orders this week" with two columns; reduced motion: static stamp; sound: quiet chime, opt-in. Manual/AI cap this at 1-0 (`juice.ts:6-16`).

## Open questions

- Should capacity be shown per phase or as a daily total first, with phases one layer down? The current view has no phase field (`protocol.ts:4348-4355`).
- How much delivery delay is fun before a purchase feels like a punishment? Lead time is published as `leadTimeDays` (`protocol.ts:3386`) but not projected onto slots.
- Should the player see a machine's marginal contribution after a season, so a bad purchase is learnable rather than just felt? No such compare exists.
- Does an overhead reserve improve trust or simply look like missing slots (`work-orders-desk.tsx:203-205`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Partial** - tool labels are humanised, but capacity is unattributed pips.
- [ ] Every expensive or irreversible action has a preview and confirmation. **Partial** - the dialog has both stages (`action-dialog.tsx:474-506`), no slot delta.
- [ ] The result is visible in the journal/inbox and inspectable. **Unmet** - no capacity line in `FarmDelta` (`feedback.ts:5-22`).
- [ ] The capacity shown equals what the scheduler dispatches in the same tick. **Unmet on the surface** - a snapshot is shown but not reconciled to dispatches.
- [ ] A machine bought mid-run raises slots after delivery without restarting. **Unmet on the surface** - no before/after capacity line.
- [ ] Excluded units are listed with a reason. **Unmet** - machine badges exist but are not capacity exclusions (`equipment-desk.tsx:256-284`).
- [ ] The throughput compare shows dispatched and settled counts from engine values. **Unmet** - day recap has completed orders only (`protocol.ts:4292-4297`).
- [ ] The purchase preview names delivery day and that no slot exists before it. **Unmet** - dealer rows show lead time (`protocol.ts:3386`), the preview does not.
- [ ] Every contributor chip shows unit, condition and slots; excluded units show why. **Unmet** - no contributor list.
- [ ] Used, idle and reserve are each labelled in text. **Unmet** - the reserve is explicitly unpublished (`work-orders-desk.tsx:203-205`).
- [ ] The receipt's slot delta matches the card after delivery. **Unmet** - generic receipt (`action-dialog.tsx:1043-1090`).
- [ ] At 360 px bars stack without overflow and targets are 44 px. **Unmet** - inline pips and `size="sm"`.
- [ ] A test would fail if a purchase raised slots before delivery. **Unmet on the client** - no joined view to assert against.

## Core dependencies (out of scope)

- Capacity resources, per-phase slot derivation and the overhead reserve are engine-owned; the UI displays them and never recomputes slots (`protocol.ts:4348-4355`).
- Delivery, serviceability and crew availability are engine state; the UI must not assume a purchase is usable the same day (`protocol.ts:3386, 3472-3484`).
- Real dispatched and settled counts must be published per phase for the compare; day recap currently carries completed orders only (`protocol.ts:4292-4297`).
- The crew-hour bar and overhead reserve are not published by the observation (`work-orders-desk.tsx:203-205`); the UI says so rather than drawing them.
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
