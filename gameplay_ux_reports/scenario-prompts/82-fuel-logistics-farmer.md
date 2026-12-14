# Fuel-logistics farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/82-fuel-logistics-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the machine dossier shows a fuel gauge and the Power panel aggregates fuel and tank capacity, but there is no yard tank gauge, tier price board, refuel dialog with a price basis, delivery queue, shock banner, burn ledger or season fuel report, and the engine's fuel readout is never projected to the client.

## What the prompt asks for

- A Fuel desk on the farmstead map: yard gauge, machine tank list, price board with the tier ladder, refuel dialog, delivery queue, shock banner, burn ledger, season fuel report, suggestion cards and journal lines.
- The whole fuel picture before a work window: machine tanks, usable fuel above reserve, yard diesel lots, pending deliveries, burn demand and shocks.
- Buying on the 500 L and 1,000 L tiers, with the delivery fee and one honest unit price.
- Respecting the 2,000 L yard capacity, machine tank capacity, the 5 L unreachable reserve and any yard reserve floor.
- Timing delivery for the next morning, and knowing when the pump premium beats waiting.
- Accounting for burn: weight uplift, terrain and calibration change consumption; a dry tank pauses work.
- Bridging a price spike or rationing with inventory without paying for fuel never received.
- Manual fuel and machinery-logistics tools with entity pickers; an AI fuel view of refuel calls, tank deltas and rejected order codes.
- Preview and confirmation naming litres, unit price with basis, tier discount, fee, total and tank after.
- Warnings for reserve, nearly dry machines, a work order that would run dry, rationing, shock, and a tank that cannot take the order.
- Never hiding the fee inside the price, a partial delivery, the unusable reserve, or paused work.
- Keyboard path, non-color reserve/shock states, units everywhere, a burn table with text summary, a gauge text equivalent, reduced motion, opt-in sound, and first-use explanations of tier, reserve and rationing.
- Practice mode, and journal rejections with a plain code and the next valid action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Always-visible fuel board (yard gauge, reserve, burn forecast, next delivery, shock badge) | no | no | no | No fuel board; fuel appears only inside the Equipment desk (`equipment-desk.tsx:64,775-788`) and Power panel (`power-panel.tsx:112-190`) |
| Yard tank gauge with litres, 2,000 L capacity, incoming fuel, safe maximum | no | no | no | The observation publishes `yardDieselL` and pending deliveries (`observe.ts:228-254,295-300`) but no component reads them |
| Machine tank list with litres, capacity, burn rate, hours to empty, "no fuel tank" label | partial | partial | no | `equipment-desk.tsx:775-788` shows a Fuel percentage gauge; `MachineView` carries `fuelTankL`, `fuelCapacityL`, `fuelPct`, `winterDiesel` (`protocol.ts:1043-1046`); no burn rate, hours-to-empty or no-tank label |
| Price board with tier ladder, unit price per break, delivery fee, pump price, basis | no | no | no | Engine tiers and fee exist (`fuel-pricing.ts:14-23`) but no UI shows them |
| Refuel dialog with litres, grade, tier, unit price, fee, total, tank after, cash after | partial | partial | no | Generic `ActionDialog` renders schema inputs and a preview (`action-dialog.tsx:44-70,21-22`); `refuel` describes yard/pump and tiers (`machinery-logistics.ts:831-840`) but the preview is not fuel-specific |
| Delivery queue with litres, ETA, prepaid amount, state; duplicate order merged | no | no | no | Pending `input_order`/`fuel_delivery` counted in logistics (`observe.ts:295-300`); not projected (`sessions/observation.ts:610-652`) |
| Shock banner with multiplier, rationing limit, window, inventory cover | no | no | no | Supply shocks feed the diesel quote (`observe.ts:247-253`) but there is no shock surface |
| Burn ledger reconciling work orders | no | no | no | Only an estimated "nights left" exists (`power-panel.tsx:145-155`; `power-plan.ts:234-240`) |
| Empty state "No fuel on hand..." | no | no | no | Generic "No power, fuel or burn figures reported." (`equipment-desk.tsx:1537-1541`) |
| Warnings: below reserve, nearly dry, work order dry, rationing, shock, tank full | partial | partial | no | Power panel warns under 25% (`power-panel.tsx:60-75`); no other warning exists |
| Journal rejection with plain code and next action | partial | partial | no | `language.ts:3-38` maps a fixed code set; no fuel codes such as `FUEL_CONTAMINATED` or `FUEL_GRADE_MISMATCH` |
| AI fuel view of refuel calls, tank deltas and rejected codes | no | no | partial | `AIScreen.tsx:74,806-820` shows a job log/timeline; no fuel grouping in `decision-trace.ts` |

## Gaps

- **The fuel observation is dead on the client.** `observe.ts:228-254` publishes yard diesel litres, per-machine fuel and usable reserve, low-reserve count, the diesel quote and `enablingTool: 'refuel'`; `DeskViews` has no fuel member (`protocol.ts:931-962`) and `buildDesks` forwards none of it (`sessions/observation.ts:610-652`).
- **No price basis anywhere.** The yard tiers (2% from 500 L, 5% from 1,000 L), the 15 c/L delivery fee and the pump premium (`fuel-pricing.ts:14-23`; `machinery-logistics.ts:831-840`) are engine-only, so pump and delivered prices cannot be compared.
- **The machine gauge is percentage-only.** It shows no litres, capacity or reserve (`equipment-desk.tsx:775-788`), and a machine without a tank simply has no gauge - a silent exemption rather than a label.
- **No delivery queue.** The prepaid, ETA and state of a fuel load (`observe.ts:295-300`) have no row, and a duplicate order cannot be linked.
- **No shock or rationing surface.** The player cannot see the multiplier, the window or the inventory that covers it.
- **No burn ledger.** Work-order hours, litres, uplift and cost cannot be reconciled against tank movement.
- **No season fuel report**, and no "stalled work" line in the recap (`season-recap.ts:295`).
- **No refuel hint.** `hints.ts:3-32` has no `refuel` entry and the fallback returns nothing.
- **Winter grade is a badge only** (`power-panel.tsx:101`); its cold-start meaning is not explained.
- **No glossary first use** for tier, reserve or rationing.

## Proposed UX

- **Fuel desk (Equipment tab, farmstead):** a header gauge - yard `1,240 / 2,000 L` plus `+800 L incoming`, with the 5 L unreachable reserve shaded and labelled - beside a machine reserve chip and a shock badge.
- **Price board:** the tier ladder as three rows - pump, 500 L, 1,000 L - each with unit price, the fee line, and a `basis` label ("delivered to yard" vs "pump at elevator"); the current quote row is highlighted.
- **Refuel dialog:** source `Yard | Pump`, a litres slider capped at the safe maximum with the reason ("yard space: 760 L"), grade `Summer | Winter`, then a preview block: litres, tier reached, unit price split into base + fee - discount, total, tank after and cash after.
- **Machine tank list:** one row per machine with litres/capacity, burn L/h, hours to empty, and a `No fuel tank` chip for machines without one; rows sort by hours to empty.
- **Delivery queue:** rows with litres, ETA day, prepaid amount and state (`scheduled`, `in transit`, `delivered`); ordering the same load again links to the existing row instead of doubling it.
- **Shock banner:** calm amber card with multiplier, rationing limit, remaining days and "inventory covers N days"; if the engine does not publish the end date, it says `end date not reported`.
- **Burn ledger:** a table of work order, hours, litres, uplift and cost, with a text summary of the season total.
- **Flow:** Equipment -> Fuel -> read the gauge and the ladder -> refuel a machine or order a yard load -> preview the priced litres -> confirm -> the queue row appears, the tank updates on arrival, and the burn ledger reconciles it.

## Data and server needs

- Add a typed `fuel` slice to `DeskViews` (`protocol.ts:931-962`) built in `buildDesks` (`sessions/observation.ts:610-652`) from the existing fuel observation (`observe.ts:228-254`): yard litres, machine fuel and usable reserve, low-reserve rows, quote.
- Expose the tier table and delivery fee - or a server-computed `quote(litres)` breakdown - so the dialog cannot drift from `fuel-pricing.ts:14-23`.
- Project pending fuel deliveries with ETA, prepaid cents and state from `state.scheduled` (`observe.ts:295-300`), and the shock multiplier/window when the engine publishes them.
- Extend `PreviewResult.details` for `refuel` with unit price components, tier, fee, total, tank after and cash after.
- Publish burn per work order (hours, litres, uplift) if available; otherwise the burn ledger must show an honest unavailable state.
- Add `refuel` and `refuel_generator` as catalog targets with machine pickers, and add fuel codes to `language.ts`.

## Accessibility

- Keyboard path: map -> Equipment desk -> Fuel -> yard or machine row -> refuel dialog -> confirm; the dialog already traps and restores focus (`action-dialog.tsx:21-22`).
- Reserve, shock and rationing carry an icon and a word, never colour alone.
- Units always: L, $/L, hours, %, with tabular figures for money and litres (`equipment-desk.tsx` tables already use `tabular-nums`).
- The burn ledger is a table with a text summary; the gauge has a numeric text equivalent.
- Reduced motion removes the gauge fill animation but keeps the settled litres (`global.css:216-220`; `juice.ts:14-21`); sound is opt-in.
- 8th-grade copy; tier, reserve and rationing explained on first use.

## Player mental model and learnability

- **Prerequisites:** engines burn fuel, tanks have a size, and prices differ by where you buy.
- **Likely misconception:** a litre is a litre - that pump, delivered and burned prices are the same. The price board must name each basis and the burn ledger must reconcile.
- **First success:** filling the yard tank across a tier break and starting a work window with fuel to spare.
- **Teaching order:** read the gauge -> fill a machine -> buy a yard load -> time a delivery -> watch burn -> survive a shock.
- **Safe practice:** practice mode with a small tank; every order is previewed; a dry tank pauses work rather than destroying it.

## Usability risks

- **The pump price is compared with a delivered price** - prevention: every price names its basis and the same basis reconciles across gauge, dialog and work-order cost; recovery: a basis toggle.
- **The reserve is assumed usable** - prevention: the gauge shades the reserve and the fill control stops at the usable line; recovery: the dry-order warning explains it.
- **A partial delivery is read as full** - prevention: the queue row says "60% delivered" and the cash line matches; recovery: reorder the remainder.
- **A shock price is assumed permanent** - prevention: the banner shows the window and the inventory cover; recovery: the trend view shows reversion.

## Emotional experience and pacing

- **Before:** stewardship with a touch of worry - the fleet depends on this.
- **During:** calm arithmetic - litres, tiers, windows.
- **After:** relief when the delivery lands and the window starts.
- **Peak and ending:** the peak is a dry-tank recovery that saves a work window; the ending is the season fuel report. Remove busywork: the gauge and the ladder should make each decision quick.

## Juice and feedback moments

- **Yard tank fills** (level 2): the gauge rises to the delivered litres and the tier label settles; reduced motion: final level; sound: a quiet pump stop, opt-in.
- **Delivery arrives** (level 2): the queue row flips to delivered and the prepaid line converts; reduced motion: static row; sound: a low truck-door thunk, opt-in.
- **Tier break reached** (level 1): the ladder row highlights with the new unit price; reduced motion: static highlight; sound: none.
- **Dry-tank recovery** (level 3): the paused work order resumes and the burn ledger continues from the same hours; reduced motion: final state; sound: a warm engine catch, opt-in.

## Open questions

- Should the yard reserve floor be a hard rule, a soft warning, or a player-set preference?
- Is a delivery fee best shown per load or folded into $/L?
- How much burn detail (uplift, terrain, calibration) is teachable before it is noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every fuel price names its basis and the same basis reconciles across purchase, tank and work-order cost.
- [ ] The yard gauge shows capacity and incoming litres, and the machine reserve is labelled; a yard floor appears only if enforced.
- [ ] The tier ladder shows the unit price at each break and the delivery fee.
- [ ] A machine with no fuel tank is labelled, not silently exempt.
- [ ] A delivery posts once and the tank matches the delivered litres, including a partial load.
- [ ] A dry tank pauses work and recovery resumes the same order.
- [ ] Any value the engine does not publish - a future price, a shock end date - shows an honest unavailable state.

## Core dependencies (out of scope)

- Fuel pricing, discount tiers, delivery cost, supply shocks and rationing are engine models (`fuel-pricing.ts`); the UI displays their outputs.
- Tank capacities, reserve, burn, uplift and dry-order pausing are engine rules.
- Prepaid expense, cash, inventory lots and NAV are engine authority.
- If the engine does not publish a future price or a shock duration, the UI shows an honest unavailable state rather than a UI forecast.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - **The fuel observation is dead on the client.** `observe.ts:228-254` publishes yard diesel litres, per-machine fuel and usable reserve, low-reserve count, the diesel quote and `enablingTool: 'refuel'`; `DeskViews` has no fuel member (`protocol.ts:931-962`) and `buildDesks` forwards none of it (`sessions/observation.ts:610-652`).
  - **No price basis anywhere.** The yard tiers (2% from 500 L, 5% from 1,000 L), the 15 c/L delivery fee and the pump premium (`fuel-pricing.ts:14-23`; `machinery-logistics.ts:831-840`) are engine-only, so pump and delivered prices cannot be compared.
  - **The machine gauge is percentage-only.** It shows no litres, capacity or reserve (`equipment-desk.tsx:775-788`), and a machine without a tank simply has no gauge - a silent exemption rather than a label.
  - **No delivery queue.** The prepaid, ETA and state of a fuel load (`observe.ts:295-300`) have no row, and a duplicate order cannot be linked.
  - **No shock or rationing surface.** The player cannot see the multiplier, the window or the inventory that covers it.
  - **No burn ledger.** Work-order hours, litres, uplift and cost cannot be reconciled against tank movement.
  - **No season fuel report**, and no "stalled work" line in the recap (`season-recap.ts:295`).
  - **No refuel hint.** `hints.ts:3-32` has no `refuel` entry and the fallback returns nothing.
  - **Winter grade is a badge only** (`power-panel.tsx:101`); its cold-start meaning is not explained.
  - **No glossary first use** for tier, reserve or rationing.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
