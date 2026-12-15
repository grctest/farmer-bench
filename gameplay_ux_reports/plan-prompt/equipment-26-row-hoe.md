# Row hoe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-26-row-hoe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the row hoe is a first-class action and the planner row correctly disables it for broadcast crops while warning about injury from stage and spacing, and the operator picker shows skill beside names, but canopy status and days to closure never appear, the injury warning ignores the chosen operator's skill, and booked injury is invisible afterwards.

## What the prompt asks for

- Inter-row work that feels precision-oriented: row spacing, crop stage, canopy and operator skill all matter.
- The crop-injury trade-off taught: too close or too late hurts the crop.
- The row hoe as the cheap, skilled alternative to the wide weeder.
- Wrong conditions refused clearly: closed canopy, solid-seeded crop, misaligned rows.
- Hoe wear, service, breakdown, repair and lay-up on one asset page.
- Guided "Inter-row window" card with spacing and canopy status, a Row Hoe Planner, a crop-injury warning and a canopy-closed refusal card.
- Manual: hoe in the roster; `weed` form with field, depth, tractor and operator; repair and lay-up; field row panel.
- AI cockpit: row-hoeing job view with field choice, spacing, skill match, acres, weeds removed, injury booked and fuel.
- Preview: weeds removed, injury risk, fuel, hours and cost, with canopy countdown beside them.
- After commit: weeds fall, injury (if any) shows on the crop card, the log records both.
- Closed canopy refused with the next step; low skill warned and, if forced, the injury recorded and explained.
- Retry without double hoe, double fuel or duplicate injury.
- Accessibility: keyboard planner, canopy as words plus bar, injury icon + text, reduced motion, units (including in/cm), 360 px, axe clean, canopy days announced.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hoe purchasable with price, hp, width | partial | partial | no | Catalog 75 hp, 6.1 m, `weed` capability, $4,000 (`equipment.json:690-716`); dealer rows show hp and width (`shop-dialog.tsx:265-275`) |
| Attach hoe to a tractor | partial | partial | no | Implement configure flow (`equipment-desk.tsx:2060-2140`) |
| `weed` action with row-hoe tool | yes | yes | no | "Row-hoe pass" over `start_work_order` with `tool: row_hoe` (`action-catalog.ts:210-219`) |
| Row spacing shown | partial | no | no | Only when a zone carries `rowSpacingM` (`observe-views.ts:3571-3574`; `field-pass-planner.tsx:128-132`) |
| Crop stage shown | yes | partial | no | Stage badge on the weed row (`field-pass-planner.tsx:127`); stand card stage (`field-stand-card.tsx`) |
| Canopy status and days to closure | no | no | no | Engine only infers late canopy from crop stage (`application-constraints.ts:1040-1050`); no canopy cover or closure projection in the observation |
| Broadcast-crop refusal on the hoe button | yes | no | no | Button disabled when `rowCrop === false` (`field-pass-planner.tsx:159-166`); refusal sentence (`field-ops-plan.ts:139-141`) |
| Oversized-weed refusal | yes | no | no | Late band refusal (`field-ops-plan.ts:145-149`); engine `WEED_TOO_LARGE_FOR_MECHANICAL` (`application-constraints.ts:935-943`) |
| Injury warning from stage and spacing | partial | no | no | `hoeInjuryRisk` (`observe-views.ts:3569-3576`); banded copy (`field-ops-plan.ts:151-156`) |
| Injury warning includes operator skill | no | no | no | Engine adds low-skill injury at settlement (`application-constraints.ts:1053-1090`; `crop-operations.ts:1677-1690`) |
| Operator picker shows skill | yes | yes | no | Worker options with `skill N` in the detail (`entity-options.ts:57-98,127-150`) |
| Injury booked and explained | partial | partial | no | Engine notice `WEED_PASS_INJURY` with late canopy / low skill / tight rows (`crop-operations.ts:1749-1785`); `sprayDamage` is stored but never projected to the UI |
| Injury visible on the crop card | no | no | no | Stand card has no spray-damage row (`field-stand-card.tsx`); no projection of `sprayDamage` |
| Preview deal (acres, hours, litres, dollars, weeds, injury) | no | no | no | Generic dry run (`action-dialog.tsx:427-530`) |
| Hoeing log with stage, skill and injury | no | no | no | Work orders grouped by status (`work-orders-desk.tsx:90-140`) |
| Weeder-vs-hoe comparison in the shop | no | no | no | Dealer list is flat rows (`shop-dialog.tsx:245-311`); no implement comparison |
| Retry guard | partial | no | no | Engine settles once per order; no UI retry state |
| AI row-hoeing job view | no | no | no | Generic trace (`decision-trace-panel.tsx:163-230`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No canopy strip. The engine's "late canopy" is a crop-stage set (`application-constraints.ts:1040-1050`), but the player sees no open / closing / closed state and no days-to-closure, so the central timing lesson is invisible.
- The injury warning is blind to the operator. The row warns from `hoeInjuryRisk` computed with stage and spacing only (`observe-views.ts:3569-3576`), while the settlement also multiplies by a low-skill penalty (`crop-operations.ts:1677-1690`). A player can pick the least skilled hand and see no warning.
- Booked injury is invisible. `sprayDamage` is written at settlement (`crop-operations.ts:1795-1810`) but not projected, so the only trace is an inbox notice; the prompt's "crop card shows the damage" does not exist.
- No preview deal - weeds removed, injury band, hours and fuel are absent from the dialog.
- No hoeing log; skill and stage are not recorded per pass for review.
- The shop never explains the hoe-versus-weeder trade-off (cheaper, row-specific, slower per acre), even though both are dealer rows.
- The row-hoe button is disabled without a visible reason on the button itself - the reason lives in the refusal text above the buttons, and only for broadcast crops.
- Tight rows (< 0.3 m) add injury in the engine (`application-constraints.ts:1060-1065`) but are not called out on the row.
- No AI view of a hoe pass and the injury booked.

## Proposed UX

- **Inter-row window card** (Guided, field-scoped when a row crop has weeds): "Rows aligned - canopy open - 4 days before closure" with a three-step canopy strip, row spacing, and one primary `Hoe this field`; `Use the weeder` as a secondary when the stage suits the wider tool.
- **Row Hoe Planner sheet**:
  - Header: field name, crop, row spacing in inches and metres, stage, canopy strip with days to closure.
  - Implement line: row hoe, condition, attached tractor with hp check.
  - Operator picker with skill words beside names, and the injury band recomputed for the selected operator: `low / elevated / high` with the driver named ("narrow spacing", "low skill", "late canopy").
  - Depth stepper bounded in in/cm with a default, only if the engine exposes depth.
  - Preview block: acres, hours, litres, dollars, weeds removed, injury risk band, and the canopy countdown beside it.
- **Crop-injury warning**: "Operator skill is low for this spacing - injury risk elevated" with a `Crew` shortcut; the band is never a yes/no promise.
- **Canopy-closed refusal card**: "The canopy is closed - the hoe cannot reach the row without damage" with days-to-closure and the alternative (weeder if the stage allows, or stop).
- **Misaligned or non-row refusal**: filters the field picker to row crops with "solid-seeded" on the row; the alternative implement is named.
- **Receipt stage**: settled acres, fuel, hours, cost, weeds removed, injury booked with its reason (or "no injury"), and `Done`.
- **Hoeing log** in Records: field, day, stage, canopy state, operator skill, weeds removed, injury.
- **Shop note** on the hoe row: "Cheaper than the mechanical weeder, but it only works between rows."
- Primary flow: inter-row card -> planner -> operator and canopy check -> preview -> Hoe -> receipt -> injury/weed log.

## Data and server needs

- Project canopy cover or a canopy state with days to closure per field; if the engine only has the crop-stage set, publish the state it actually uses and label it ("stage late for hoeing") rather than inventing a canopy percentage.
- Include the selected operator's skill in the injury projection, or publish `weedPassTimingOutcome` for the chosen operator.
- Project `sprayDamage` (booked injury) on the field or stand view so the crop card can show it with its cause.
- Project tight-row status and its injury contribution.
- Project the hoe-versus-weeder suitability note from the engine ladder (`application-constraints.ts:911-970`).
- Add a typed hoe-pass preview payload (acres, hours, litres, dollars, weeds removed, injury band) to the dry run.
- Project a hoeing history slice (field, day, stage, canopy, skill, weeds, injury) for the log.
- For the AI cockpit, tag hoe passes with field, spacing, skill match, acres, weeds, injury and fuel.

## Accessibility

- The planner is fully keyboard operable; the primary `Hoe` action follows the preview in DOM order.
- Canopy status uses words plus a bar and is announced with days to closure as text.
- Injury warnings use an amber icon plus text, and the band has a word.
- Reduced motion removes field animation.
- Units are shown (ac, h, L, hp, m, in/cm) with row spacing explained ("30 in / 0.76 m").
- Tables have headers and readable rows.
- At 360 px the canopy strip, skill picker and preview stack without horizontal overflow, targets are 44 px, and axe is clean with the planner open.
- `Hoe` matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has planted a row crop and understands rows have spacing.
- **Likely misconception:** the hoe is safe as long as it is between rows. Operator skill, crop stage and canopy closure all change the injury risk, so the planner must show them together.
- **First success:** run the guided pass with a skilled operator and see weeds fall with no injury booked.
- **Teaching order:** row spacing and canopy -> skill match -> depth -> the closed-canopy refusal -> service.
- **Safe practice:** a rejected pass does not double-hoe or double-charge, and a forced low-skill pass records and explains any injury.

## Usability risks

- **Hoeing after canopy closure** - prevention: "The canopy is closed" with days-to-closure shown before confirm; recovery: the refusal offers the next step.
- **Assigning a low-skill operator** - prevention: the injury band recomputes for the chosen operator; recovery: injury is recorded and explained if forced.
- **Expecting no injury because the preview was green** - prevention: the band names its drivers and is labelled an estimate; recovery: the receipt books the actual outcome.
- **Misaligned rows or wrong crop** - prevention: the field picker filters to row crops with the reason on the row; recovery: the alternative implement is named.
- **Treating injury as invisible** - prevention: injury risk in the preview; recovery: the crop card and log show the booked damage.
- **A field or operator greyed out with no reason** - prevention: disabled rows say "canopy closed", "solid-seeded" or "no skill for this spacing"; recovery: the row links to the crew shortcut.
- **A missing canopy reading treated as open** - prevention: "canopy not measured" instead of an implied open strip; recovery: the field panel offers a scout action.
- **Reading injury risk as a yes/no** - prevention: a labelled band tied to the operator and spacing; recovery: the receipt books the outcome.

## Emotional experience and pacing

- **Before:** precision mindset - cheap and unforgiving.
- **During:** careful close work, watching the canopy clock.
- **After:** satisfaction if clean; a lesson if the crop is nicked.
- **Peak and ending:** finishing the pass before canopy closure is the peak; the injury/weed log is the ending. Remove the overconfidence of a careless pass.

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
- [ ] A closed canopy or non-row crop is refused with a reason and a next step.
- [ ] Operator skill affects the injury warning before the pass.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] The hoeing log persists and records injury.
- [ ] Retrying a rejected pass does not double-charge, double-hoe or duplicate injury.
- [ ] No raw tool name, JSON or id appears on the hoeing surface; the operator picker shows skills as words beside names.
- [ ] A forced low-skill pass books the injury on the receipt and the crop card with its reason.
- [ ] The deal (acres, hours, litres, dollars, weeds removed, injury risk) is visible before Hoe, and the receipt keeps the settled outcome.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the injury booking.

## Core dependencies (out of scope)

- The exact weed removal, crop injury, yield and fuel math are engine-owned.
- Row-spacing and canopy refusals are engine gates; if a gate is not enforced, the UI warns rather than claiming a hard block it cannot guarantee. Today canopy is inferred from crop stage, not measured cover.
- Whether herbicide-resistance state is persisted is engine-dependent; do not claim a resistance change the simulation does not record.
- Working width, tractor requirement and operations come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
