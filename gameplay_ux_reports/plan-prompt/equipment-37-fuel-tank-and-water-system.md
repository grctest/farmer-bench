# Fuel tank and water system - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-37-fuel-tank-and-water-system.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - refuelling, water management and repair tools exist, but the diesel tank and water system have no cards, gauges, tier ladder or freeze status, so the utility fantasy is invisible.

## What the prompt asks for

- Both utilities legible: tank level, price tiers, delivery timing, reserve; water supply, freeze fraction, trough heat, animal refusal.
- Buying smart: bulk discounts versus delivery fees and the elevator premium.
- The 5 L reserve as a hard, visible floor.
- Winter water as a real problem with real fixes (heated troughs, rotation).
- Failures (frozen line, flooded pump, empty tank) consequential and recoverable.
- Repair, protection and disposal at true condition.
- Diesel card with tank gauge and reserve band, price per litre, tier ladder, delivery fee/slot, elevator comparison.
- Order dialog with a live quote and a "fill to 1,000 L for 5%" suggestion.
- Water card with supply status, freeze fraction, temperature, troughs heated, herds watered and refusals.
- A winter panel and utility detail.
- An AI-cockpit trace of the purchase decision, delivery, burn, freeze handling and refusals.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Diesel tank gauge and 5 L reserve | no | no | no | No tank card; `refuel` is a raw form and the yard tank level is not projected in `TurnContext` |
| Order diesel with tier ladder and delivery slot | partial | partial | no | `refuel` handles yard delivery and tiers server-side; no quote breakdown, slider or next-morning slot in the UI |
| Elevator premium comparison | no | partial | no | Premium is described in the `refuel` tool description; no comparison panel |
| Water card with freeze fraction and refusals | partial | partial | no | `manage_water`, `heat_paddock_water`, `get_water_status` tools; no card or gauge |
| Heat trough / rotate stock water | partial | partial | no | Raw forms; no winter forecast panel or cost preview |
| Repair / protect / sell utility | partial | partial | no | `repair_infrastructure_asset`, `protect_flood_assets`, sale tools as raw forms |
| Journal of quote, delivery, burn, water actions | no | partial | no | `journal-panel.tsx` shows code/message only |

## Gaps

- The tank is a shared farm resource with no UI; a student cannot see how close they are to the 5 L reserve.
- The tier ladder and elevator premium are economics the prompt wants taught, but they exist only in tool descriptions.
- Freeze fraction and animal refusal are invisible until production drops.
- Next-morning delivery cannot be tracked or double-claim-checked from the UI.
- Utility condition and flood exposure are not projected.

## Proposed UX

- **Utilities cards** in the Guided Farm right rail and Manual Holdings.
  - **Diesel card:** tank gauge 0-2,000 L with a red 5 L reserve band, current $/L, tier ladder (500 L → 2%, 1,000 L → 5%), delivery fee, next delivery slot, and a side-by-side "elevator price +$0.20/L".
  - **Water card:** supply status (OK / frozen / failed), freeze fraction %, temperature, troughs heated or not, herds watered and any refusal.
- **Order dialog.** A litres slider with a live quote: `litres × base + delivery − discount = total`, plus a "Fill to 1,000 L for 5%" suggestion and the next-morning arrival line.
- **Winter panel.** Freeze risk by night from `weather.days`, with Heat trough and Rotate actions showing cost and the refusal they prevent.
- **Utility detail drawer.** Condition, storm damage, flood exposure, resale and repair history.
- **Journal.** Quote, delivery, burn by machine, water actions and costs as numbers.

## Data and server needs

- Project the yard fuel tank (level, capacity, price per litre, tier thresholds, delivery fee, pending delivery), machine fuel levels and water system state (supply status, freeze fraction, temperature, heated troughs, herd refusals) into `TurnContext`.
- Add `fuel` and `water` views to `protocol.ts`.
- Surface the elevator diesel price and the commercial drying/elevator fees from the market projection.
- Add numeric `details` to `TurnResultView` for litres, price paid, discount and delivery.
- Project utility infrastructure condition and flood exposure.
- Keep the next-morning delivery idempotent on the server; the UI should show "delivery already claimed" honestly.

## Accessibility

- Keyboard: order slider, trough toggles, repair dialog.
- Tank gauge and freeze status have text values; units L, $/L, %, °C, $.
- Price tiers are a labelled list, not only colour; gauges have screen-reader labels.
- Reduced motion on gauge animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can order diesel, refuel and protect water without JSON.
- [ ] The quote breaks out base price, delivery and tier discount.
- [ ] The 2% / 5% tiers and the elevator premium are visible and applied.
- [ ] The 5 L reserve is enforced and explained.
- [ ] Freeze fraction and animal refusal are visible and fixable.

## Core dependencies (out of scope)

- Fuel burn, freeze fraction and animal refusal math live in the engine.
- Water-system failure and storm/flood damage are engine-side.
- Whether trough heating consumes energy or labour is decided by the engine; the UI shows the cost it receives.
