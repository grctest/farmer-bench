# Row hoe - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-26-row-hoe.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The rows are up, the weeds are small, and the canopy is still open. You guide a sharp hoe between the rows, close to the crop but not into it. It is a skill job: cheap, precise, and unforgiving if you are careless.

## Goals

- Make inter-row work feel precision-oriented: row spacing, crop stage, canopy, and operator skill all matter.
- Teach the crop-injury trade-off: a pass too close or too late hurts the crop.
- Make the row hoe the cheap, skilled alternative to the wide mechanical weeder.
- Refuse the wrong conditions clearly: closed canopy, solid-seeded crop, misaligned rows.
- Keep the hoe's wear, service, breakdown, repair and lay-up in the same asset page.
- Every pass traceable to weed reduction and any crop injury.

## Where it appears

- **Guided Farm:** an "Inter-row window" card with row spacing and canopy status; a **Row Hoe Planner**; a crop-injury warning; a canopy-closed refusal card.
- **Manual:** the hoe in the machinery roster; a `weed` work-order form with field, depth, tractor and operator; repair and lay-up forms; the field row panel.
- **AI cockpit:** a row-hoeing job view showing the model's field choice, row spacing, skill match, acres, weeds removed, injury booked and fuel.

## Core loop

1. **Notice** - the field card shows "Rows aligned - canopy open - 4 days before closure".
2. **Choose** - open the planner and confirm row spacing and crop stage.
3. **Adjust** - set depth and check the assigned operator's skill.
4. **Confirm** - the preview shows weeds removed, injury risk, fuel, hours and cost.
5. **See** - weeds fall, any injury is recorded, and the ledger posts.
6. **Continue** - schedule one more pass before closure, or stop.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease hoe | Shop > Machinery | New, used or lease | Cash or lease posts; 0-day lead |
| Attach | Hoe card > Attach | 75 hp+ tractor | Attachment bound; 0.5 h charged |
| Hoe | Field card, plan queue | Field, depth, operator | Work order runs; weeds removed or injury booked; diesel and hours charged |
| Service / repair | Hoe card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Hoe card > Winter | Confirm | Fee posts; unavailable until reactivated |
| Sell / auction | Holdings > Hoe | Private or auction | Proceeds or receivable |

- The operator picker shows skill beside each name; depth is a bounded stepper (in/cm) with a default; the canopy status is read-only with days to closure, and row spacing is shown in inches beside the field.

## Screens and panels

- **Row Hoe Planner:** field picker with row spacing, crop stage, canopy cover, weed stage and trafficability; depth control; operator picker with skill; preview of weeds removed, injury risk, fuel, hours and cost.
- **Canopy strip:** open / closing / closed with days to closure and a "hoe now" recommendation.
- **Crop-injury warning:** "Operator skill is low for this spacing - injury risk elevated" with a crew shortcut.
- **Row Hoe asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 75 hp, 6.1 m, and a note that it is cheaper than the mechanical weeder but row-specific.
- **Records:** hoeing log with stage, skill, weeds removed and injury.

## Feedback and consequences

- **Before commitment:** acres, hours, diesel, cost, weeds removed, injury risk, and a canopy warning.
- **After commitment:** weed pressure falls, injury (if any) shows on the crop card, and the log records both.
- **Closed canopy:** "The canopy is closed - the hoe cannot reach the row without damage." Refused with next step.
- **Misaligned rows or wrong crop:** refused or clearly consequential.
- **Low skill:** a warning before confirming; if forced, the injury is recorded and explained.
- **Wear:** a low-condition hoe covers fewer acres with a weaker weed result.
- **The deal before the trigger:** the preview shows acres, hours, litres, dollars, weeds removed and injury risk for the chosen operator and spacing in one block, with the canopy countdown beside it.
- **In-dialog receipt:** the result stage seals the pass and keeps the settled acres, fuel, hours, cost, weeds removed and any injury booked, with the reason, and "Done".

## Progression and unlocks

- Unlocks with the first row crop after planting; the first pass is guided with a skilled operator.
- Later unlocks: skill matching, canopy timing, depth, multiple units, service and repair.
- Knowledge cards: "Between the rows", "Canopy closes fast", "Skill is a safety margin".

## Failure and recovery

- **Underpowered tractor / missing operator:** specific card and picker/assignment.
- **Wet or frozen field:** refusal with next window.
- **Closed canopy / non-row crop:** refusal with an alternative.
- **Unqualified operator:** warning with a crew shortcut.
- **Grounded or broken hoe:** out-of-service card, ETA, repair.
- **Failed cold start / rejected repair / failed auction:** unchanged state and next step.
- **Retry:** no double-hoed acres, no double fuel, no duplicate injury.

## Workers and automation

- Row hoeing needs a skilled operator; the crew panel shows the skill match and hours.
- A weeding plan can be queued and delegated with a canopy guard; the log records skill and stage.
- The AI cockpit shows each pass and the injury/weed outcome, so a model's risk-taking is visible.

## Accessibility and comfort

- Keyboard: the planner is fully operable; the primary action follows the preview.
- Canopy status uses words plus a bar, not color alone.
- Injury warnings use icon + text.
- Reduced motion removes field animation.
- Units shown (ac, h, L, hp, m, in/cm); row spacing is explained.
- Tables have headers and readable rows.
- At 360 px the canopy strip, skill picker and preview stack with no horizontal overflow, targets are 44 px, and axe is clean with the planner open.
- Canopy status is announced with days to closure as text, and "Hoe" matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has planted a row crop and understands rows have spacing.
- **Likely misconception:** the hoe is safe as long as it is between rows. Operator skill, crop stage and canopy closure all change the injury risk, so the planner must show them together.
- **First success:** run the guided pass with a skilled operator and see weeds fall with no injury booked.
- **Teaching order:** row spacing and canopy, skill match, depth, the closed-canopy refusal, then service.
- **Safe practice:** a rejected pass does not double-hoe or double-charge, and a forced low-skill pass records and explains any injury.

## Usability risks

- **Hoeing after canopy closure** - prevention: "The canopy is closed - the hoe cannot reach the row without damage" with days-to-closure shown; recovery: the next step is offered in the refusal.
- **Assigning a low-skill operator** - prevention: "Operator skill is low for this spacing - injury risk elevated" with a crew shortcut; recovery: injury is recorded and explained if forced.
- **Misaligned rows or wrong crop** - prevention: refused or clearly consequential; recovery: the field picker filters to row crops.
- **Treating injury as invisible** - prevention: the injury risk is in the preview; recovery: the crop card and log show the booked injury.
- **A field or operator greyed out with no reason** - prevention: disabled rows say why ("canopy closed", "solid-seeded", "no skill for this spacing"); recovery: the row links to the crew shortcut or the alternative implement.
- **A missing canopy reading treated as open** - prevention: "canopy not measured" shows instead of an implied open strip; recovery: the field panel offers a scout action.
- **Reading the injury risk as a yes/no** - prevention: the risk is a labelled band ("low / elevated") tied to the operator and spacing, not a promise; recovery: the receipt books the actual outcome.

## Emotional experience and pacing

- **Before:** precision mindset - cheap and unforgiving.
- **During:** careful close work, watching the canopy clock.
- **After:** satisfaction if clean; a lesson if the crop is nicked.
- **Peak and ending:** the pass finishing before canopy closure is the peak; the injury/weed log is the ending. Remove the overconfidence of a careless pass.

## Juice and feedback moments

- **Hoe pass** (level 2): inter-row weeds clear while the crop row stays intact on the map; reduced motion: instant; sound: scrape, opt-in.
- **Canopy strip** (level 1): days-to-closure count down; reduced motion: same; sound: none.
- **Injury warning** (level 1): an amber icon beside the skill chip; reduced motion: same; sound: none.
- **Injury booked** (level 1): the crop card shows the damage with a reason; reduced motion: same; sound: none.

## Open questions

- Is operator skill a fair mechanic, or does it punish students for a crew they cannot see?
- How tight should the injury window be between "safe" and "damaging"?
- Does the row hoe need a comparison with the mechanical weeder in the shop, or is that noise?

## Acceptance criteria

- [ ] A student can hoe a row crop and see the weed and injury outcome without reading JSON or a tool name.
- [ ] Row spacing, crop stage and canopy status are visible before confirming.
- [ ] A closed canopy or non-row crop is refused with a reason and next step.
- [ ] Operator skill affects the injury warning before the pass.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] The hoeing log persists and records injury.
- [ ] Retrying a rejected pass does not double-charge or double-hoe.
- [ ] No raw tool name, JSON or id appears on the hoeing surface; the operator picker shows skills as words beside names.
- [ ] Operator skill and injury risk are visible in the preview before Hoe, and a closed canopy is refused with days-to-closure and a next step.
- [ ] A forced low-skill pass books the injury on the receipt and the crop card with its reason.
- [ ] The deal (acres, hours, litres, dollars, weeds removed, injury risk) is visible before Hoe, and the receipt keeps the settled outcome.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the injury booking.

## Core dependencies (out of scope)

- The exact weed removal, crop injury, yield and fuel math are engine-owned.
- Row-spacing and canopy refusals are engine gates; if a gate is not enforced, the UI should warn rather than claim a hard block it cannot guarantee.
- Whether herbicide-resistance state is persisted is engine-dependent; do not claim a resistance change the simulation does not record.
- Working width, tractor requirement and operations come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
