# Fuel reserve gating - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/12-fuel-reserve-gating-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The fuel slice is one of the richer projections in the dashboard: yard diesel, capacity, delivered quote, delivery surcharge, a bulk-discount ladder, a low-reserve count and per-machine fuel/reserve/usable litres with an alert code (`src/_elysia/app/src/protocol.ts:3391-3418`). The Equipment desk renders the yard tank, a "N at reserve" badge, machine reserve lines, Refuel actions with a visible disabled reason, and the plain sentence "Machines at the reserve pause their orders; refuel to resume." (`src/_astro/src/components/game/equipment-desk.tsx:862-895, 959-1066`), and the Power desk shows the generator reserve with a Refuel generator action (`src/_astro/src/components/game/power-panel.tsx:78-82, 262-270`). What is missing is the gate and the money: no work-order pause card names the dry tank and a refuel action, no refuel dialog review/receipt ties litres to price, tier, fee, total, day and tank, no reconciliation of posted cost to litres burned, and no statement of whether the reserve is enforced or merely recommended.

## What the prompt asks for

- **Burn is physical:** each operation draws litres from a real tank and the draw shows on the machine.
- **Reserve respected:** the reserve is a gate and refuelling floor, or the UI says it is not enforced.
- **Dry tanks gate work:** an order pauses with a refuel action instead of silently running.
- **Delivery priced:** a refuel order is quoted with delivery cost, posted to the ledger and landing on the right day and tank.
- **Costs reconcile:** posted fuel cost matches litres burned times delivered price.
- **Bulk economics learnable:** small vs bulk buy shows discount and cash effect.
- **Surfaces:** Fuel card, work-order pause card, refuel dialog, cost reconciliation strip, ledger strip, journal.
- **Feedback:** review shows litres, price, tier, saving, fee, total, cash after and delivery day; receipt appears in-dialog.
- **Accessibility:** gauges print litres, reserve is a labelled line, tier ladder is a radio group, 360 px stacked dialog, 44 px stepper/radios.
- **Progression:** one machine -> first dry-tank pause -> bulk tiers -> fleet burn -> recap.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" = what the agent can call or read through tools and `TurnContext`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Yard tank with capacity, litres and delivered price | yes | partial | partial | `FuelDeskView` fields (`src/_elysia/app/src/protocol.ts:3392-3407`); yard tank display (`src/_astro/src/components/game/equipment-desk.tsx:862-895`) |
| Machine tanks with reserve and usable litres | yes | no | partial | `FuelMachineView` (`src/_elysia/app/src/protocol.ts:3410-3418`); machine rows with "at N L reserve" (`src/_astro/src/components/game/equipment-desk.tsx:1001-1004`) |
| Bulk tier ladder published | yes | partial | partial | `bulkTiers` with min litres and discount rate (`src/_elysia/app/src/protocol.ts:3400-3404`); sorted in the desk (`src/_astro/src/components/game/equipment-desk.tsx:463-473`) |
| Refuel action with visible disabled reason | yes | partial | partial | Refuel button uses `disabled={!refuelAction.available}` and `title={reason}` (`src/_astro/src/components/game/equipment-desk.tsx:1041-1058, 1197-1214`) |
| Work-order pause card naming the dry tank | no | no | partial | Paused orders carry a generic `pausedReason` (`src/_elysia/app/src/protocol.ts:4310-4316`); no fuel-specific pause card exists |
| Dry order resumes after litres land | no | no | partial | The desk says machines at reserve pause orders and refuel resumes them (`src/_astro/src/components/game/equipment-desk.tsx:1066-1069`); no resume receipt or order link |
| Burn forecast for the day | no | no | no | No forecast field in `FuelDeskView` (`src/_elysia/app/src/protocol.ts:3392-3408`); the prompt's core "today's burn forecast 90 L" is absent |
| Cost reconciliation strip (burned x price vs posted) | no | no | no | No strip exists; ledger entries are not linked to litres |
| Refuel review with tier saving, fee, total, day | no | no | no | Generic Review stage (`src/_astro/src/components/game/action-dialog.tsx:474-506`); no fuel-specific block |
| In-dialog refuel receipt | no | no | no | Generic ToolReceipt (`src/_astro/src/components/game/action-dialog.tsx:1043-1090`) |
| Bounded litres input with free-capacity max and tier radios | partial | partial | no | `refuel.litres` has `min: 1`, `step: 1`, `unit: 'L'` and quick values 100/500/1000, but no max and no radio tier group (`src/_astro/src/game/action-fields.ts:1069-1080`) |
| Reserve labelled as enforced or recommended | no | no | no | The reserve is drawn as a number and a line (`src/_astro/src/components/game/equipment-desk.tsx:1001-1004`), with no enforcement word |
| Generator fuel reserve and refuel | yes | no | partial | Low-fuel copy and Refuel generator action (`src/_astro/src/components/game/power-panel.tsx:78-82, 262-270`) |
| Empty state | no | no | no | No "No fuel in stock" state exists in the desk |
| 360 px stacked dialog and 44 px controls | no | no | no | The desk uses wide rows and small buttons (`equipment-desk.tsx:1041-1058`) |

## Gaps

- **[Critical] The gate is described, not shown on the order.** The only fuel-gating copy is a sentence under the machine list (`equipment-desk.tsx:1066-1069`). A paused work order shows a generic reason (`protocol.ts:4310-4316`), so the player cannot see "Held: out of fuel. Refuel this machine or wait for a delivery on day 52." on the order itself.
- **[Critical] No refuel receipt.** The review and receipt stages are generic (`action-dialog.tsx:474-506, 1043-1090`), so litres, delivered price, tier, delivery fee, total, delivery day and tank never persist as a receipt.
- **[High] No burn forecast or reconciliation.** `FuelDeskView` has no forecast field (`protocol.ts:3392-3408`) and no strip joins litres burned, price used and posted cost. The prompt's learning loop - comparing a good buy with a bad one - has no surface.
- **[High] The litres input is under-bounded.** `refuel.litres` has `min: 1` and quick values but no maximum tied to yard free capacity and no tier radio group (`action-fields.ts:1069-1080`). A player can request more litres than the tank holds and discover only from a refusal.
- **[High] Reserve enforcement is ambiguous.** The view publishes `reserveL` and `usableFuelL` (`protocol.ts:3410-3418`), but nothing says whether the reserve is a hard gate or a recommended floor. The prompt requires an explicit label either way.
- **[Medium] Delivery day and tier saving are not previewed.** The view carries `bulkTiers` and `deliveryFeeCentsPerL` (`protocol.ts:3396-3404`), but no dialog shows saving, cash after or ETA before Confirm.
- **[Medium] Contamination and backorder states are absent.** No contaminated-lot stamp or backordered delivery is projected for fuel.
- **[Medium] No empty state or small-screen layout.** The machine/fuel rows are wide (`equipment-desk.tsx:959-1066`) and Refuel buttons are small (`:1041-1058`).

## Proposed UX

- **Fuel card with forecast and reserve label.** Keep the yard gauge and machine list (`equipment-desk.tsx:862-1066`) and add a "today's burn forecast" line from engine data, plus a sentence stating whether the reserve is a hard gate or a recommended floor. Every gauge prints litres and the reserve line is a labelled word, not just a shade.
- **Work-order pause card.** When an order is held for fuel, the pause card names the order, machine, "tank at reserve - 5 L", a Refuel action and the delivery ETA. Resume happens with a receipt line showing litres drawn and the tank after. Reuse the existing paused-order pattern in the work queue (`work-orders-desk.tsx:382-`) but give it fuel-specific copy.
- **Refuel dialog with review and receipt.** Reuse ActionDialog's Review and Receipt stages (`action-dialog.tsx:474-506, 1043-1090`): litres field first, tier ladder as arrow-navigable radios, read-only price per litre and delivery day, and a review showing litres, price, tier saving, delivery fee, total, cash after and day. The receipt repeats them with "Order more" / "Done".
- **Bounded input.** Set the litres maximum to the yard tank's free capacity (`equipment-desk.tsx:459-461` already computes headroom), default to filling the usual level, print "1000 L for 5%" under the field, and keep quick values as a convenience (`action-fields.ts:1077`).
- **Reconciliation strip.** Three columns - litres burned, price used, posted cost - with a "Match" / "Mismatch" text verdict; the quote at order time is cited on the receipt so a price change is visible (`protocol.ts:3395-3399`).
- **Contamination and backorder.** Show a lot stamp and a cleanout/replace action where the engine publishes one; show a backordered delivery with its ETA rather than a bare "on order".
- **Generator parity.** Keep the Power desk's reserve copy and Refuel generator action (`power-panel.tsx:78-82, 262-270`) and link it to the same receipt pattern.
- **Empty state and copy.** "No fuel in stock. Refuel to keep machines working." and explain the reserve as "the safety floor you shouldn't burn past" - or "a recommendation" when the engine does not enforce it.

## Data and server needs

- Keep `FuelDeskView` (`protocol.ts:3392-3408`) as the source; add `burnForecastL`, `reserveEnforced: boolean`, `deliveryDay`, `contaminatedLotIds` and `backordered` where applicable.
- The pause card needs `holdCode: 'fuel'`, `machineId`, `litresAtReserve`, `etaDay` and `resumeToolId` on the work order; today only a free-text `pausedReason` exists (`protocol.ts:4633-4634`).
- The receipt needs `litresOrdered`, `priceCentsPerL`, `tier`, `discountCents`, `deliveryFeeCents`, `totalCents`, `cashAfterCents`, `deliveryDay` and `tank` in settled details; `receiptLinesFromDetails` flattens primitives today (`action-dialog.tsx:984-1012`).
- Cost reconciliation needs posted cost per phase alongside litres burned; neither is projected in a linked form.
- Burn rates, tank capacities, reserve constant, delivery pricing and bulk tiers are engine-owned (`protocol.ts:3392-3418`); the UI must not compute a price or a burn.
- Redaction: machine and lot ids are internal; show the machine name, tank label and a short reference.

## Accessibility

- Gauges always print litres (`equipment-desk.tsx:862, 1001-1004`); keep this and add the reserve as a labelled line with a word (Full, Low, Reserve, Empty), never colour alone.
- Prices carry a currency and a per-litre unit (`$1.35/L`); tier savings show both percent and dollars. Today the desk prints a quote but no per-litre unit label in the gauge block (`equipment-desk.tsx:862-895`).
- Keyboard: the litres field is first focus, the tier ladder is arrow-navigable radios, the quote updates as typed, and Escape closes with focus returning to the refuel chip. No dialog exists today.
- Reduced motion: gauges snap with no sloshing animation; decisions stay at level 1 (`src/_astro/src/game/juice.ts:6-16`).
- Plain copy: "reserve" is explained in words; "contamination" and "backorder" are spelled, not codes.
- At 360 px the gauge list and tier ladder stack in one column without overflow; stepper buttons and tier radios are 44 px; axe cleanliness with the refuel dialog open is `unverified static` until run.
- Names match visible content: the gauge's accessible name includes the same litres and word a sighted player reads ("420 L, Low").

## Player mental model and learnability

- **Prerequisites:** the student knows machines need fuel and fuel costs money; the yard tank and price are visible (`equipment-desk.tsx:862-895`).
- **Likely misconception:** fuel is a display stat. The tank draining on the machine row and a pause card on the order are the correction; today only the machine row changes.
- **First success:** ordering fuel, watching it land, and a paused order resuming - none of which has a receipt today.
- **Teaching order:** tank -> burn -> reserve -> pause and refuel -> delivery price and bulk tier.
- **Safe practice:** the practice flag at session start (`src/_astro/src/islands/PlayScreen.tsx:501-507`) can host a dry tank that pauses a cheap order; no such scenario exists.

## Usability risks

- **A work order runs on an empty tank** - prevention: a published gate and pause card; recovery: refuel action with the order's position preserved. Today the gate is asserted in a sentence (`equipment-desk.tsx:1066-1069`), not shown on the order.
- **The reserve is a dead number** - prevention: label it enforced or recommended; recovery: an explanation in the Fuel card. Today neither is stated.
- **Cost does not match litres** - prevention: reconciliation strip with the price used; recovery: open the ledger line and delivery receipt.
- **Trust risk: the quote at order time differs from the charged amount** - prevention: receipt cites the same quote; recovery: a compare view of quote vs posting.
- **An empty tank reads as zero litres without a reason** - prevention: gauge says "Empty" and the pause card names the ETA; recovery: refuel action and scheduled delivery.
- **The reserve looks enforced when the engine only recommends it** - prevention: label by engine truth; recovery: an explanation with no gating claim the engine does not make.
- **Tier radios look chosen when the tier is advisory** - prevention: a "would save" word until the order settles; recovery: the receipt shows the applied tier.

## Emotional experience and pacing

- **Before:** a little worry about price and tank level; the forecast makes it a plan.
- **During:** the satisfying rhythm of buying well and keeping the crew moving; review stays at level 1 (`juice.ts:6-16`).
- **After:** control - the player knows what fuel cost and why.
- **Peak and ending:** the peak is a well-timed bulk delivery that keeps the harvest running; the ending is a season fuel recap with litres, price and spend. Remove the feeling of being nickelled by invisible costs.
- **Today:** the desk is honest about price and reserve but offers no causal payoff, so the dominant feeling is bookkeeping, not control.

## Juice and feedback moments

- **Refuel lands** (level 2): the yard tank fills to its new level with litres counted in words; reduced motion: instant fill; sound: liquid pour, opt-in.
- **Dry-tank pause** (level 1): the machine row shows a reserve marker and a refuel chip, and the order card reads "Held - out of fuel"; reduced motion: static; sound: none.
- **Bulk tier crossed** (level 2): the ladder highlights the new tier and the total updates with the saving; reduced motion: static highlight; sound: soft click, opt-in.

## Open questions

- Should the reserve be a hard gate or a soft warning the player can override? The view publishes `reserveL` but no enforcement flag (`protocol.ts:3414`).
- Is the tier ladder best as a slider or as three explicit buy options? The action field uses quick values, not radios (`action-fields.ts:1077`).
- How much price volatility should be shown ahead of delivery to make bulk buying a real decision? The quote is a single value (`protocol.ts:3395`).
- Does the Power desk's generator reserve need the same receipt treatment as field machines (`power-panel.tsx:262-270`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Partial** - tool names are humanised, but no fuel receipt or pause card exists.
- [ ] Every expensive or irreversible action has a preview and confirmation. **Unmet** - no refuel review block (`action-dialog.tsx:474-506` is generic).
- [ ] The result is visible in the journal/inbox and inspectable. **Unmet** - no refuel or resume receipt.
- [ ] A work order does not dispatch on an empty tank; it pauses with a refuel action and resumes after fuel. **Unmet on the surface** - only a descriptive sentence (`equipment-desk.tsx:1066-1069`).
- [ ] Each operation's tank draw matches litres reported and the machine row shows the tank after. **Unmet on the surface** - tank values exist (`protocol.ts:3410-3418`), no per-operation draw.
- [ ] A refuel order posts its quoted delivered cost and lands litres on the stated day and tank. **Unmet on the surface** - no delivery day field in the dialog.
- [ ] Posted fuel cost reconciles with litres burned and delivered price, or the mismatch is shown. **Unmet** - no strip.
- [ ] The reserve is enforced by gating or clearly labelled as a recommendation. **Unmet** - neither (`equipment-desk.tsx:1001-1004`).
- [ ] Litres input is bounded by tank free capacity, unit-labelled and defaulted; tier is a radio group and delivery day read-only. **Partial** - min/unit/quick values exist (`action-fields.ts:1069-1080`), no max or radios.
- [ ] Review shows litres, price, tier saving, fee, total, cash after and day; receipt appears in-dialog. **Unmet** - generic stages (`action-dialog.tsx:474-506, 1043-1090`).
- [ ] Gauges print litres and the reserve is a labelled line; no value is missing-as-zero. **Partial** - litres are printed (`equipment-desk.tsx:862, 1001-1004`), reserve word is not.
- [ ] At 360 px the dialog stacks without overflow and targets are 44 px. **Unmet** - wide rows and small buttons (`equipment-desk.tsx:1041-1058`).
- [ ] A test would fail if a dry tank dispatched an order. **Unmet on the client** - no joined view to assert against.

## Core dependencies (out of scope)

- Burn rates, tank capacities, the reserve constant, delivery pricing and bulk tiers are engine-owned; the UI displays them (`protocol.ts:3392-3418`).
- Fuel gating in dispatch and fuel-cost posting are engine behaviours; the UI mirrors the outcome.
- Ledger postings for fuel, leaks and cleanout are engine authority; receipts cite them.
- A burn forecast, reserve-enforcement flag, hold code with ETA and nested receipt lines must be published before the card and dialog can be honest (`protocol.ts:3392-3418, 4633-4634`; `action-dialog.tsx:984-1012`).
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
