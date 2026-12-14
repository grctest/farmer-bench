# Purchases that actually add hands and machines - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/03-capacity-rebind-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - capacity is already derived from owned, delivered, serviceable machines and employed crew (grounded units excluded) and machinery or crew purchases exist as actions, but no Capacity card, contributor list, slot preview or throughput compare is shown anywhere; `get_action_capacity` is a tool with no desk surface.

## What the prompt asks for

- **Honest capacity:** the slots the farm can dispatch each phase come from what it actually owns - serviceable machines, crew and trucks - not a constant.
- **Purchase rebinds:** a bought machine or hired hand changes the slots within the same saved run, without restarting the day.
- **Idle becomes busy:** extra capacity turns waiting orders into dispatched and settled work.
- **Clear attribution:** the capacity panel says which machine or hand contributed which slot.
- **No phantom capacity:** an undelivered, broken or laid-up machine does not count, and the panel says why.
- **Informed buying:** the shop preview shows the capacity change before the player pays.
- **Where it appears:** Guided Farm's Capacity card, Machinery desk, Crew panel, Shop purchase preview and dispatch ticker; Manual's `buy_machine`, `hire_worker`, `get_action_capacity`, `get_machinery_status` forms and a capacity table; the AI cockpit's per-purchase before/after capacity.
- **Core loop:** notice "Morning: 4 slots - 2 used, 2 idle" with contributor chips -> read a purchase's capacity preview -> confirm price, delivery day and slot change -> see the delivered machine in the contributor list and new orders dispatch -> compare idle slots with still-waiting orders.
- **Screens:** per-phase bar split used/idle with contributor chips; contributor list with condition and serviceability, excluded units greyed with a reason; throughput compare before/after; purchase preview with slot delta and an idle caution; empty state "No machines yet."
- **Never hide:** a machine out of service, an injured hand, or a slot held back as overhead reserve.
- **Estimates vs settled:** the preview's slot change is an estimate until delivery; dispatched and settled counts are engine values.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Capacity derived from owned units | partial | partial | no | `capacityResourcesForState` counts serviceable, delivered, non-grounded machines, trucks and employed crew (`scheduler/capacity.ts:362-422`); the observation exposes only aggregate counts (`observe-views.ts:4667-4675`) |
| Capacity card on the Farm board | no | no | no | No component reads `machineSlots`/`crewSlots`; `farm-board.tsx` renders fields, herds and buildings only |
| Per-phase slots, used and idle | no | partial | no | `phaseCapacity` computes window, daylight, crew, machine and truck hours (`capacity.ts:476-523`); `get_action_capacity` returns them as raw tool data (`scheduler.ts:192-280`) |
| Contributor chips per unit | no | no | no | No projection attributes a slot to a machine or hand; `MachineView` lists units (`protocol.ts:1018-1053`) but not their slot contribution |
| Excluded units with a reason | no | partial | no | The engine excludes out-of-service, laid-up and undelivered units (`capacity.ts:391-417`); the machinery desk shows machine fields but no "excluded from capacity because…" row |
| Pending chip until delivery | no | partial | no | `availableDay`/`leadTimeDays` are machine fields (`protocol.ts:1037-1039`); the shop does not show them (`shop-dialog.tsx:112-130`) |
| Purchase capacity preview | no | partial | no | `buy_machine` and `hire_worker` are catalog actions (`action-catalog.ts:411-437`); their preview shows a generic result, not a slot delta |
| Hire raises crew slots | partial | partial | no | Crew is `1 + employed` (`capacity.ts:404-409`); `hire_worker` exists (`action-catalog.ts:425-437`); no before/after display |
| Idle warning when capacity is unused | no | no | no | No surface compares idle slots with waiting orders |
| Throughput compare | no | no | no | No dispatched/settled counts are published per phase for the UI |
| Overhead reserve visible | no | partial | no | Reserve is computed and subtracted (`capacity.ts:746-765`); `get_action_capacity` reports the reserved hours, the UI does not |
| Empty state | no | no | no | No capacity surface to hold one |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent.

## Gaps

- The capacity model is rich (`capacity.ts:362-523`) but invisible: no component in `src/_astro/src` reads `capacity.machineSlots`, `crewSlots` or `serviceableTrucks`.
- There is no attribution. The engine derives slots from a fleet and a crew, but nothing publishes "tractor T-2 -> 1 machine slot" so a contributor chip row cannot be honest yet.
- The shop preview is prose, not numbers: "Dealer inventory, financing, and delivery open in the purchase form" (`shop-dialog.tsx:121-124`) shows no price, delivery day or slot delta.
- Delivery is not a first-class state in the card. `availableDay` and `leadTimeDays` exist on `MachineView` (`protocol.ts:1037-1039`) but no pending chip or delivery-day line is rendered.
- There is no capacity table in Manual either; `get_action_capacity` is reachable only through the generic tool browser, and its dense result is formatted by the generic schema-form result renderer.
- No idle warning, no throughput compare and no dispatch ticker exist, so the player cannot see that a purchase paid off.
- Overhead reserve, milking reserve and duty reserve are subtracted in the engine (`capacity.ts:746-765`, `scheduler.ts:247-280`) but never explained to the player, so a "4 slots" number can look wrong against a 3-machine fleet.

## Proposed UX

- **Capacity card (Farm board, under the map):** a small header "Capacity this phase" with a per-phase tab strip (Morning / Afternoon / Evening). One stacked bar per phase split into used, idle and reserve, each segment labelled with a number. A contributor chip row underneath: machine icons, crew initials and truck icons, each chip with the slots it provides.
- **Contributor list (expand the card):** a table of unit, kind, condition, serviceability badge and slots provided. Excluded units are greyed with the reason inline ("in shop until day 52", "not delivered until day 12", "laid up for the year").
- **Purchase preview (Shop and action dialog):** price, financing, delivery day, upkeep, slot delta ("+1 machine slot when delivered"), and a caution line when the slot would sit idle ("No queued order needs this capability").
- **Pending chip:** the Capacity card shows "1 slot pending - tractor arrives day 12" until delivery; on delivery a journal line reads "Tractor delivered - morning slots 4 -> 5".
- **Idle warning:** when idle slots exist and orders wait, an amber note lists the waiting orders that need a capability the idle slot has.
- **Throughput compare:** two columns - orders dispatched and settled before and after a purchase - with a plain delta ("+3 harvest orders this week").
- **Empty state:** "No machines yet. The farm runs on crew alone; the shop shows what a machine would add."
- **Primary flow:** read the card -> open a purchase preview -> see the slot delta and delivery day -> buy -> watch the pending chip -> on delivery see the contributor list change and an order dispatch -> compare throughput.

## Data and server needs

- Publish per-phase capacity in `TurnContext`: `slots`, `used`, `idle`, `reserve` and `windowHours` for each phase, not only the current aggregate (`observe-views.ts:4667-4675`, `capacity.ts:476-523`).
- Publish per-unit attribution: `contributors: { id, kind, label, slots, condition, serviceable, excludedReason? }[]` from the capacity resources.
- Publish the reserves separately (overhead, standing duty, milking, chores) so the card can explain the gap between fleet size and slots (`scheduler.ts:247-280`).
- Extend the machine purchase preview details with `deliveryDay`, `slotDelta`, `upkeepCentsPerDay` and `idleAfterPurchase`.
- Add `get_action_capacity` and `get_machinery_status` to the Guided catalog and render their results in a dedicated capacity table rather than the generic form output (`scheduler.ts:192`).
- Publish dispatched and settled order counts per phase or per week for the throughput compare.
- Add `buy_land` to the Shop so acreage changes are also visible.
- Keep seed redaction unchanged.

## Accessibility

- The capacity bar uses a pattern plus a label for used, idle and reserve, never colour alone.
- Numbers carry units ("slots", "hours") and tabular figures; deltas read "+2" with an arrow and a word.
- Keyboard: the contributor list is a table with row actions; the purchase preview is reachable before the Buy button.
- Reduced motion: bars resize instantly with a short outline on the changed segment (`global.css:216-227`).
- Plain copy: "rebind" never appears; the player reads "the new machine adds a slot".

## Player mental model and learnability

- **Prerequisites:** the student knows more equipment means more work can happen at once.
- **Likely misconception:** buying a machine gives capacity immediately. The preview must say "when delivered and serviceable" and the card must show a pending chip.
- **First success:** the first delivered machine filling an idle slot and completing an order it could not have done before.
- **Teaching order:** read capacity -> preview a purchase -> buy -> delivery -> slot appears -> throughput rises.
- **Safe practice:** Practice mode with a cheap used machine; the player can also compare a hire with a machine at the same price.

## Usability risks

- **Paid-for capacity never appears** - prevention: the pending chip and delivery day; recovery: the contributor list shows the machine's state.
- **Displayed slots exceed real dispatches** - prevention: the card pairs slots with used and settled counts; recovery: the throughput compare exposes the gap.
- **A broken machine is counted as a slot** - prevention: a serviceability badge on every contributor; recovery: a repair-card link.
- **Trust risk: capacity numbers differ between the card and the tool output** - prevention: one shared engine readout feeds both; recovery: a "where does this number come from" tooltip citing the last tick.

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
- Should the player see a machine's marginal contribution after a season, so a bad purchase is learnable rather than just felt?
- Is the overhead reserve understandable as a held-back segment, or does it need its own explainer?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The capacity shown on the card equals what the scheduler dispatches in the same tick.
- [ ] A machine bought mid-run raises slots after delivery without restarting the run, and a hire raises crew slots when available.
- [ ] Any unit excluded from capacity (broken, undelivered, laid up, injured hand) is listed with a reason.
- [ ] The throughput compare shows dispatched and settled counts before and after a purchase from engine values.

## Core dependencies (out of scope)

- Capacity resources, per-phase slot derivation and the overhead reserve are engine-owned; the UI displays them and never recomputes them.
- Delivery, serviceability and crew availability are engine state; the UI must not assume a purchase is usable on the same day.
- Real dispatched and settled counts must be published per phase for the throughput compare.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The capacity model is rich (`capacity.ts:362-523`) but invisible: no component in `src/_astro/src` reads `capacity.machineSlots`, `crewSlots` or `serviceableTrucks`.
  - There is no attribution. The engine derives slots from a fleet and a crew, but nothing publishes "tractor T-2 -> 1 machine slot" so a contributor chip row cannot be honest yet.
  - The shop preview is prose, not numbers: "Dealer inventory, financing, and delivery open in the purchase form" (`shop-dialog.tsx:121-124`) shows no price, delivery day or slot delta.
  - Delivery is not a first-class state in the card. `availableDay` and `leadTimeDays` exist on `MachineView` (`protocol.ts:1037-1039`) but no pending chip or delivery-day line is rendered.
  - There is no capacity table in Manual either; `get_action_capacity` is reachable only through the generic tool browser, and its dense result is formatted by the generic schema-form result renderer.
  - No idle warning, no throughput compare and no dispatch ticker exist, so the player cannot see that a purchase paid off.
  - Overhead reserve, milking reserve and duty reserve are subtracted in the engine (`capacity.ts:746-765`, `scheduler.ts:247-280`) but never explained to the player, so a "4 slots" number can look wrong against a 3-machine fleet.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
