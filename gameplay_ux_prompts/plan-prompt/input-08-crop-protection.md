# Crop protection products - gameplay UX prompt

> Adapted from `prompts/plan-prompt/input-08-crop-protection.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Scouting turns up aphids on the second leaf, and you have a decision: spray now, wait for the beneficials, or pick a softer product. You read the label like a professional - rate, wind, buffer, harvest interval - and the crop comes out clean without poisoning the neighbour's bees.

## Goals

- Let the player scout a pest, pick a labelled product, and understand the label in plain language.
- Enforce the safe conditions visibly: rate, pre-harvest interval, re-entry interval, buffer, wind and resistance rotation.
- Make drift a real neighbour and pollinator risk, not an invisible number.
- Show residue and the plant-back consequence for the next crop.
- Make certification mode understandable: standard vs strict, and what changes.
- Record everything for an inspection.

## Where it appears

- **Guided Farm:** a pest alert on the crop card (`Aphids above threshold - Field 2`); a `Spray planner` in the field drawer; a `Wind window` chip; a buffer ring on the farm map; a residue badge on the harvest lot; a certification checklist.
- **Manual:** `More tools` -> `Crop protection` -> `Plan spray` / `Spray`; product shelf with label cards; schema-driven spray form; residue and history panel.
- **AI cockpit:** a spray trace with the product, rate, conditions, resistance group and the model's reason.

## Core loop

1. **Notice** - scouting reports `Aphids above threshold on Field 2` with a pressure level.
2. **Open the planner** - the product list is filtered to the target and the crop label.
3. **Choose** - pick a product; the label card shows the rate range, pre-harvest interval, re-entry interval and buffer.
4. **Check conditions** - the checklist shows `Wind 8 km/h: OK`, `Rain in 6h: caution`, `Buffer 30 m: OK`, `Group 4A used twice: rotate`.
5. **Confirm** - the review shows rate, total product, cost, harvest date after PHI, and any pollinator warning.
6. **Afterwards** - the spray work order runs, a residue badge appears on the lot, and the PHI countdown shows on the field card.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout | Crop card | Field | Reports pest, pressure and threshold status |
| Open product label | Product card | - | Rate range, PHI, REI, buffer, targets |
| Plan spray | Field -> Crop protection | Field, product, rate | Prefills the spray order |
| Adjust rate | Spray wizard | Rate within label | Recomputes product and cost, hard-caps at the label maximum |
| Check conditions | Spray wizard | Hour, wind, rain | Shows pass/fail per condition |
| Rotate product | Spray wizard | Mode of action group | Shows the resistance meter before and after |
| Confirm spray | Review step | - | Queues the work order and debits inventory |
| View residues | Harvest lot | - | Residue level and the resulting sale gate |

- Rate is a bounded stepper (label minimum-maximum, step, unit chip from the product, default at the label's mid or lowest effective rate) that hard-caps at the maximum; the product is a picker filtered to the target and crop label showing PHI, REI and buffer, and the hour is a picker bounded to the day showing wind and rain per hour.

## Screens and panels

- **Product shelf:** cards with product name, target chips, rate range, PHI, REI, buffer and `View label`.
- **Label card:** a plain-language summary - `Do not spray within 30 m of the creek`, `Wait 21 days before harvest`, `Do not re-enter for 12 hours` - followed by the exact numbers.
- **Conditions checklist:** one row per rule with pass / caution / fail, the current value, the limit and a fix suggestion (`Wait until wind drops below 15 km/h`).
- **Spray map:** the field with the buffer ring, neighbouring fields, pollinator habitat and the wind arrow.
- **Resistance meter:** groups used this season with counts and a `rotate` hint.
- **Carryover card:** `Next crop: soybeans - plant back after Day 280` with the reason.
- **Application log:** date, product, rate, wind, temperature, acres and operator; exportable for an inspection.

## Feedback and consequences

- **Before commitment:** total product and cost, wind at the planned hour, buffer check, PHI harvest date, pollinator warning and resistance status.
- **On spray:** inventory down, cash down once, a journal line with the conditions, and a work-order card.
- **After:** the pest pressure drops on the crop card, a residue badge appears, and the PHI countdown is visible until harvest.
- **At harvest:** the sale dialog shows residues and any certification consequence.
- **Warnings:** `Rate above the label maximum - blocked`, `Wind 18 km/h above the 15 km/h limit`, `Within the 24-hour re-entry interval`, `Third Group 11 spray - resistance risk`.
- **In-dialog receipt:** the spray ends on a receipt with the field, product, rate, acres, total product, cost, the conditions recorded (wind, temperature), the PHI harvest date and the resistance group used, with `Spray another field` beside `Done`.
- **The deal before the commitment:** the review shows rate and total product, cost, wind at the planned hour, buffer check, PHI harvest date, pollinator warning and resistance status in one block, with the residue preview labelled a projection until the lab settles it.

## Progression and unlocks

- Unlocks with the first pest threshold or the `Crop protection` objective.
- Tutorial 1: read a label. Tutorial 2: spray a clean job. Tutorial 3: handle a blocked condition and find the next window.
- Later layers: integrated pest management with beneficials, resistance planning, certification strict mode, and a `Clean record` badge.

## Failure and recovery

- `Rate above the label maximum.` Hard block with the maximum shown and an `Use maximum` button.
- `Wind too high for this product.` Shows the next hour in the window.
- `This field is within the re-entry interval.` Shows when it ends.
- `Buffer required around the creek - 30 m.` Highlights the distance on the map.
- `No stock of this product.` Offers the shop or another product.
- `Plant-back: soybeans cannot follow for 14 months.` Offers a different next crop.
- Every rejection leaves the plan, inventory and cash unchanged.

## Workers and automation

- Spraying runs as a work order with the sprayer and crew; the plan queue shows the machine, hours and fuel.
- The player can save a spray template per pest and product.
- Automation can alert `Pest threshold reached` and `Spray window opens at 06:00`, but the spray is confirmed by the player.
- In AI mode the cockpit shows the model's product, rate and timing with the conditions it checked.

## Accessibility and comfort

- The checklist uses text plus icon for pass, caution and fail, not colour alone.
- Units follow the setting; rates show the product unit, wind shows km/h or mph, distances metres or feet.
- The buffer map has a list equivalent (creek at 22 m, neighbour at 90 m, pollinator habitat at 40 m).
- The wizard is keyboard-complete; a blocked condition links directly to the failing field.
- Reduced motion removes the wind animation and keeps the arrow static.
- At 360 px the checklist, the map (as its list equivalent) and the review stack in one column with no horizontal overflow, and the rate stepper keeps 44 px targets.
- Axe is clean with the spray wizard open (no serious/critical); each checklist row's pass / caution / fail is text plus icon in its accessible name, and `Confirm spray` matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows a pest can damage a crop and that spraying has rules beyond "kill the bug".
- **Likely misconception:** a spray that kills the pest is a good spray. The conditions checklist must make wind, buffer, PHI and re-entry part of the decision, not fine print.
- **First success:** plan one spray where every condition passes, confirm it, and see pest pressure drop with the PHI countdown on the field.
- **Teaching order:** read a label, check conditions, plan a clean spray, handle a blocked condition, check residues at harvest.
- **Safe practice:** the label card and checklist update before anything is queued, so a blocked plan costs nothing.

## Usability risks

- **Spraying past the label rate** - prevention: the rate input hard-caps at the maximum with `Use maximum` offered; recovery: the block explains the cap and keeps the rest of the plan.
- **Ignoring the wind or buffer row** - prevention: each row is pass, caution or fail with a value and a limit; recovery: the blocked row links to the next valid hour on the field.
- **Forgetting residues at harvest** - prevention: a residue badge on the lot and a PHI countdown on the field; recovery: the sale dialog shows residues and any certification consequence before the sale.
- **A caution row read as a pass** - prevention: pass, caution and fail are distinct words with values and limits, and a caution blocks by default unless the product allows it; recovery: the row links to the next valid hour.
- **The residue projection read as a lab result** - prevention: the pre-harvest figure is labelled a projection from rate and PHI, and only the settled lab value clears or gates the lot; recovery: the sale dialog shows the settled residue and the gate.

## Emotional experience and pacing

- **Before:** urgency from a pest crossing threshold.
- **During:** professional focus - label, wind, buffer, resistance group.
- **After:** satisfaction at a clean crop, or a fair warning when the residue gate bites.
- **Peak and ending:** confirming a fully compliant spray is the peak; the harvest sale gate is the ending, where the record matters.

## Juice and feedback moments

- **Conditions checklist all pass** (level 1): rows turn to a pass state with values and limits; reduced motion: same; sound: none.
- **Spray confirmed** (level 2): the work-order card posts and the pest pressure chip drops; reduced motion: instant chip; sound: none.
- **Buffer violation** (level 1): the buffer ring on the map highlights with the distance list; reduced motion: the list only; sound: none.
- **Residue badge at harvest** (level 2): the badge appears on the lot with the PHI history; reduced motion: static badge; sound: none.

## Open questions

- Can a student learn a label from the plain-language card alone, or is the exact number needed beside every sentence?
- Should a caution condition block the spray or only price it?
- How visible should the resistance meter be before it changes a recommendation?

## Acceptance criteria

- [ ] A student can read a product label and explain rate, PHI, REI and buffer in their own words.
- [ ] A spray with any failed condition is blocked or clearly priced, with the next valid action shown.
- [ ] The rate can never exceed the label maximum through the UI.
- [ ] Wind, buffer and pollinator risks are visible before the spray is committed.
- [ ] Residues and the plant-back date are visible after spraying and at harvest.
- [ ] Inventory and cash move exactly once.
- [ ] Every spray is recorded with conditions and can be reviewed later.
- [ ] No raw tool name, JSON or product id appears on the spray surface; products are chosen by name and resistance groups read `Group 4A` with a plain-word gloss.
- [ ] Rate, wind, temperature, buffer and PHI are bounded, unit-labelled and defaulted, and the rate hard-caps at the label maximum.
- [ ] The review shows rate, total product, cost, wind, buffer, PHI date, pollinator warning and resistance status together, and the spray ends in a receipt.
- [ ] A residue figure is labelled a projection until the lab settles it; a test names that behaviour.
- [ ] At 360 px the wizard has no horizontal overflow, targets are 44 px, and axe is clean with it open.

## Core dependencies (out of scope)

- The label rules, PHI/REI/buffer enforcement, resistance factor, carryover dates and drift tolerance are engine-owned.
- Residue settlement and certification consequences are engine and scoring rules.
- Which products exist and their label data are catalog data.
- Standard vs strict mode behaviour is an engine rule; the UI must state which mode is active and what it changes.
