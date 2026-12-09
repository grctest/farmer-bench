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

## Acceptance criteria

- [ ] A student can hoe a row crop and see the weed and injury outcome without reading JSON or a tool name.
- [ ] Row spacing, crop stage and canopy status are visible before confirming.
- [ ] A closed canopy or non-row crop is refused with a reason and next step.
- [ ] Operator skill affects the injury warning before the pass.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] The hoeing log persists and records injury.
- [ ] Retrying a rejected pass does not double-charge or double-hoe.

## Core dependencies (out of scope)

- The exact weed removal, crop injury, yield and fuel math are engine-owned.
- Row-spacing and canopy refusals are engine gates; if a gate is not enforced, the UI should warn rather than claim a hard block it cannot guarantee.
- Whether herbicide-resistance state is persisted is engine-dependent; do not claim a resistance change the simulation does not record.
- Working width, tractor requirement and operations come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
