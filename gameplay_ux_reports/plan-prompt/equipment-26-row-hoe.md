# Row hoe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-26-row-hoe.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a notable implement-specific finding. The guided `weed-hoe` chore exists (`action-catalog.ts:214-223`) and the Field Pass Planner gates the Row hoe button on `rowCrop === false` with an explicit broadcast-crop refusal (`field-pass-planner.tsx:161-168`, `field-ops-plan.ts:138-150`). What the prompt calls the defining precision decision — operator skill, crop stage, canopy days-to-closure and the resulting injury band — is only partly present: a raw `hoeInjuryRisk` becomes a percentage warning, but there is no canopy countdown, no skill-labelled operator picker and no injury booking in the receipt.

## What the prompt asks for

- Guided Farm: "Inter-row window" card with row spacing and canopy status, a Row Hoe Planner, crop-injury warning and canopy-closed refusal card.
- Manual: hoe in machinery roster, `weed` work-order form with field/depth/tractor/operator, repair and lay-up, field row panel.
- AI cockpit: job view with field, row spacing, skill match, acres, weeds removed, injury booked and fuel.
- Operator picker shows skill beside each name; depth bounded in/cm with default; canopy status read-only with days to closure; row spacing in inches.
- Canopy strip open/closing/closed with days to closure and a "hoe now" recommendation.
- Injury warning "Operator skill is low for this spacing - injury risk elevated" with crew shortcut; closed canopy refusal with next step.
- Pre-commit: acres, hours, litres, dollars, weeds removed, injury risk for the chosen operator/spacing, canopy countdown; in-dialog receipt with settled weeds and any injury plus reason.
- Retry safety: no double-hoed acres, double fuel or duplicate injury.

## Current UX support

Legend: `yes` = whole requirement visible and operable; `partial` = visible but buried, static or generic; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Guided "Row-hoe pass" chore | yes | yes | no | `action-catalog.ts:214-223` fixedArgs `tool:'row_hoe'` |
| Row spacing shown beside field | partial | partial | no | `field-ops-plan.ts:118,169`; displayed in `field-pass-planner.tsx:130-133` (m, not in) |
| Broadcast-crop refusal + next step | yes | partial | no | `field-ops-plan.ts:140-142`; `language.ts:639-640` |
| Row hoe button disabled for non-row crop | yes | yes | no | `field-pass-planner.tsx:161-168` `disabled={plan.rowCrop === false}` |
| Injury warning with magnitude | yes | partial | no | `field-ops-plan.ts:119-121,152-157`; `field-pass-planner.tsx:147-151` |
| Operator skill beside name in picker | no | partial | no | Worker skill in `action-catalog.ts:1818-1823`; no skill-labelled hoe picker |
| Canopy strip + days to closure | no | no | no | No canopy field in `WeedPassPlan` (`field-ops-plan.ts:84-95`) |
| Closed-canopy refusal copy | no | partial | no | `field-ops-plan.ts:146-150` uses late weed stage, not canopy |
| Depth bounded in/cm + default | no | partial | no | Generic form / "More arguments" (`action-dialog.tsx:675-692`) |
| Pre-commit deal + canopy countdown | no | partial | no | `action-dialog.tsx:506-541` generic preview |
| Injury booked on receipt + crop card | no | partial | partial | Generic receipt `action-dialog.tsx:1043-1134` |
| Shop note vs mechanical weeder | no | no | no | Both 6.1 m in `equipment.json:663-714`; no comparison copy |
| Asset page condition/hours/service/lay-up | yes | yes | partial | `equipment-desk.tsx:1419-1483,1610-1654` |
| No raw ids on hoeing surface | partial | partial | partial | `field-pass-planner.tsx:128`; `machine-care-wizard.tsx:116` |
| AI trace of skill/injury outcome | no | no | partial | `decision-trace-panel.tsx:48-57,115-190` |

## Gaps

- No canopy model on the player surface. `WeedPassPlan` (`field-ops-plan.ts:84-95`) has `stage`, `pressure`, `rowCrop`, `rowSpacingM`, `injuryRiskPct`, `band`, `refusal`, `nextStep`, `injuryWarning` — no canopy cover or days-to-closure, so the "canopy closes in 4 days" strip and refusal the prompt requires cannot be shown.
- Operator skill is not in the picker: `entityDetail` shows `skill ${worker.skill}` (`action-catalog.ts:1818-1823`) only in the generic entity options, while the planner's injury warning is a fixed percentage from `hoeInjuryRisk` (`field-ops-plan.ts:119`). There is no "skill is low for this spacing" copy tied to a named operator.
- Row spacing is displayed in metres (`field-pass-planner.tsx:130-133`) but the prompt asks for inches with an explanation; the unit pattern file (`action-fields.ts:88-110`) has `in`/`cm` but the planner does not use it.
- The generic receipt (`action-dialog.tsx:1043-1134`) cannot book "any injury with its reason" or echo the selected operator/spacing.
- The refusal on the weeder row reuses the row-hoe sentence "a row hoe cannot work between rows" (`field-ops-plan.ts:141`), which is correct for the hoe button gate but misleading when shown on the mechanical-weeder row.
- Raw field and machine ids remain (`field-pass-planner.tsx:128`, `machine-care-wizard.tsx:116`, `machine-plan.ts:49`).

## Proposed UX

- **Row Hoe Planner:** reuse `FieldPassPlanner` (`field-pass-planner.tsx:203-230`) with an inter-row card that leads with row spacing (in and cm), crop stage, canopy status with days to closure and a "hoe now" recommendation.
- **Canopy strip:** add open/closing/closed as words plus a bar, with days-to-closure as text and a closed-canopy refusal offering the next valid step. Source values must come from the engine observation; if none is published, say "canopy not measured" rather than implying open.
- **Operator picker:** reuse the entity-picker pattern (`action-catalog.ts:1809-1824`) and show skill as words beside each name; pair it with spacing in the preview injury band ("low / elevated"), tied to the chosen operator rather than a static percentage.
- **Depth + deal:** bounded in/cm stepper with default and a preview block of acres, hours, litres, dollars, weeds removed and injury risk beside the canopy countdown. Start disabled with the reason named.
- **Receipt:** extend `ReceiptStage` (`action-dialog.tsx:1043-1134`) with settled weeds, any injury booked and its reason, and the operator/spacing used, with "Done".
- **Shop comparison:** add a one-line note beside the hoe's shop row (`shop-dialog.tsx:139-179`): "Cheaper and row-specific; the mechanical weeder is wider and faster" — a framing statement, not new numbers.
- **Manual / AI cockpit:** Manual keeps `operation:'weed', tool:'row_hoe'` bound with labelled depth/operator; the AI cockpit shows spacing, skill match and injury as level-0 chips (`decision-trace-panel.tsx`).

## Data and server needs

- Project canopy cover and days-to-closure on the field observation; `WeedPassPlan` (`field-ops-plan.ts:84-95`) has no such fields, and none exists in `field-ops-plan.ts`.
- Project an operator-skill match for the selected spacing (or expose worker skill through the picker, `action-catalog.ts:1818-1823`); today injury is a flat `hoeInjuryRisk` value.
- Project row spacing in inches or add a conversion using the published metre value (`field-ops-plan.ts:118`); the current planner labels it `m`.
- Project `weedsRemoved`, injury booked and dollars for the receipt, or state them not published.
- Resistance state is engine-dependent (`tool-codes.ts:635-637`); do not claim a resistance change.
- Working width, tractor requirement and operations are catalog facts (`equipment.json:690-714`).

## Accessibility

- Keyboard: planner fully operable, primary action follows the preview; focus trapped and restored (`action-dialog.tsx:166`).
- Canopy status uses words plus a bar, injury warnings icon + text, never colour alone.
- Units: ac, h, L, hp, m, in/cm; tabular figures; spacing explained.
- Reduced motion removes field animation (`styles/global.css:216-217,263`).
- 360 px: canopy strip, skill picker and preview stack with no horizontal overflow, 44 px targets, axe clean with the planner open.
- "Hoe" accessible name matches its visible label; injury risk announced as a labelled band.

## Player mental model and learnability

- **Prerequisites:** the student has planted a row crop and understands rows have spacing.
- **Likely misconception:** the hoe is safe as long as it is between rows. Skill, crop stage and canopy closure all change injury risk, so the planner must show them together.
- **First success:** run the guided pass with a skilled operator and see weeds fall with no injury booked.
- **Teaching order:** row spacing and canopy → skill match → depth → closed-canopy refusal → service.
- **Safe practice:** a rejected pass does not double-hoe or double-charge; a forced low-skill pass records and explains any injury.

## Usability risks

- **Hoeing after canopy closure** - prevention: canopy strip with days-to-closure and refusal; recovery: next step in the refusal.
- **Assigning a low-skill operator** - prevention: skill beside name and an elevated-risk band before confirm; recovery: injury booked and explained if forced.
- **Trust risk — injury risk read as yes/no** - prevention: labelled band tied to operator and spacing, not a promise; recovery: receipt books the actual outcome.
- **Broadcast crop shown with wrong copy** - prevention: scope refusal text to the selected implement; recovery: switch to the valid implement or herbicide step.
- **Disabled field with no reason** - prevention: stage/canopy reason text on the row; recovery: crew shortcut or alternative implement.
- **Missing canopy read as open** - prevention: "canopy not measured"; recovery: scout action.

## Emotional experience and pacing

- **Before:** precision mindset - cheap and unforgiving.
- **During:** careful close work, watching the canopy clock.
- **After:** satisfaction if clean; a lesson if the crop is nicked.
- **Peak and ending:** finishing before canopy closure is the peak; the injury/weed log is the ending. Remove the overconfidence of a careless pass.

## Juice and feedback moments

- **Hoe pass** (level 2): inter-row weeds clear while the crop row stays intact; reduced motion: instant; sound: opt-in scrape.
- **Canopy strip** (level 1): days-to-closure count down; reduced motion: same; sound: none.
- **Injury warning / booking** (level 1): amber icon beside skill chip; on booking, crop card shows damage with reason; reduced motion: same; sound: none.

## Open questions

- Is operator skill a fair mechanic, or does it punish students for a crew they cannot see?
- How tight should the injury window be between "safe" and "damaging"?
- Does the row hoe need a shop comparison with the mechanical weeder, or is that noise?

## Acceptance criteria

- [ ] A student can hoe a row crop and see weed/injury outcome without reading JSON or a tool name.
- [ ] Row spacing, crop stage and canopy status are visible before confirming.
- [ ] A closed canopy or non-row crop is refused with a reason and next step.
- [ ] Operator skill affects the injury warning before the pass.
- [ ] Fuel, hours, condition and cash change exactly once; retry does not double-charge.
- [ ] The hoeing log persists and records injury.
- [ ] No raw field/machine id appears on the hoeing surface.
- [ ] The deal is visible before "Hoe" and the receipt keeps the settled outcome with its reason.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the injury booking.

## Core dependencies (out of scope)

- Weed removal, crop injury, yield and fuel math are engine-owned.
- Row-spacing and canopy refusals are engine gates; if a gate is unenforced, the UI warns rather than claiming a hard block (`application-constraints.ts:901-935`).
- Whether herbicide-resistance state is persisted is engine-dependent (`tool-codes.ts:635-637`); do not claim a resistance change.
- Working width, tractor requirement and operations come from the catalog (`equipment.json:690-714`).
- A canopy countdown and skill match need new engine projections; the UI must not fabricate them from a flat injury percentage.
