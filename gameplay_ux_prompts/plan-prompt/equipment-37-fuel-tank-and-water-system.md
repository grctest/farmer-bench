# Fuel tank and water system - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-37-fuel-tank-and-water-system.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the one who keeps the farm running: diesel in the yard tank so the machines never stop, and water flowing to the animals even on the coldest night. It is unglamorous infrastructure, and that is the point - when it works nobody notices, and when it fails everything stops.

## Goals

- Make both utilities legible: tank level, price tiers, delivery timing, reserve; water supply, freeze fraction, trough heat, animal refusal.
- Teach buying smart: bulk discounts versus delivery fees and the elevator premium.
- Make the 5 L reserve a hard, visible floor.
- Make winter water a real problem with real fixes (heated troughs, rotation).
- Make failures (frozen line, flooded pump, empty tank) consequential and recoverable.
- Support repair, protection and disposal at true condition.

## Where it appears

- **Guided Farm:** Utilities cards "Diesel tank" and "Water system"; Plan-queue "Order diesel"; Inbox price and freeze alerts; journal; Holdings; suggestion "Buy 1,000 L to hit the 5% tier".
- **Manual:** Fuel/water tools (order delivery, refuel machine, heat trough, rotate water, repair, protect, sell).
- **AI cockpit:** Trace shows the purchase decision, delivery, burn, freeze handling and refusals.

## Core loop

1. **Notice** tank level, price quote, and the freeze forecast.
2. **Choose** delivery size, timing, and water protection.
3. **Confirm** the quote with tiers and fees broken out.
4. **See** the delivery arrive next morning and the tank level rise.
5. **Use** fuel for field work and water for stock.
6. **Handle** a freeze or failure with heat, rotation or repair.
7. **Review** the ledger lines and plan the next buy.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Order diesel | Fuel card → Order | Litres, delivery time | Quote with base, delivery, tier discount; next-morning delivery |
| Refuel machine | Machine detail → Refuel | Machine, litres | Tank debited; machine fuelled |
| Buy at elevator | Field/elevator prompt | Litres | Diesel at +$0.20/L premium |
| Heat trough | Water card → Heat | Trough, duration | Freeze fraction reduced; energy/labour cost |
| Rotate stock water | Water card → Rotate | Herd, water point | Avoids refusal if supply works |
| Repair utility | Utility card → Repair | Quote | Condition restored; damage cleared |
| Protect from flood | Utility card → Protect | Action | Flood exposure reduced |
| Sell utility | Utility card → Sell | Sale type | Proceeds after fees |

- **Control specificity:** the diesel order is a litres slider with stops at the tier edges (500 L, 1,000 L) and a live quote broken into base, delivery and discount; Heat trough pairs a trough picker with a duration bounded by the night; Rotate is a herd picker plus water-point picker showing each point's freeze state.
- **Bounds, units, defaults:** litres default to fill-to-1,000 L (the 5% tier) when the tank is below it and clamp to 2,000 L; price is $/L with the tier lines shown; freeze fraction and trough temperature are read-only with % and °C.
- **Picker over id:** trough, herd, water point and machine are chosen by name with their state; no utility, herd or water-point id is typed.

## Screens and panels

- **Diesel card:** a tank gauge (0-2,000 L) with a red 5 L reserve band, current price per litre, tier ladder (500 L → 2%, 1,000 L → 5%), delivery fee, next delivery slot, and a "price if you buy at the elevator" comparison.
- **Order dialog:** a slider with live quote: litres × base + delivery − discount = total. A "fill to 1,000 L for 5%" suggestion.
- **Water card:** supply status (OK / frozen / failed), freeze fraction %, temperature, troughs heated or not, herds watered and any refusal.
- **Winter panel:** forecast, freeze risk by night, heat/rotation options with cost.
- **Utility detail:** condition, storm damage, flood exposure, resale, repair history.
- **Journal:** quote, delivery, burn by machine, water actions and costs.

## Feedback and consequences

- **Before:** full quote breakdown and next-morning arrival time; freeze forecast and the effect of heating.
- **During:** "Delivery arrives tomorrow morning - 1,000 L".
- **After:** tank level, ledger line, and price per litre actually paid.
- **Reserve:** "Only the 5 L reserve remains - field work will stop."
- **Freeze:** "Water is 60% frozen - stock may refuse to drink." / "Heated trough active - freeze reduced."
- **Refusal:** "Cattle refused the frozen water point - production may drop."
- **Elevator premium:** "+$0.20/L emergency fill - you paid $X more than bulk."
- **Flood:** "Pump flooded - water system failed."
- **In-dialog receipt:** after an order or heat action the dialog keeps a receipt - litres with base + delivery − discount = paid, the arrival slot, or the trough, duration, freeze before/after and cost - with "Order another" or "Heat again".
- **The deal is visible before commitment:** the order quote shows the total, the effective $/L, the cash after and the next-morning arrival in one block above Confirm; the elevator premium is shown as a comparison when that fill is offered.

## Progression and unlocks

- Appears when the player buys a machine or animal.
- Tutorial chain: order diesel → refuel → heat a trough on a cold night → repair a fault.
- Later objectives: buy a full 1,000 L at the discount, get through winter without a refusal, avoid an elevator fill all year, and recover from a flood.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Below reserve | "Reserve reached - work stops." | Order diesel |
| Frozen water | "Stock water frozen." | Heat, rotate, repair |
| Flooded pump | "Water system failed." | Repair / protect |
| Double delivery | "Delivery already claimed." | Refresh |
| Double sale | "Already sold." | Refresh |
| Overpriced fill | "Elevator premium applied." | Plan bulk next time |

## Workers and automation

- Delivery and trough heating may consume labour; the crew panel shows it.
- Batch: order diesel, refuel two machines, heat trough.
- Automation of water heating is only what the engine supports; the UI shows the automation state if present.

## Accessibility and comfort

- Keyboard: order slider, trough toggles, repair dialog.
- Tank gauge and freeze status have text values.
- Units: L, $/L, %, °C, $.
- Price tiers are a labelled list, not only colour.
- Reduced motion on gauge animation.
- Screen-reader labels for tank and freeze gauges.
- At 360 px the diesel card, order dialog and winter panel stack with no horizontal overflow; the tank gauge keeps "1,240 of 2,000 L" as text.
- Accessible names match visible content ("Tank 62%, 1,240 L", "Water 60% frozen") and axe reports no serious or critical violations with the order dialog open; the slider and trough toggles are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows machines burn diesel and animals need water, and that both come from farm infrastructure.
- **Likely misconception:** a bigger order is always cheaper. Delivery fees can outweigh the tier discount below a threshold; the order dialog must show base, delivery and discount as separate lines.
- **First success:** order a 1,000 L delivery, watch it arrive next morning, refuel a machine and heat a trough on a cold night.
- **Teaching order:** tank level and reserve, the tier ladder and delivery fee, next-morning timing, freeze fraction and trough heat, repair and protection.
- **Safe practice:** a starter tank with a small winter gives a first freeze with enough fuel and cash to fix it.

## Usability risks

- **Ordering just under a tier** - prevention: the slider shows the tier ladder and a "fill to 1,000 L for 5%" hint with the live quote; recovery: adjust the litres before confirming; nothing posts until confirm.
- **Assuming diesel arrives immediately** - prevention: the quote states "next morning" and the card shows the pending delivery slot; recovery: the tank card holds the pending state and refuses a second delivery.
- **Letting the tank hit the 5 L reserve** - prevention: the reserve band is red and a warning appears as the level approaches it; recovery: "Only the 5 L reserve remains - field work will stop" and a one-click order.
- **Reading a frozen water point as broken** - prevention: the water card separates freeze % from failed status; recovery: heat or rotate first, repair only if the system actually failed.
- **The 5 L reserve read as usable fuel** - prevention: the red band is labelled "reserve - work stops" and is never drawn as normal level; recovery: a proximity warning with a one-click order.
- **The tier discount read as applying to the whole order** - prevention: the quote shows the discount as a dollar line beside the bracket that earned it; recovery: the receipt repeats the effective $/L paid.

## Emotional experience and pacing

- **Before:** quiet maintenance, with a flicker of worry when the price quote is high.
- **During:** a small, satisfying logistics loop - order, watch it arrive, refuel.
- **After:** security when tank and troughs are ready; tension when a cold night beats a plan.
- **Peak and ending:** the cold-night trough save is the peak; the morning ledger with the price actually paid is the ending.

## Juice and feedback moments

- **Delivery arrives** (level 2): the tank gauge rises on the next morning tick and the ledger line appears; reduced motion: instant level; sound: tanker pump, opt-in.
- **Tier reached** (level 1): the discount line in the quote turns from grey to active with the percentage; reduced motion: same; sound: none.
- **Trough heat** (level 2): the freeze fraction falls as the heat runs; reduced motion: numeric step-down; sound: none.
- **Reserve warning** (level 1): the red band pulses once and the text stays; reduced motion: static band; sound: none.

## Open questions

- Does the 5 L reserve read as a safety floor or as an annoying wall?
- Is the next-morning delay long enough to teach planning, or just frustrating?
- Which is more motivating for winter prep: a refusal, a production drop, or the cost of emergency heating?

## Acceptance criteria

- [ ] A student can order diesel, refuel and protect water without JSON.
- [ ] The quote breaks out base price, delivery and tier discount.
- [ ] The 2% / 5% tiers and the elevator premium are visible and applied.
- [ ] Next-morning delivery is scheduled and cannot be double-claimed.
- [ ] The 5 L reserve is enforced and explained.
- [ ] Freeze fraction and animal refusal are visible and fixable.
- [ ] Repair/protection/disposal are reachable and settle once.
- [ ] The AI cockpit can replay a winter and show the refusals prevented.
- [ ] No raw tank, trough or herd id appears; troughs and water points are picked by name with their freeze state.
- [ ] Litres are bounded to the tank's remaining capacity and default toward the next tier, with $/L shown while the slider moves.
- [ ] A pending delivery is visible on the tank card and blocks a second order.
- [ ] The order and heat dialogs end in a receipt with paid $/L, arrival slot or freeze before/after.
- [ ] A test asserts a trough heat lowers the freeze fraction while a failed system stays failed until repaired.

## Core dependencies (out of scope)

- Fuel burn, freeze fraction and animal refusal math live in the engine.
- Water-system failure and storm/flood damage are engine-side.
- Whether trough heating consumes energy or labour is decided by the engine; the UI shows the cost it receives.
