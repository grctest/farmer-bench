# Fuel tank and water system - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-37-fuel-tank-and-water-system.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Equipment desk still has the strongest utility card in the dashboard: yard level and capacity, quoted $/L, the bulk tier ladder, the delivery fee and elevator premium, a delivery review with tank headroom and an estimated cost, plus per-machine reserve readings. The Water desk covers winterisation, frost risk and water service. But there is still no guided diesel order (the guided refuel form requires a machine), no pending-delivery state on the card, no order receipt, no yard reserve band, and no water-system surface that unites freeze fraction, pump failure and animal refusal. New this run: the yard tank's leak economics exist in the engine and are completely invisible, and `manage_water_ops` now declares its action enum but still has no trough, herd or water-point pickers.

## What the prompt asks for

- Make both utilities legible: tank level, price tiers, delivery timing, reserve; water supply, freeze fraction, trough heat, animal refusal.
- Teach buying smart: bulk discounts versus delivery fees and the elevator premium.
- Make the 5 L reserve a hard, visible floor.
- Make winter water a real problem with real fixes (heated troughs, rotation).
- Make failures (frozen line, flooded pump, empty tank) consequential and recoverable.
- Support repair, protection and disposal at true condition.
- Guided Farm: "Diesel tank" and "Water system" cards, an order chore, Inbox price/freeze alerts, Holdings and a tier-hit suggestion.
- Manual: fuel/water tools (order, refuel, heat, rotate, repair, protect, sell).
- AI cockpit: a trace of the purchase, delivery, burn, freeze handling and refusals.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Diesel tank gauge, level and capacity | yes | yes | no | Fuel card `equipment-desk.tsx:854-896`; `FuelDeskView` `protocol.ts:3392-3408`; projected `observe.ts:279-302` |
| Price per litre and tier ladder | yes | yes | no | `equipment-desk.tsx:867-874`, `:916-947`; tiers `fuel-pricing.ts:16-19` |
| Order diesel with a live quote | no | partial | no | `refuel` without a machine runs `orderYardFuel` (`machinery-logistics.ts:854-864`, `:1322-1398`), but the guided form requires `machineId` (`action-fields.ts:471`) |
| Next-morning delivery visible and pending | no | no | no | `FuelDeskView` has no delivery field (`protocol.ts:3392-3408`); a pending delivery blocks structure sale (`structures.ts:106-115`) |
| Elevator premium comparison | partial | partial | no | one sentence, not two totals (`equipment-desk.tsx:939-947`); constant `machinery.ts:1397` |
| 5 L machine reserve as an unreachable floor | yes | yes | no | `FuelMachineView.reserveL/usableFuelL` (`protocol.ts:3411-3418`); machine list `equipment-desk.tsx:984-1010`; footnote `:977-980` |
| Refuel one machine | yes | yes | no | guided `refuel` (`action-catalog.ts:1541-1547`); machine path `machinery-logistics.ts:865-914` |
| Water supply status by field | yes | yes | no | Water service card `water-desk.tsx:1551-1610` |
| Freeze fraction and trough heat | partial | partial | no | herd observation `frozenFraction`/`heaterEffective` (`observe-views.ts:4178-4197`); `heat_paddock_water` (`animals-desk.tsx:2292`, `:2487`; `housing.ts:1308`) |
| Animal refusal explained | partial | partial | no | engine water-unavailable line (`livestock-tick.ts:430`); no refusal line on the water desk |
| Winter forecast and winterisation | yes | yes | no | `water-desk.tsx:418-426`, `:1160-1225`; `InfrastructureDeskView.winterisation` `protocol.ts:2332-2341` |
| Pump failure / flooded system | partial | partial | no | `waterSystemStatus` computes `failed` and `failedPumpAssetIds` (`water-operations.ts:269-311`) and is not projected |
| Utility condition, repair, protect, sell | partial | partial | no | structure detail card `storage-desk.tsx:374-517`; `repair_structure` `machinery-repair.ts:499-647` |
| Receipt after order or heat | partial | partial | no | generic receipt stage `action-dialog.tsx:115`, `:492-493` |
| AI replay of a winter with refusals prevented | no | no | partial | domain grouping only (`decision-trace.ts:54`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or engine text; no = absent.

## Gaps

- **Ordering diesel has no guided verb.** The yard path exists only when `machineId` is empty (`machinery-logistics.ts:854-864`), but the guided form requires a machine (`action-fields.ts:471`); a player must find the raw tool form to restock the tank.
- **The card cannot show a pending delivery.** `FuelDeskView` omits it (`protocol.ts:3392-3408`), so the second-order refusal and the "in transit" sale block (`structures.ts:106-115`) appear without context.
- **The yard order receipt would read zero litres.** `orderYardFuel` returns `litres: 0` in its data even though it schedules a delivery and returns the delivery object (`machinery-logistics.ts:1382-1397`).
- **No quote dialog.** (Partly fixed) The card now has a delivery review with max litres, tank after and an estimated cost (`equipment-desk.tsx:949-976`), but there is still no slider with tier stops, no full `base + delivery - discount = total` breakdown and no cash-after line.
- **The elevator comparison is a sentence, not a comparison.** The premium is named but the two totals for the same fill are never shown side by side (`equipment-desk.tsx:939-947`).
- **The reserve is a machine concept on the card, not a yard one.** The yard gauge has no reserve band (`equipment-desk.tsx:881-895`); the 5 L floor appears only in the machine list and a footnote (`:977-1010`).
- **No diesel-tank utility detail beside the card.** The `fuel_tank` structure (2,000 L, condition 80, resale $3,000; `scenario.ts:139-145`) now appears in the generic storage detail with repair and protect actions (`storage-desk.tsx:374-517`), but nothing links it to the diesel card.
- **The water system is not one surface.** Freeze risk is on the Water desk (`water-desk.tsx:418-426`), trough heat is in the Animals desk (`animals-desk.tsx:2292`), and the pump/failure status (`water-operations.ts:269-311`) is projected nowhere.
- **`manage_water_ops` is still a wall of actions.** (Partly fixed) It now declares its nine-verb enum (`water-operations.ts:34-56`, `:89-95`) but the fields are generic schema extras with no pickers for trough, herd or water point.
- **No heater receipt.** `installTroughHeater` charges $35 (`TROUGH_HEATER_COST_CENTS`, `water-operations.ts:73`, `:544-574`) and the dialog shows only a generic result.
- **(new) The yard tank leak is invisible.** A `fuel_tank` below full condition weeps diesel every Night and posts priced containment and cleanup (`machinery-system.ts:2163-2199`; `fuel-pricing.ts:188-234`; `machinery.ts:2211-2269`), yet the diesel card shows no tank condition, leak rate or leak cost. A leaking tank slowly eats the reserve with no explanation on screen.
- **(new) The delivery estimate is a client-side re-derivation.** The card computes `(quote + fee) x (1 - tier)` itself (`equipment-desk.tsx:453-480`) and then says "the engine settles the delivered price" (`:966-972`). The caveat is honest, but the lens wants pricing to come from the engine, not a second formula in the client.

## Proposed UX

- **Utilities group** in Holdings with two cards, "Diesel tank" and "Water system", each with a status chip, its key gauge, a condition/resale line and one primary action.
- **Diesel card:** yard gauge 0-2,000 L with the machine reserve shown as a hatched floor and "reserve - work stops" text, current $/L, the tier ladder with the next tier highlighted, a pending-delivery chip with arrival day and litres, the elevator premium as a second price per litre, and the tank condition with a leak warning when it is below 100.
- **Order dialog:** a litres slider with stops at 500 L and 1,000 L, a live quote broken into base, delivery and discount, the effective $/L, cash after, the next-morning arrival slot, and a side-by-side "elevator pump: $X more for the same litres". Confirm is the only writer.
- **Order receipt:** litres, base + delivery - discount = paid, effective $/L, arrival slot, and "Order another".
- **Water card:** supply status (OK / frozen / failed), tonight's minimum, freeze fraction %, heated troughs, herds watered and any refusal sentence, plus a Winter panel with forecast, heat and rotation options and their cost.
- **Trough flow:** pick a herd, see its freeze state and heater state, Heat (with duration and cost) or Rotate; the receipt shows freeze before/after.
- **Utility detail:** condition, storm damage, flood exposure, resale, repair history, and Repair / Protect / Sell with their refusals.
- **Mode labels:** guided utility work `Guided Farm · Human`, a controller-run trough `Hybrid`, the replay `AI`.

## Data and server needs

- Add the pending diesel delivery (litres, paid, arrival day) to `FuelDeskView` (`protocol.ts:3392-3408`) from the scheduled delivery (`machinery-logistics.ts:1376-1381`).
- Add the `fuel_tank` and `water_system` condition, resale and leak settlement to the fuel and water views (`scenario.ts:139-153`; `fuel-pricing.ts:221-234`).
- Project `waterSystemStatus` (`water-operations.ts:269-311`) into the Water desk: failed, pump service factor, failed pump ids, heated troughs, freeze fraction.
- Fix `orderYardFuel` to return the scheduled litres and cost, not zero (`machinery-logistics.ts:1382-1397`).
- Add a guided "Order diesel" action over the yard path with no machine target (`machinery-logistics.ts:854-864`).
- Publish the order preview from `fuelDeliveryCostCents` (base, fee, discount, total, effective rate) before confirm (`fuel-pricing.ts:42-55`).
- Give `manage_water_ops` curated enums and entity pickers for trough, herd and water point (`water-operations.ts:34-56`, `:89-95`).
- Map `TROUGH_HEATER_COST_CENTS` and heater refusals to plain copy and a receipt (`water-operations.ts:544-574`).

## Accessibility

- Keyboard: the litres slider takes arrow keys with stops announced; trough toggles and repair options are native controls.
- Tank level and freeze statuses have text values beside every gauge.
- Units: L, $/L, %, °C, $, always visible.
- Price tiers are a labelled list, not colour only (`equipment-desk.tsx:923-937`).
- Reduced motion: the tank gauge jumps to its new level.
- Screen readers hear "Yard tank 1,240 of 2,000 litres, 62%" and "Water 60% frozen".
- At 360 px the diesel card, order dialog and winter panel stack with no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student knows machines burn diesel and animals need water, and that both come from farm infrastructure.
- **Likely misconception:** a bigger order is always cheaper. The delivery fee can outweigh the tier discount below a threshold; the quote must show base, delivery and discount as separate lines.
- **First success:** order 1,000 L, watch it arrive next morning, refuel a machine and heat a trough on a cold night.
- **Teaching order:** tank level and reserve -> tier ladder and delivery fee -> next-morning timing -> freeze fraction and trough heat -> repair and protection.
- **Safe practice:** a starter tank and a small winter give a first freeze with enough fuel and cash to fix it.

## Usability risks

- **Ordering just under a tier** - prevention: the slider shows the tier edges and a "fill to 1,000 L for 5%" hint with the live quote; recovery: adjust before confirming, nothing posts early.
- **Assuming diesel arrives immediately** - prevention: the quote says "next morning" and the card shows the pending slot; recovery: the pending chip explains the second-order refusal.
- **Letting a machine hit the 5 L reserve** - prevention: the reserve band is labelled and a warning appears as the level approaches it; recovery: a one-click refuel or yard order.
- **Reading a frozen water point as broken** - prevention: the water card separates freeze % from failed status; recovery: heat or rotate first, repair only if the system failed.
- **Trust risk: the tier discount read as applying to the whole order** - prevention: the discount is a dollar line beside the bracket that earned it; recovery: the receipt repeats the effective $/L paid.
- **(new) A leaking tank read as ordinary consumption** - prevention: the diesel card shows tank condition and "leak: N L/night, $X containment + $Y cleanup" when condition < 100; recovery: Repair is one click from the warning.

## Emotional experience and pacing

- **Before:** quiet maintenance with a flicker of worry at a high price quote.
- **During:** a small, satisfying logistics loop - order, watch it arrive, refuel.
- **After:** security when the tank and troughs are ready; tension when a cold night beats the plan.
- **Peak and ending:** the cold-night trough save is the peak; the morning ledger with the price actually paid is the ending. Remove the feeling of discovering an empty tank mid-field.

## Juice and feedback moments

- **Delivery arrives** (level 2): the gauge rises on the next morning tick and the ledger line appears; reduced motion: instant level; sound: tanker pump, opt-in.
- **Tier reached** (level 1): the discount line turns from grey to active with the percentage; reduced motion: same; sound: none.
- **Trough heat** (level 2): the freeze fraction falls as the heat runs; reduced motion: numeric step-down; sound: none.
- **Reserve warning** (level 1): the band pulses once and the text stays; reduced motion: static band; sound: none.

## Open questions

- Does the 5 L reserve read as a safety floor or as an annoying wall?
- Is the next-morning delay long enough to teach planning, or just frustrating?
- Which motivates winter prep more: a refusal, a production drop, or the cost of emergency heating?

## Acceptance criteria

- [ ] A student can order diesel, refuel and protect water without JSON.
- [ ] The quote breaks out base price, delivery and tier discount, and the receipt repeats the effective $/L.
- [ ] The 2% / 5% tiers and the elevator premium are visible and applied.
- [ ] Next-morning delivery is scheduled, shown on the card, and cannot be double-claimed.
- [ ] The 5 L reserve is enforced and explained as unreachable.
- [ ] Freeze fraction and animal refusal are visible and fixable from one water surface.
- [ ] Repair, protection and disposal are reachable and settle once.
- [ ] No raw tank, trough or herd id appears; troughs and water points are picked by name with their freeze state.
- [ ] Litres are bounded to remaining tank capacity and default toward the next tier.
- [ ] A pending delivery blocks a second order with a plain message.
- [ ] A low-condition yard tank shows its leak rate and containment/cleanup cost before the Night posts them.
- [ ] A test asserts a trough heat lowers the freeze fraction while a failed system stays failed until repaired.

## Core dependencies (out of scope)

- Fuel burn, freeze fraction and animal refusal math live in the engine.
- Water-system failure and storm/flood damage are engine-side.
- Whether trough heating consumes energy or labour is decided by the engine; the UI shows the cost it receives.
- The elevator pump premium and bulk ladder are engine pricing constants; the UI must not compute its own.
