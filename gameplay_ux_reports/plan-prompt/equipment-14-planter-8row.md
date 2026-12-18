# 8-row planter - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-14-planter-8row.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - planting is a first-class Guided chore (a curated Plant action with seed-lot options, field conditions, a full machine dossier with power and calibration boards, and a stand/replant card after emergence), but the planting window, a single readiness checklist, calibration consequences at the point of planting and factory-option effects are scattered across four desks or absent entirely. The plant form offers a population *factor* and a depth, not the prompt's bounded seeds/ac and inch steppers defaulted to a crop recommendation, and the seed-units field is neither bounded by seed on hand nor unit-labelled.

## What the prompt asks for

- Planting as a timed, satisfying job: field, crop, population, depth, options, tractor and seed all visible before the pass.
- Calibration made meaningful: an overdue planter visibly produces a worse stand, and calibrating is a cheap, quick fix.
- Capacity taught as a window (5 ac/h against the optimum planting window), not just a number.
- Tractor compatibility and no-till/trafficability gates made plain before committing.
- Planter wear, service, breakdown, repair and lay-up kept on the same asset page.
- Every planted acre traceable to a stand the player can inspect.
- Guided Farm: a Plant card on the field when the window opens, with a crop recommendation and a readiness checklist; a Planting Wizard; a Stand check card after emergence.
- Manual: the planter in the roster, a `plant` work-order form with field, crop, seed, population, depth, options and tractor; calibration; factory options; repair and lay-up.
- AI cockpit: a planting job view with field choice, settings, seed use, acres, calibration state, and the resulting stand versus request.
- A preview with acres, seed, hours, diesel, labour, expected stand and warnings (underpowered tractor, wet field, overdue calibration).
- Failure recovery for an underpowered tractor, untrafficable field, empty seed, overdue calibration, grounded planter, cold start, rejected repair and retries without double seed or charge.
- Accessibility: searchable selects, arrow steppers, primary action last, icon + text badges, reduced motion, units, a table alternative to the stand map, 360 px layout, axe-clean wizard.
- A planted receipt with a plant-another action, linked from the later stand check.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plant card when the window opens, with crop recommendation | partial | partial | no | Plant suggestion (`suggestions.ts:135-148`); the HUD pins the nearest deadline including `planting_window` (`GameScreen.tsx:280-281,864-884`; `deadline-pin.ts`); no card on the field and no per-field days left |
| Readiness checklist (tractor, seed, calibration, trafficability, condition) | partial | partial | no | Power check (`machine-dossier.ts:1144-1202`) shown on the Equipment desk (`equipment-desk.tsx:1486-1514`); trafficability on the Field desk (`field-desk.tsx:193-200,1223-1230`); calibration on Equipment (`equipment-desk.tsx:1656-1748`); seed on Crops; no single checklist |
| Planting Wizard with field/crop/seed/population/depth/options/tractor/seed-on-hand | partial | partial | no | Generic action dialog (`action-dialog.tsx:506-560`); `plant` is curated (`action-catalog.ts:159-167`) with inputs (`action-fields.ts:540-563`); seed lots are an option list (`entity-options.ts:331-339`); no wizard or on-hand chip |
| Population and depth bounded, unit-labelled, defaulted to the recommendation | partial | partial | no | `populationFactor` 0.5-1.5 step 0.05 and `planterDepthIn` 0-12 step 0.25 (`action-fields.ts:549-563`); no seeds/ac stepper, no crop recommendation beside them |
| Preview: acres, seed, hours, diesel, labour, stand, warnings | partial | partial | no | The generic preview runs the action on a copy (`action-dialog.tsx:506-560`); no plant-specific summary lines (`action-summary.ts` has no plant entry); no stand forecast |
| Post-pass planted acres and stand forecast | partial | partial | no | Stand and replant card after emergence (`field-stand-card.tsx:426-622`); Zone board (`field-desk.tsx:726`); no planted-acres map or pre-emergence stand number |
| Calibration overdue -> worse stand, with cause and fix | partial | partial | no | Calibration board (`equipment-desk.tsx:1656-1748`; `machine-dossier.ts:783`) and the planter consequence (`machine-dossier.ts:437-438`); the stand card never links a thin stand back to calibration |
| Tractor power gate | partial | partial | no | `powerCheck` (`machine-dossier.ts:1144-1202`) shown on the machine detail (`equipment-desk.tsx:1486-1514`); the planting form does not compare hp |
| Trafficability refusal with reason and next window | partial | partial | no | Field desk badges and reason (`field-desk.tsx:193-200,1223-1230,1296-1298`); engine seedbed and plow gates (`registry-work-order-planting.ts:1442-1471,1842-1910`) |
| Factory options with price, weight and field effect | partial | partial | no | Option values on purchase (`action-fields.ts:628-640`); weight is read by the machine detail; no compaction or stand effect in the planting preview |
| Planter wear, service, repair, lay-up on one page | partial | partial | no | Generic machine detail and calibration (`equipment-desk.tsx:1419-1484,1656-1748`); no planter-specific page |
| Records: planting log by field | partial | partial | no | Generic journal; no planting log |
| AI planting job view | no | no | partial | Generic decision trace (`RunDetail.tsx:668`; `decision-trace-panel.tsx:190-232,335-337`); no planting view |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No Planting Wizard. `Plant a crop` opens the generic dialog with five inputs (`action-fields.ts:540-563`); nothing shows the field's window, the seed on hand, the tractor match or an expected stand before the pass.
- The window is not on the Plant surface. `plantingWindowDeadlines` builds a deadline per field and crop (`work-order-planning.ts:306-348`) and the HUD can pin the nearest one (`GameScreen.tsx:280-281,864-884`), but the field card and the Plant dialog never read days left. `plantingWindows` (`crop-plan.ts:642`) is used only by the season planner (`season-plan.ts:109`).
- Readiness is split across four screens: power on Equipment (`machine-dossier.ts:1144-1202`), seed on Crops, calibration on Equipment (`equipment-desk.tsx:1656-1748`), trafficability on Fields (`field-desk.tsx:1223-1230`). The student has to assemble the checklist mentally.
- Seed on hand is missing where it matters. `SeedLotView` publishes quantity, unit and value (`protocol.ts:4544`), but the picker label is only product and lot id (`entity-options.ts:333-336`).
- No stand forecast before planting, even though the engine publishes `establishment.populationFactor`, `seedQuality`, `targetPlantsPerAcre` and `yieldPotentialPerAcre` (`observe.ts:1334-1339`). The stand card is post-emergence only (`field-stand-card.tsx:426-622`).
- The calibration consequence stops at the Equipment desk. The stand card names crust loss and target population but never links a below-target stand to an overdue planter calibration (`field-stand-card.tsx:426-622`; consequence text `machine-dossier.ts:437-438`).
- No planted-acres map. The Zone board is a generic zone table (`field-desk.tsx:726`); no view shows what the pass planted.
- Factory-option trade-offs are absent from the decision: price and option list exist on purchase (`action-fields.ts:628-640`), but the planting preview shows neither weight, compaction nor expected stand with and without.
- No planting receipt and no planting log.
- Tractor hp is never compared inside the Plant form; the refusal (if any) arrives from the engine.
- AI cockpit has no planting steps, settings or stand outcome.
- (new) `seed_units` is `min: 0, step: 1` with no maximum from seed on hand and no unit label (`action-fields.ts:541`), so the form neither bounds the order to inventory nor teaches the unit.
- (new) Population is a multiplier (`populationFactor`, "1, the plan seeding rate"; `action-fields.ts:549-557`) rather than the prompt's bounded seeds/ac stepper, so the number the player sets is not the number the stand check reports.

## Proposed UX

- **Plant card** on a field when its window opens: "Planting window open - 6 days left", a one-line crop recommendation, and five readiness rows - tractor hp, seed on hand, calibration current, field trafficable, planter not grounded. Each row is a green check or an amber action link that opens the fix in place.
- **Planting Wizard:** field picker with window and trafficability badges; crop and seed picker with an on-hand chip; population and depth steppers showing the recommended range and default; factory-option toggles with price, weight and a compaction note; a tractor picker filtered by hp with the reason when one is disabled. The right-hand preview shows acres, seed units, hours, diesel, cost and expected stand labelled a forecast, plus a calibration-penalty line when overdue.
- **Warnings:** underpowered tractor ("This tractor has 60 hp; the planter needs 75"), wet or frozen field with the next-window estimate, overdue calibration ("Population error likely - calibrate for 1 h to fix").
- **Planted receipt:** acres, seed used, hours, cost and stand forecast, with `Plant another field`.
- **Stand check card:** emerged versus target, gap pattern, a small zone map with a table alternative, and a cause note (calibration, depth, crusting, compaction) that links to Calibrate.
- **Planter asset page:** condition, hours, service due, calibration date, attached tractor and factory options, with repair, lay-up and resale reachable from it.
- Primary flow: window opens -> Plant card -> checklist -> wizard -> preview -> Plant -> receipt -> stand check -> calibrate or plant the next field.

## Data and server needs

- Project planting-window days left per field into the Plant action and the field card from `context.deadlines` (`work-order-planning.ts:306-348`).
- Add `plant_field` summary lines: acres, seed units, hours (acres / catalog ac/h), diesel, cost and expected stand, with the stand labelled a forecast (`action-summary.ts`).
- Show the recommended population and depth per crop beside the steppers, and default the steppers to them; expose seeds/ac as well as the multiplier.
- Bound `seed_units` by seed on hand and add its unit (`action-fields.ts:541`), and add on-hand quantity, germination and value to the seed-lot option labels (`SeedLotView`, `protocol.ts:4544`).
- Publish the power-match verdict in the action availability or a structured reason, not only on the machine page.
- Publish the calibration overdue state and its expected population penalty in the Plant dialog's warning line.
- Include factory-option weight, compaction note and expected stand with/without in the preview.
- Surface the stand-cause fields (calibration, depth, crusting, compaction) on the stand check if the engine can attribute them; otherwise say "cause not published".
- For the AI cockpit, tag planting steps and expose settings, seed use, acres and stand-versus-request.

## Accessibility

- Pickers are searchable selects; steppers take arrows and typed entry; Tab runs field, crop/seed, population, depth, options, tractor, preview, Plant.
- Window and trafficability badges use icon + text, never colour alone.
- Reduced motion disables the field-map sweep and number tweening (`global.css:216`).
- Units always shown (ac, seeds/ac, in, hp, m, ac/h); population uses thousands separators.
- The stand map has a table alternative with per-zone values.
- Escape closes the wizard with a discard guard when settings changed and returns focus to the Plant card.
- At 360 px the wizard stacks form and preview into one column; 44 px targets on steppers and Plant; axe clean with the wizard open; checklist badges read the same words as their visible text.

## Player mental model and learnability

- **Prerequisites:** the student has a field in the planting phase and knows seed goes in at a depth and population.
- **Likely misconception:** if the planter runs, it plants well. An overdue calibration produces uneven emergence, and a wet or frozen field should not be planted at all, so the readiness checklist must be visible before the wizard.
- **First success:** plant a small field inside the window with the guided fixed crop and population, then read the stand check after emergence.
- **Teaching order:** the window -> tractor and seed readiness -> population and depth -> calibration -> factory options -> stand diagnosis.
- **Safe practice:** a rejected pass does not double-plant or double-charge, and the stand check explains what a bad pass cost.

## Usability risks

- **Planting with an underpowered tractor** - prevention: the readiness row compares hp ("This tractor has 60 hp; the planter needs 75"); recovery: the tractor picker sits in the refusal.
- **Skipping calibration** - prevention: the warning names the population error and the one-hour fix; recovery: the stand check links the cause to Calibrate.
- **Reading a heavier option set as a free upgrade** - prevention: each option shows price, weight and a compaction note; recovery: the preview compares expected stand with and without.
- **Trusting the stand forecast as final** - prevention: it is labelled a forecast until the stand check; recovery: the stand check shows emerged versus target with a cause note.
- **A zero or blank seed-on-hand chip read as plenty** - prevention: unknown stock says "stock unknown" and zero says "0 seeds - buy"; recovery: `Buy seed` is the queued next step.
- **An amber readiness row with no action** - prevention: every amber row is a link that names its fix ("Attach a 75 hp+ tractor"); recovery: the link opens the matching picker in place.
- **Reading the window badge as a guarantee** - prevention: the badge shows days left and a stale state when the date moved; recovery: the preview re-checks trafficability at confirm.

## Emotional experience and pacing

- **Before:** urgency - the planting window is short.
- **During:** focused setup, with a rhythm as acres roll.
- **After:** hope at emergence, then an honest stand check.
- **Peak and ending:** the even-emergence stand check is the peak; the field map is the ending. Remove the frustration of an unexplained thin stand.

## Juice and feedback moments

- **Planting pass runs** (level 2): the field map fills row by row and the seed bin drains; reduced motion: map fills instantly; sound: planter clatter, opt-in.
- **Readiness checklist greens up** (level 1): each row flips from amber link to green check; reduced motion: instant flip; sound: none.
- **Calibration overdue banner** (level 1): an amber banner with the estimated stand loss; reduced motion: static; sound: none.
- **Stand check card** (level 2): emerged versus target bars compare, with the cause note; reduced motion: final bars; sound: none.

## Open questions

- Does the 5 ac/h capacity make the window feel like a real constraint on a starter farm?
- Which cause - depth, calibration, crusting, compaction - do students misdiagnose most, and can the stand check fix that?
- Is a no-till coulter worth its weight for a first-season student, or is it a trap?

## Acceptance criteria

- [ ] A student can plant a field without reading JSON or a tool name.
- [ ] The readiness checklist covers tractor power, seed, calibration, trafficability and planter condition.
- [ ] An overdue calibration produces a visibly worse stand and a clear cause-and-fix link.
- [ ] The preview shows acres, seed, hours, diesel, cost and expected stand before confirming.
- [ ] Planting a no-till field or an underpowered tractor is refused with a plain reason.
- [ ] Factory options show their price, weight and field effect.
- [ ] Every planted acre is inspectable in the field map and records.
- [ ] Retrying a rejected pass does not double-plant or double-charge.
- [ ] No raw tool name, JSON or field/seed id appears in the wizard; fields, seeds and tractors are named pickers.
- [ ] Population and depth are bounded to their ranges, unit-labelled (seeds/ac, in) and defaulted to the crop recommendation.
- [ ] The preview shows expected stand labelled a forecast before Plant.
- [ ] Unknown seed stock reads "stock unknown", never as plenty, and every amber readiness row is an action link.
- [ ] The pass ends in a planted receipt with a plant-another action.
- [ ] At 360 px the wizard has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The exact emergence, population-error and compaction math, seed prices and crop yield response are engine-owned; the UI displays their outcomes.
- Field capacity and working width come from the catalog; if they are absent from a projection, the UI must not invent them.
- Calibration kinds and intervals are engine-owned; if a planter calibration is not live, do not show a calibration control.
- Repair quotes, downtime, auction fees and depreciation are engine economics.
