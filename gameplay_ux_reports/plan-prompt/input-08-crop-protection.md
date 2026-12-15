# Crop protection products - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-08-crop-protection.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine enforces labels as hard gates and the pest desk already publishes a real label table, a three-way protection comparison, a resistance review and a plant-back line, but the spray form itself shows no pass/caution/fail checklist, no buffer map, no pollinator or PHI countdown on the field, and no inspection log, so the professional decision is only visible after the fact.

## What the prompt asks for

- Let the player scout a pest, pick a labelled product, and understand the label in plain language.
- Enforce the safe conditions visibly: rate, pre-harvest interval, re-entry interval, buffer, wind and resistance rotation.
- Make drift a real neighbour and pollinator risk, not an invisible number.
- Show residue and the plant-back consequence for the next crop.
- Make certification mode understandable: standard versus strict, and what changes.
- Record everything for an inspection.
- Guided Farm: a pest alert on the crop card, a `Spray planner` in the field drawer, a `Wind window` chip, a buffer ring on the farm map, a residue badge on the harvest lot and a certification checklist.
- Manual: `More tools` -> `Crop protection` -> `Plan spray` / `Spray`, a product shelf with label cards, a schema-driven spray form, and a residue/history panel.
- AI cockpit: a spray trace with product, rate, conditions, resistance group and the model's reason.
- Feedback: pre-commit product, cost, wind at the planned hour, buffer check, PHI harvest date, pollinator warning and resistance status; inventory and cash once; pest pressure drop and PHI countdown after; sale-gate consequences at harvest.
- Failure states: rate above maximum, wind too high, inside REI, buffer required, no stock, plant-back - each with the next valid action and no state change.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Scout and pest threshold | yes | yes | no | Threshold meter from pressure/threshold (`pest-plan.ts:132-190`); scouting is the `scout` guided action (`action-catalog.ts:241-249`) |
| Product shelf with label cards | partial | partial | no | The pest desk has a label catalog panel with product buttons and a metric table (`pest-desk.tsx:1950-2067`) parsed by `protectionLabelCatalog` (`pest-plan.ts:479-590`); rows are products, not shelf cards with target chips |
| Plain-language label summary | no | no | no | Labels are numeric rows only - max rate, wind cap, PHI, REI, rainfast, buffer (`pest-desk.tsx:1966-2010`) |
| Conditions checklist before commit | no | no | no | The form offers product, rate, water volume, nozzle, machine and operator (`action-catalog.ts:231-239`, `action-fields.ts:553-565`); pass/caution/fail rows are not rendered |
| Rate hard cap | partial | partial | no | The form's rate has `min: 0` (`action-fields.ts:554`); the engine refuses above the label maximum (`field-work.ts:425-445`) and the schema does not cap at it |
| Wind, buffer, PHI, REI, plant-back enforcement | yes (server) | yes (server) | no | Hard gates in `spray_field` (`field-work.ts:362-460`), label policy standard/strict (`work-order-label-checks.ts:305-357`), per-zone blocks (`:363-514`), drift risk (`field-work.ts:399-430`) |
| Resistance meter before spraying | partial | partial | no | Persisted same-mode factor and last spray mode in the Review tab (`pest-desk.tsx:1595-1640`, `pest-plan.ts:416-477`); no pre-spray "after this pass" figure in the form |
| Buffer ring / spray map | no | no | no | Only the numeric buffer row (`pest-desk.tsx:1979`); no map or distance list |
| Pollinator warning | partial | no | no | Bloom spray hazard text in the compare tab (`pest-desk.tsx:1580-1586`); no hive or habitat location |
| PHI countdown on the field | no | no | no | No PHI field on the field card (`crop-plan.ts` field chips); PHI appears in the label panel and the sale gate |
| Residue badge and sale gate | partial | partial | no | Grain sale gate publishes a PHI block (`sale-estimate.ts:204-215`) and states the buyer residue test is not published (`:289-295`) |
| Plant-back consequence | yes | yes | no | Review tab plant-back sentence (`pest-desk.tsx:1630-1636`) from field windows (`pest-plan.ts:768-819`); carryover rows in the finance desk (`finance-desk.tsx:892-895`, `carryover-plan.ts:166-213`) |
| Certification mode explained | partial | partial | no | Strict label mode On/Off appears on the sprayer card (`sprayer-hygiene-card.tsx:216-217`); no explanation of what changes |
| Application log for inspection | partial | partial | no | Spray facts stay in records and the Journal (`records-dialog.tsx:7`); no exportable application log in the pest desk |
| Sprayer hygiene context | yes | yes | no | Machine cleanout, rinsate and label check rows (`sprayer-hygiene-card.tsx:24-190`) |
| AI spray trace with conditions | no | no | partial | Cockpit is a job runner (`AIScreen.tsx:895`); trace names tool calls and error codes only (`decision-trace-panel.tsx:40-160`) |

Legend: yes = the flow exists end to end in that mode; partial = some evidence or a generic form exists but the flow is incomplete; no = not present.

## Gaps

- No pre-spray checklist: the player cannot see wind, rainfast, buffer, PHI, REI or stage pass/caution/fail before committing; the engine evaluates them inside `spray_field` and returns codes afterwards (`field-work.ts:362-460`).
- The rate field is not bounded by the product's label maximum; the UI allows any non-negative number and the engine refuses later (`action-fields.ts:554`, `field-work.ts:425-445`).
- No buffer ring or distance list; the buffer is one row in a label table (`pest-desk.tsx:1979`), even though the engine computes distance to water and wind direction (`work-order-label-checks.ts:430-455`).
- No PHI countdown on the field or lot after spraying; the PHI surfaces only in the label panel and the sale gate (`sale-estimate.ts:204-215`).
- The residue figure is never projected: the sale gate says the buyer test is not published, so there is no labelled projection to distinguish from a settled lab value (`sale-estimate.ts:289-295`).
- The label panel's own basis line says magnitudes "drive advisories and dockage, never a block" (`pest-desk.tsx:2062-2066`), while the engine applies hard gates - a trust inconsistency in the copy.
- Standard versus strict is a single On/Off row on the sprayer card (`sprayer-hygiene-card.tsx:216-217`); nothing says which reasons become hard blocks.
- No inspection-ready application log with date, product, rate, wind, temperature, acres and operator, and no export.
- No certification checklist tied to spray records, and no pollinator habitat or hive location on the compare surface.
- Resistance is shown as a persisted factor in Review, not as a before/after meter in the form where the product is chosen (`pest-desk.tsx:1595-1640`).
- The AI trace names `spray_field` but not product, rate, conditions or resistance group (`decision-trace-panel.tsx:40-160`).

## Proposed UX

- Keep the three-tab pest desk. In `compare`, put a conditions strip under the chosen option: one row per rule with a word (`pass`, `caution`, `fail`), the current value, the limit and a fix (`Wind 18 mph - limit 15 - wait until after 18:00`). Rows are the same set the engine checks.
- Hard-cap the rate stepper at the product's label maximum and offer `Use maximum` when the player tries to exceed it; show the unit from the product.
- Add a `Spray map` card beside the checklist: the field outline, the buffer ring, the creek, neighbouring fields, pollinator habitat and a wind arrow, with a text list equivalent (`Creek 22 m - buffer 30 m`).
- After a spray, pin a countdown chip to the field card: `PHI 21 d - harvest after Day 145` and a residue badge on the lot: `Residue - projection, lab settles at sale`.
- In the sale dialog, split the residue line into `Projection (rate x PHI)` and `Lab result (settled)` so the projection can never read as a result.
- Explain label mode in place: `Standard prices pollinator, rate and wind violations; Strict blocks them` with a link to the sprayer card's toggle.
- Turn the Review tab into an application log: date, product, rate, wind, temperature, acres, operator, resistance group, exportable as text/CSV for inspection.
- Add a certification checklist row per spray requirement (recorded, certified operator, RUP, buffer) linking to the failing record.
- In the resistance review, show `Group 4A used 2x this season - after this pass 3x` before the player commits.
- In the AI cockpit, extend the spray trace row with product, rate, wind, buffer status and resistance group read from the call arguments.

## Data and server needs

- The label catalog already rides `context.desks.pest` (`pest-desk.tsx:204`, `pest-plan.ts:525-590`); the checklist can be computed from the same labels plus weather and field stage.
- A preflight read for `spray_field` returning each condition's status, value and limit without booking; today the checks live inside the create path (`work-order-label-checks.ts:91-180`).
- Wind, temperature and rain per hour for the planned hour (`work-window.ts:57-120` covers day-level windows; the prompt wants an hour picker).
- PHI harvest date and the active PHI stamp on the field/lot projection; the sale gate reads `phiViolated` (`sale-estimate.ts:204-215`) but the field card has no countdown.
- The resistance group for the chosen product (`productMode`, `work-order-label-checks.ts:107, 128`) to compute the before/after count.
- The configured label policy (`runConfig.labelPolicy`, `work-order-label-checks.ts:339-357`) in the turn context so the UI can state standard versus strict.
- A settled-versus-projected residue field at settlement for the sale dialog.

## Accessibility

- The checklist uses text plus icon for pass, caution and fail, never colour alone (`pest-desk.tsx:1966-2010` uses plain text rows today; keep that).
- Units follow the setting: product unit, km/h or mph, metres or feet, with both label values shown in the table (`pest-desk.tsx:1973-1979`).
- The map keeps a list equivalent and the wind arrow is static text when reduced motion is on.
- The wizard is keyboard-complete and a blocked row links directly to the failing field.
- At 360 px the checklist, map list and review stack in one column with no horizontal overflow; the rate stepper keeps 44 px targets.
- Axe is clean with the spray form open; `Confirm spray` matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows a pest can damage a crop and that spraying has rules beyond "kill the bug".
- **Likely misconception:** a spray that kills the pest is a good spray. The checklist must make wind, buffer, PHI and re-entry part of the decision, not fine print.
- **First success:** plan one spray where every row passes, confirm it, and see pressure drop with the PHI countdown on the field.
- **Teaching order:** read a label, check conditions, plan a clean spray, handle a blocked condition, check residues at harvest.
- **Safe practice:** the checklist and label card update before anything is queued, so a blocked plan costs nothing.

## Usability risks

- **Spraying past the label rate** - prevention: the rate stepper hard-caps at the maximum with `Use maximum` offered; recovery: the block explains the cap and keeps the rest of the plan.
- **Ignoring the wind or buffer row** - prevention: every row is pass, caution or fail with value and limit; recovery: a blocked row links to the next valid hour.
- **Forgetting residues at harvest** - prevention: a residue badge on the lot and a PHI countdown on the field; recovery: the sale dialog shows residues and certification consequences before the sale.
- **A caution row read as a pass** - prevention: distinct words and values, and caution blocks by default unless the product allows it; recovery: the row links to the next valid hour.
- **Trust risk: the residue projection read as a lab result** - prevention: the pre-harvest figure is labelled a projection from rate and PHI and only the settled value gates the lot; recovery: the sale dialog shows both.

## Emotional experience and pacing

- **Before:** urgency when a pest crosses threshold.
- **During:** professional focus - label, wind, buffer, resistance group.
- **After:** satisfaction at a clean crop, or a fair warning when the residue gate bites.
- **Peak and ending:** confirming a fully compliant spray is the peak; the harvest sale gate is the ending, where the record matters.
- **Feeling to remove:** the sense that the rules are invisible until they punish you.

## Juice and feedback moments

- **Conditions checklist all pass** (level 1): rows settle to pass with values and limits; reduced motion: same; sound: none.
- **Spray confirmed** (level 2): the work-order card posts and the pressure chip drops; reduced motion: instant chip; sound: none.
- **Buffer violation** (level 1): the ring highlights with the distance list; reduced motion: the list only; sound: none.
- **Residue badge at harvest** (level 2): the badge appears with the PHI history and projection label; reduced motion: static badge; sound: none.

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
- [ ] Every spray is recorded with conditions and can be reviewed and exported later.
- [ ] No raw tool name, JSON or product id appears on the spray surface; groups read `Group 4A` with a plain gloss.
- [ ] Rate, wind, temperature, buffer and PHI are bounded, unit-labelled and defaulted.
- [ ] The review shows rate, total product, cost, wind, buffer, PHI date, pollinator warning and resistance status together, and the spray ends in a receipt.
- [ ] A residue figure is labelled a projection until the lab settles it; a test names that behaviour.
- [ ] At 360 px the wizard has no horizontal overflow, targets are 44 px, and axe is clean with it open.

## Core dependencies (out of scope)

- The label rules, PHI/REI/buffer enforcement, resistance factor, carryover dates and drift tolerance are engine-owned (`work-order-label-checks.ts`, `field-work.ts`).
- Residue settlement and certification consequences are engine and scoring rules.
- Which products exist and their label data are catalog data (`CROP_PROTECTION_LABELS`).
- Standard versus strict behaviour is an engine rule; the UI must state which mode is active and what it changes.
