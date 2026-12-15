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

- **Build gate:** the head-gate dialog states your count against the requirement as one line ("64 of 100 head, 36 short"), keeps Build disabled until it passes, and puts "Grow your herd" beside it; capital is shown with the NAV line it will create.
- **Digestate application:** the field is a picker of eligible fields, the rate is a bounded number (kg/ac, defaulting to the agronomic rate) with N/P/K updating live, and the handling cost is shown before Apply.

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
- **Deal before commitment:** the application preview lists kg applied, N/P/K contribution, field and handling cost on one card, and the build preview lists capital, expected annual revenue and digestate estimate before the first dollar posts.
- **Receipt stage:** settlement and application each end on a receipt inside the dialog - payment or kg spread, the ledger line, and "Spread on another field" - with a repeat settlement explained in a sentence.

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
- The head-gate dialog and digestate card fit 360 px with no horizontal overflow; Apply and Settle are at least 44 px targets.
- Axe reports no serious or critical violations in the head-gate dialog; the gate line's accessible name reads "64 of 100 head, 36 short", matching the visible counts.

## Player mental model and learnability

- **Prerequisites:** the student has a herd and has seen an Energy shop card and a NAV line in Holdings.
- **Likely misconception:** the digester is a cash machine. The head-gate dialog and settlement receipt must show it as a capital asset with one flat annual payment.
- **First success:** pass the 100-head gate, build, settle one year, and spread digestate on a field before spring.
- **Teaching order:** the herd gate, capital and NAV, the flat annual settlement, digestate inventory and application, comparing with solar and wind.
- **Safe practice:** the head-gate dialog shows the exact count versus the requirement, and the digestate application previews N/P/K before it is spread.

## Usability risks

- **Building short of 100 head** - prevention: the gate dialog shows your count against the requirement and "Grow your herd"; recovery: the herd link opens the right panel.
- **Counting the digester twice on the books** - prevention: the NAV record lists the digester once with its value; recovery: Holdings reconciles cash and NAV after the build.
- **Applying digestate at too high a rate** - prevention: the preview shows kg, N/P/K and handling cost against the field; recovery: a blocked application names the reason and the next valid field or rate.
- **Settling twice** - prevention: the due date and settled state; recovery: the receipt explains the repeat in a sentence.
- **The flat payment read as monthly** - prevention: the shop and card say "flat $10,000 per year" and the receipt repeats the period; recovery: the card shows the due date and last payment.
- **An Apply button disabled by an invisible field reason** - prevention: the field picker lists fields with "not trafficable" or "rate too high" beside them; recovery: the preview names the next valid field or rate.

## Emotional experience and pacing

- **Before:** the appeal of closing a loop - manure to power to fertilizer.
- **During:** steady stewardship; the structure and the digestate pile grow all season.
- **After:** satisfaction at a settlement plus a field that got fed.
- **Peak and ending:** the first settlement is the peak; spreading digestate before spring is the ending. Remove the feeling that the digester is a set-and-forget building.

## Juice and feedback moments

- **Digester built** (level 3): the structure rises on the map and cash and NAV update together; reduced motion: map marker and numbers; sound: opt-in construction clunk.
- **Digestate accumulates** (level 1): the inventory kg ticks up through the season; reduced motion: the same numbers; sound: none.
- **Settlement posts** (level 2): the flat payment lands on the ledger line; reduced motion: final number; sound: opt-in register chime.

## Open questions

- Is 100 head the right gate to make the digester feel earned rather than locked?
- Does a flat $10,000/year stay interesting without any variation?
- Should digestate value be shown in dollars, in N/P/K, or both?

## Acceptance criteria

- [ ] A student can see why a digester is locked or available from the herd count alone.
- [ ] Building shows capital and NAV change, with no double-count.
- [ ] Settlement posts once and a repeat is explained.
- [ ] Digestate is a visible inventory with a field application path.
- [ ] Every rejection is specific and offers a next action.
- [ ] The digester, its NAV and its cash survive save and year boundary.
- [ ] The head gate shows current and required head counts with a herd link, and Build stays disabled until it passes.
- [ ] Capital, NAV and the flat annual payment are labelled and reconciled in a receipt.
- [ ] Digestate kg, N/P/K and handling cost are bounded, unit-labelled and previewed before Apply.
- [ ] The head-gate and digestate dialogs at 360 px have no horizontal overflow and no serious or critical axe violations.
- [ ] The field picker marks ineligible fields with reasons; no player surface accepts a typed field id.

## Core dependencies (out of scope)

- Herd head count, digestate inventory and soil application must be server-side state.
- Flat revenue cadence and the once-per-year guard are engine rules the UI displays.
- NAV inclusion of the digester and digestate handling costs are core bookkeeping.
