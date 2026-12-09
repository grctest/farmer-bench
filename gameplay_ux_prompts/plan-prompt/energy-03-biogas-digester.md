# Biogas digester - gameplay UX prompt

> Adapted from `prompts/plan-prompt/energy-03-biogas-digester.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You close the loop on your own farm: manure becomes power, and the leftover digestate goes back to the fields. The satisfaction is a herd you already have turning into two things you need - an annual income and a free-ish fertilizer - with a big, visible structure on the map.

## Goals

- Build a digester only when the herd is large enough, and feel the gate honestly.
- See the flat annual revenue settle once per year, with a receipt.
- Handle digestate as a real byproduct: a lot, a value, and a field application.
- Keep the digester on the books (NAV) without double-counting.
- Learn the difference between a capital asset and an annual cash flow.

## Where it appears

- **Guided Farm:** a Shop card under Energy ("Biogas digester") with a herd-size requirement chip, a Digester card in holdings, and a Digestate card in inventory.
- **Manual:** build action, settlement action, digestate application work order, NAV record.
- **AI cockpit:** the model's head-gate check, build, settlement and digestate application, with cash and NAV after each.

## Core loop

1. **Notice:** the herd panel shows head count; the digester card shows "100 head required" and your current count.
2. **Choose:** build now, wait until the herd grows, or compare with solar/wind.
3. **Confirm:** capital, expected annual revenue, digestate estimate, and the head-gate check.
4. **See:** the structure on the map, the annual settlement due date, and digestate accumulating.
5. **Next:** settle the year's revenue and apply digestate to a field before spring.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build digester | Shop or Energy card | Head-gate check, capital | Creates the structure and NAV entry |
| Settle revenue | Digester card "Settle" | - | Posts the flat annual payment, once |
| View digestate | Digestate card | - | kg available and value |
| Apply digestate | Digestate card "Apply" | Field, rate | Moves digestate into soil nutrients |
| Inspect NAV | Holdings | - | Digester value on the books |

## Screens and panels

- **Shop card:** 100-head minimum, $20,000 capital, $10,000/year expected revenue, digestate note, "requires a herd of 100+" chip.
- **Head-gate dialog:** your head count vs required, with "Grow your herd" as a button when short.
- **Digester card:** condition, settlement due date, last payment, digestate inventory, next enabling action.
- **Digestate card:** kg on hand, value, and an Apply button with field picker.
- **Application preview:** kg applied, N/P/K contribution, field, and cost of handling.
- **Settlement receipt:** annual payment, "already settled" if repeated, and the ledger line.

## Feedback and consequences

- **Before building:** the head gate is shown as pass or fail with the exact numbers; the capital and decommission posture are explicit.
- **After building:** cash and NAV change visibly; the structure appears on the map.
- **Settlement:** the receipt shows the flat payment; a second attempt explains it is already settled.
- **Digestate:** accumulation is visible over the season, and applying it changes the field's nutrient card.
- **Failure:** a blocked application explains why (no field, field not trafficable, rate too high).

## Progression and unlocks

- The digester card appears once the player has a herd, with the head requirement front and center.
- Digestate application unlocks after the first settlement.
- Comparing energy options unlocks after two different sites exist.

## Failure and recovery

- Insufficient herd: "You have 64 head; the digester needs 100." with a herd link.
- Insufficient cash: shortfall plus finance options.
- Duplicate build or settlement: a specific sentence, not a code.
- Blocked digestate application: reason plus the next valid field or rate.

## Workers and automation

- Construction may reserve a machine or contractor for a few days.
- Settlement can be queued; the advisor can remind and the copilot can propose it.
- Digestate spreading uses a tractor and spreader work order or a contractor fallback.

## Accessibility and comfort

- Head count, payment and digestate are announced with units.
- The head-gate state uses text + icon, not color alone.
- Keyboard path through build, settle and apply.
- Reduced motion keeps the map marker static.

## Acceptance criteria

- [ ] A student can see why a digester is locked or available from the herd count alone.
- [ ] Building shows capital and NAV change, with no double-count.
- [ ] Settlement posts once and a repeat is explained.
- [ ] Digestate is a visible inventory with a field application path.
- [ ] Every rejection is specific and offers a next action.
- [ ] The digester, its NAV and its cash survive save and year boundary.

## Core dependencies (out of scope)

- Herd head count, digestate inventory and soil application must be server-side state.
- Flat revenue cadence and the once-per-year guard are engine rules the UI displays.
- NAV inclusion of the digester and digestate handling costs are core bookkeeping.
