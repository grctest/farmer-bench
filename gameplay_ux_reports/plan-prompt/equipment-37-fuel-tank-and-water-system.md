# Fuel tank and water system - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-37-fuel-tank-and-water-system.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - yard-diesel ordering, the 5 L reserve, tier discounts, stock-water freeze status and winterisation all exist in the engine, and PowerPanel/WaterDesk show fragments, but there is no diesel card with a tier ladder, no live order quote, and no stock-water card that separates frozen from failed.

## What the prompt asks for

- Make both utilities legible: tank level, price tiers, delivery timing, reserve; water supply, freeze fraction, trough heat and animal refusal.
- Teach buying smart: bulk discounts versus delivery fees and the elevator premium.
- Make the 5 L reserve a hard, visible floor.
- Make winter water a real problem with real fixes (heated troughs, rotation).
- Make frozen line, flooded pump and empty tank consequential and recoverable.
- Support repair, protection and disposal at true condition.
- Guided Farm: "Diesel tank" and "Water system" cards, "Order diesel" chore, price/freeze alerts, journal, Holdings, and tier suggestions.
- Manual: fuel/water tools (order, refuel, heat trough, rotate, repair, protect, sell).
- AI cockpit: a trace of the purchase decision, delivery, burn, freeze handling and refusals.
- Before/during/after feedback, reserve, freeze, refusal, elevator-premium and flood messages.
- Accessibility: keyboard order slider and trough toggles, text values beside gauges, units L/$/L/%/°C/$, tiers as a labelled list, reduced motion, screen-reader gauges.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Diesel card: tank gauge 0-2,000 L, 5 L reserve band, price, tier ladder, delivery fee, next slot, elevator comparison | partial | partial | no | PowerPanel's asset table shows fuel litres and tank capacity (`power-panel.tsx:210-255`) and a fuel-reserve estimate gauge (`power-panel.tsx:183-189`); the 5 L reserve exists (`machinery.ts:1461`) but has no band; tiers (`fuel-pricing.ts:15-35`) are never shown |
| Order dialog: live quote `litres x base + delivery - discount`, "fill to 1,000 L" hint | partial | partial | no | `refuel` accepts litres and handles yard restock, the elevator pump and machine refuel (`machinery-logistics.ts:836-960`); it opens a generic number input (`action-dialog.tsx:501-535`) with no quote breakdown |
| Water card: supply OK/frozen/failed, freeze %, temperature, troughs heated, herds watered, refusal | partial | partial | no | WaterDesk has capacity, sources and a frost watch (`water-desk.tsx:892-920`); `waterReserveL` is projected per herd (`observe-views.ts:3497`); `waterSystemStatus` computes freeze fraction, failed pumps and usable supply (`water-operations.ts:272-319`) but is not projected as a card |
| Winter panel: forecast, freeze risk by night, heat/rotation cost | partial | partial | no | Frost watch and winterisation checklist (`water-desk.tsx:892-920`); `heat_paddock_water` exists (`housing.ts:1316`); no per-night list or heat cost preview |
| Utility detail: condition, storm damage, flood exposure, resale, repair history | partial | partial | no | Fields in generic records; `repair_infrastructure_asset` (`infrastructure.ts:274`) and `protect_flood_assets` (`infrastructure.ts:818`) are forms; no detail view |
| Journal: quote, delivery, burn by machine, water actions and costs | no | no | no | Generic journal; `language.ts:21-45` has no fuel or water codes |
| Next-morning delivery scheduled and not double-claimable | no | no | no | The record collector skips `scheduled` (`records.ts:46-56`), so a pending delivery is invisible in the desk |
| 5 L reserve enforced and explained | partial | partial | no | Reserve constant and burn gate (`machinery.ts:1461,1573`); the UI shows neither the band nor the stop message |
| Flooded pump, repair, protect and disposal reachable, settle once | partial | partial | no | Tools exist; generic forms with no freeze/failure state |
| AI cockpit winter replay showing refusals prevented | no | no | no | Decision trace groups tool calls by round only (`decision-trace.ts:166-243`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The diesel tank has no card. PowerPanel aggregates fuel across assets into one estimate (`power-panel.tsx:183-189,238-258`) and never shows the yard tank alone, its 2,000 L capacity, or the reserve band.
- The tier ladder is invisible. The engine prices 500 L at 2% and 1,000 L at 5% (`fuel-pricing.ts:15-35`, applied at `machinery-logistics.ts:1309-1311`), while the order form is a bare number input.
- The delivery fee and elevator premium are never compared: 15 cents/L delivery and the 20 cents/L pump premium (`fuel-pricing.ts:23`, `machinery.ts:1458`) exist only inside the settlement math.
- Next-morning timing is invisible: the delivery is scheduled for the next day (`machinery-logistics.ts:1232,1347-1352`) but `scheduled` records are skipped by the record collector (`records.ts:46-56`), so the pending state and double-claim refusal have no UI.
- Stock water is not a card. `waterSystemStatus` (`water-operations.ts:272-319`) knows supply litres, condition, freeze fraction, heater effectiveness, failed pumps and failure, but the frontend receives only scattered herd fields (`observe-views.ts:3497`).
- Freeze and failure are not separated in the UI, so a frozen point can be mistaken for a broken one.
- Trough heating is an action without a nearby display: `heat_paddock_water` (`housing.ts:1316`) is not attached to a freeze fraction or a refusal forecast.
- Refusals are not surfaced as such; the herd row may show a water reserve but not "cattle refused the frozen point".
- The water system's condition, flood exposure and resale live in generic records with no utility detail.

## Proposed UX

- **Diesel card** in the Equipment desk: a tank gauge (0-2,000 L) with a red 5 L reserve band, current $/L, the tier ladder as a labelled list (`500 L -> 2%`, `1,000 L -> 5%`), delivery fee, next delivery slot, and an elevator comparison ("pump +$0.20/L").
- **Order dialog**: a litre slider with a live quote broken into base, delivery and discount lines; a `Fill to 1,000 L for 5%` suggestion; the total and next-morning arrival at the bottom; nothing posts until confirm.
- **Delivery pending strip** on the card: "1,000 L arrives tomorrow morning", with the amount, cost and a disabled second order.
- **Water card** in the Water desk: supply status (`OK / Frozen / Failed`), freeze fraction with a bar, temperature, troughs heated or not, herds watered, and any refusal. Freeze and failure are separate rows with separate fixes (`Heat`, `Rotate`, `Repair`).
- **Winter panel**: a per-night freeze-risk list from the forecast, with heat and rotation options and their cost; the heat toggle sits beside the freeze fraction it changes.
- **Utility detail**: condition, storm damage, flood exposure, resale and repair history, with `Repair`, `Protect` and `Sell` verbs.
- **Primary flow:** notice a low tank or a cold night -> open the card -> order with a tier-aware quote -> see it arrive -> refuel -> heat or rotate water -> read the ledger -> plan the next buy.
- **Mode labels:** ordering and heating read `Guided Farm · Human`; a water-heating automation reads `Hybrid`; the cockpit winter replay reads `AI`.

## Data and server needs

- Project the yard diesel tank as its own row (litres, capacity, reserve, next delivery) instead of relying on the aggregated PowerPanel estimate (`power-plan.ts:238-258`).
- Include the tier ladder, delivery fee, elevator premium and current quote in the `refuel` preview details (`machinery-logistics.ts:836-960`) so the dialog never re-derives prices.
- Stop skipping `scheduled` for fuel deliveries, or add a dedicated `pendingFuelDelivery` projection (`records.ts:46-56` is the current blocker).
- Project `waterSystemStatus` (`water-operations.ts:272-319`) per herd: supply L, condition, freeze fraction, heater effective, failed, failed pump ids.
- Add refusal and production-drop fields to the herd view (`observe-views.ts:3497` neighbourhood) so the card can say "Cattle refused the frozen point".
- Add named preview details to `heat_paddock_water` (`housing.ts:1316`) and to the rotation action, with cost and expected freeze reduction.
- Keep prices and percentages server-authored; the client formats but does not compute discounts.
- No new route: the existing tools and session context carry the data.

## Accessibility

- Keyboard: the litre slider takes arrow keys with a text value, trough toggles are switches, and the repair dialog is focus-trapped with a return path.
- Tank and freeze gauges expose `role="meter"` with a text value; status is a word plus icon.
- Units are always explicit (L, $/L, %, °C, $) and tabular.
- The tier ladder is a labelled list, not a colour scale.
- Reduced motion: gauges jump to the new value.
- Screen readers hear "Diesel 340 litres of 2,000, reserve 5 litres" and "Stock water 60% frozen, heated trough off".

## Player mental model and learnability

- **Prerequisites:** the student knows machines burn diesel, animals need water, and both come from farm infrastructure.
- **Likely misconception:** a bigger order is always cheaper. Delivery fees can outweigh the tier discount below a threshold; the order dialog must show base, delivery and discount as separate lines.
- **First success:** order a 1,000 L delivery, watch it arrive next morning, refuel a machine and heat a trough on a cold night.
- **Teaching order:** tank level and reserve -> tier ladder and delivery fee -> next-morning timing -> freeze fraction and trough heat -> repair and protection.
- **Safe practice:** a starter tank and a small winter give a first freeze with enough fuel and cash to fix it.

## Usability risks

- **Ordering just under a tier** - prevention: the slider shows the ladder and a live `Fill to 1,000 L for 5%` hint; recovery: adjust litres before confirming, and nothing posts until confirm.
- **Assuming diesel arrives immediately** - prevention: the quote says "next morning" and the card shows the pending slot; recovery: the card holds the pending state and refuses a second delivery.
- **Letting the tank hit the 5 L reserve** - prevention: the red band and a warning as the level approaches it; recovery: "Only the 5 L reserve remains - field work will stop" with a one-click order.
- **Trust risk: reading a frozen water point as broken** - prevention: the water card separates freeze % from failed status; recovery: heat or rotate first, and repair only if the system actually failed.

## Emotional experience and pacing

- **Before:** quiet maintenance with a flicker of worry at a high price quote.
- **During:** a small, satisfying logistics loop - order, watch it arrive, refuel.
- **After:** security when tank and troughs are ready; tension when a cold night beats the plan.
- **Peak and ending:** the cold-night trough save is the peak; the morning ledger with the price actually paid is the ending. Remove the feeling of an unexplained empty tank.

## Juice and feedback moments

- **Delivery arrives** (level 2): the tank gauge rises on the next-morning tick and the ledger line appears; reduced motion: instant level; sound: tanker pump, opt-in.
- **Tier reached** (level 1, decision surface): the discount line turns from grey to active with the percentage; reduced motion: same; sound: none.
- **Trough heat** (level 2): the freeze fraction falls as heat runs; reduced motion: numeric step-down; sound: none.
- **Reserve warning** (level 1): the red band pulses once and the text stays; reduced motion: static band; sound: none.

## Open questions

- Does the 5 L reserve read as a safety floor or as an annoying wall?
- Is the next-morning delay long enough to teach planning, or just frustrating?
- Which is more motivating for winter prep: a refusal, a production drop, or the cost of emergency heating?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can order diesel, refuel and protect water without JSON.
- [ ] The quote breaks out base price, delivery and tier discount.
- [ ] The 2% / 5% tiers and the elevator premium are visible and applied.
- [ ] Next-morning delivery is scheduled and cannot be double-claimed.
- [ ] The 5 L reserve is enforced and explained.
- [ ] Freeze fraction and animal refusal are visible and fixable.
- [ ] Repair, protection and disposal are reachable and settle once.

## Core dependencies (out of scope)

- Fuel burn, freeze fraction and animal refusal math live in the engine.
- Water-system failure and storm/flood damage are engine-side.
- Whether trough heating consumes energy or labour is decided by the engine; the UI shows the cost it receives.
- Diesel price shocks and grade authority (winter versus summer) are engine facts; the UI never relabels a lot.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
- **Still open** (this report's own Gaps):
  - The diesel tank has no card. PowerPanel aggregates fuel across assets into one estimate (`power-panel.tsx:183-189,238-258`) and never shows the yard tank alone, its 2,000 L capacity, or the reserve band. - still open
  - The tier ladder is invisible. The engine prices 500 L at 2% and 1,000 L at 5% (`fuel-pricing.ts:15-35`, applied at `machinery-logistics.ts:1309-1311`), while the order form is a bare number input. - still open
  - The delivery fee and elevator premium are never compared: 15 cents/L delivery and the 20 cents/L pump premium (`fuel-pricing.ts:23`, `machinery.ts:1458`) exist only inside the settlement math. - _likely addressed - verify_ (wave: "dealer browser/compare")
  - Next-morning timing is invisible: the delivery is scheduled for the next day (`machinery-logistics.ts:1232,1347-1352`) but `scheduled` records are skipped by the record collector (`records.ts:46-56`), so the pending state and double-claim refusal have no UI. - still open
  - Stock water is not a card. `waterSystemStatus` (`water-operations.ts:272-319`) knows supply litres, condition, freeze fraction, heater effectiveness, failed pumps and failure, but the frontend receives only scattered herd fields (`observe-views.ts:3497`). - still open
  - Freeze and failure are not separated in the UI, so a frozen point can be mistaken for a broken one. - still open
  - Trough heating is an action without a nearby display: `heat_paddock_water` (`housing.ts:1316`) is not attached to a freeze fraction or a refusal forecast. - still open
  - Refusals are not surfaced as such; the herd row may show a water reserve but not "cattle refused the frozen point". - still open
  - The water system's condition, flood exposure and resale live in generic records with no utility detail. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
