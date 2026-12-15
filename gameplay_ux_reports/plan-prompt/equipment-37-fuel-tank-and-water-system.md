# Fuel tank and water system - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-37-fuel-tank-and-water-system.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Equipment desk has a strong yard-diesel card (level, quote, tier ladder, delivery fee, elevator premium, machine reserves) and the Water desk covers rights, winterisation and service, but there is no guided diesel order with a live quote, no pending-delivery state on the card, no receipt, and the water system's freeze/failure status is split between the herd row, the animals desk and the water desk rather than shown as one utility.

## What the prompt asks for

- Make both utilities legible: tank level, price tiers, delivery timing, reserve; water supply, freeze fraction, trough heat, animal refusal.
- Teach buying smart: bulk discounts versus delivery fees and the elevator premium.
- Make the 5 L reserve a hard, visible floor.
- Make winter water a real problem with real fixes (heated troughs, rotation).
- Make failures (frozen line, flooded pump, empty tank) consequential and recoverable.
- Support repair, protection and disposal at true condition.
- Guided Farm: "Diesel tank" and "Water system" cards, an order chore, Inbox price/freeze alerts, Holdings and a tier-hit suggestion.
- Manual: fuel/water tools (order, refuel, heat, rotate, repair, protect, sell).
- AI cockpit: trace of the purchase, delivery, burn, freeze handling and refusals.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Diesel tank gauge, level and capacity | yes | yes | no | `equipment-desk.tsx:859-901`; `FuelDeskView` `protocol.ts:2916-2943` |
| Price per litre and tier ladder | yes | yes | no | `equipment-desk.tsx:872-879,921-943`; tiers `fuel-pricing.ts:15-23` |
| Order diesel with a live quote | no | partial | no | `refuel` with no machine id runs `orderYardFuel` (`machinery-logistics.ts:886-890,1370-1445`), but the guided refuel action requires `machineId` (`action-fields.ts:459`) |
| Next-morning delivery visible and pending | no | no | no | `FuelDeskView` has no delivery field (`protocol.ts:2916-2943`); a pending delivery blocks structure sale (`structures.ts:88-98`) |
| Elevator premium comparison | partial | partial | no | text line `equipment-desk.tsx:944-952`; engine `machinery-logistics.ts:953` |
| 5 L machine reserve as an unreachable floor | yes | yes | no | `FuelMachineView.reserveL/usableFuelL` (`protocol.ts:2936-2943`); copy `equipment-desk.tsx:982-985` |
| Refuel one machine | yes | yes | no | guided `refuel` (`action-catalog.ts:1537-1542`) |
| Water supply status by field | yes | yes | no | Water desk service table (`water-desk.tsx:1549-1600`) |
| Freeze fraction and trough heat | partial | partial | no | herd observation `frozenFraction`/`heaterEffective` (`observe-views.ts:4204-4223`); `heat_paddock_water` in the animals desk (`animals-desk.tsx:2361,2379`; `housing.ts:1311-1320`) |
| Animal refusal explained | partial | partial | no | `WATER_FROZEN` copy (`language.ts:210-211`); no refusal line on the water desk |
| Winter forecast and winterisation | yes | yes | no | `water-desk.tsx:1140-1180,423-440`; `protocol.ts:2196-2205` |
| Pump failure / flooded system | partial | partial | no | `waterSystemStatus` computes `failed`, `pumpServiceFactor`, `failedPumpAssetIds` (`water-operations.ts:276-360`) and is not projected |
| Utility condition, repair, protect, sell | partial | partial | no | generic structures in the storage list (`storage-desk.tsx:655-760`); `repair_structure` (`machinery-repair.ts:498-640`) |
| Receipt after order or heat | partial | partial | no | generic action receipt (`action-dialog.tsx:883-930`) |
| AI replay of a winter with refusals prevented | no | no | partial | domain trace only (`decision-trace.ts:20-101`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or engine text; no = absent.

## Gaps

- **Ordering diesel has no guided verb.** The yard path exists only when `machineId` is empty, but the guided form requires a machine (`action-fields.ts:459`); a player must find the raw tool form to restock the tank.
- **The card cannot show a pending delivery.** `FuelDeskView` omits it (`protocol.ts:2916-2943`), so the second-order refusal and the "in transit" sale block appear without context.
- **The yard order receipt would read zero litres.** `orderYardFuel` returns `litres: 0` in its data even though it schedules a delivery of the requested litres (`machinery-logistics.ts:1421-1432`).
- **No quote dialog.** There is no slider with tier stops, no `base + delivery - discount = total`, no effective $/L and no cash-after line; the form is a litres number with quick values (`action-fields.ts:1042-1051`).
- **The elevator comparison is a sentence, not a comparison.** The premium is named but the two totals for the same fill are never shown side by side (`equipment-desk.tsx:944-952`).
- **The reserve is a machine concept on the card, not a yard one.** The yard gauge has no reserve band; the 5 L floor appears only in the machine list and a footnote (`equipment-desk.tsx:982-1014`).
- **No diesel-tank utility detail.** The `fuel_tank` structure has condition and resale (`scenario.ts:148-155`) and is only visible as a generic storage row; there is no repair, protect or sell beside the fuel card.
- **The water system is not one surface.** Freeze risk is on the Water desk (`water-desk.tsx:423-440`), trough heat is in the Animals desk (`animals-desk.tsx:2379`), and the pump/failure status (`water-operations.ts:276-360`) is projected nowhere.
- **`manage_water_ops` is a wall of actions.** Nine verbs share one tool with generic fallback fields and no pickers for trough, herd or water point (`water-operations.ts:84-413`).
- **No heater receipt.** `installTroughHeater` charges `TROUGH_HEATER_COST_CENTS` (`water-operations.ts:515-548`) and the dialog shows only a generic result.

## Proposed UX

- **Utilities group** in Holdings with two cards, "Diesel tank" and "Water system", each with a status chip, its key gauge, a condition/resale line and one primary action.
- **Diesel card:** yard gauge 0-2,000 L with the machine reserve shown as a hatched floor and "reserve - work stops" text, current $/L, the tier ladder with the next tier highlighted, a pending-delivery chip with arrival day and litres, and the elevator premium as a second price per litre.
- **Order dialog:** a litres slider with stops at 500 L and 1,000 L, a live quote broken into base, delivery and discount, the effective $/L, cash after, the next-morning arrival slot, and a side-by-side "elevator pump: $X more for the same litres". Confirm is the only writer.
- **Order receipt:** litres, base + delivery - discount = paid, effective $/L, arrival slot, and "Order another".
- **Water card:** supply status (OK / frozen / failed), tonight's minimum, freeze fraction %, heated troughs, herds watered and any refusal sentence, plus a Winter panel with forecast, heat and rotation options and their cost.
- **Trough flow:** pick a herd, see its freeze state and heater state, Heat (with duration and cost) or Rotate; the receipt shows freeze before/after.
- **Utility detail:** condition, storm damage, flood exposure, resale, repair history, and Repair / Protect / Sell with their refusals.
- **Mode labels:** guided utility work `Guided Farm · Human`, a controller-run trough `Hybrid`, the replay `AI`.

## Data and server needs

- Add the pending diesel delivery (litres, paid, arrival day) to `FuelDeskView` (`protocol.ts:2916-2943`) from `state.scheduled` (`machinery-logistics.ts:1290-1360`).
- Add the `fuel_tank` and `water_system` structure condition and resale to the fuel and water views (`scenario.ts:148-162`).
- Project `waterSystemStatus` (`water-operations.ts:276-360`) into the Water desk: failed, pump service factor, failed pump ids, heated troughs, freeze fraction.
- Fix `orderYardFuel` to return the scheduled litres and cost, not zero (`machinery-logistics.ts:1421-1432`).
- Add a guided "Order diesel" action over the yard path with no machine target (`machinery-logistics.ts:886-890`).
- Publish the order preview from `fuelDeliveryCostCents` (base, fee, discount, total, effective rate) before confirm (`fuel-pricing.ts:44-55`).
- Give `manage_water_ops` curated enums and entity pickers for trough, herd and water point (`water-operations.ts:84-413`).
- Map `TROUGH_HEATER_COST_CENTS` and heater refusals to plain copy and a receipt.

## Accessibility

- Keyboard: the litres slider takes arrow keys with stops announced; trough toggles and repair options are native controls.
- Tank level and freeze statuses have text values beside every gauge.
- Units: L, $/L, %, °C, $, always visible.
- Price tiers are a labelled list, not colour only.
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
- [ ] A test asserts a trough heat lowers the freeze fraction while a failed system stays failed until repaired.

## Core dependencies (out of scope)

- Fuel burn, freeze fraction and animal refusal math live in the engine.
- Water-system failure and storm/flood damage are engine-side.
- Whether trough heating consumes energy or labour is decided by the engine; the UI shows the cost it receives.
- The elevator pump premium and bulk ladder are engine pricing constants; the UI must not compute its own.
