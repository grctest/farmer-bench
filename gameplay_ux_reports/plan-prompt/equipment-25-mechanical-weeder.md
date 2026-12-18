# Mechanical weeder - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-25-mechanical-weeder.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. A guided `weed-weeder` chore exists (`action-catalog.ts:203-212`) and the Field Pass Planner gives the weeder a real weed window: stage, pressure, row spacing, plain refusals for broadcast/clean/oversized fields, a next-step line and a crop-injury warning with a percentage (`field-pass-planner.tsx:118-173`, `field-ops-plan.ts:105-176`). The central fantasy — the long game against the seedbank — is only half built: the engine has seedbank and resistance codes (`tool-codes.ts:635-637`) but the UI shows no multi-season trend or resistance state, and no pre-commit fuel/hours/dollars block.

## What the prompt asks for

- Guided Farm: "Weed window" card with stage and recommended pass, a Weeding Planner, refusal cards for clean fields or oversized weeds, and a seedbank trend card.
- Manual: weeder in machinery roster, `weed` work-order form with field/depth/tractor/operator, repair and lay-up, field weed panel.
- AI cockpit: job view with field choice, weed stage, acres, fuel, weeds removed and seedbank trend.
- Depth bounded stepper (in/cm) with default; field picker shows stage and crop type and greys non-row crops with the reason on the row; operator is a picker.
- Weed-stage strip (seedling / established / too-large) with the crop-safe band marked.
- Plain refusals: non-row ("works between rows; this crop is solid-seeded"), clean field ("below the threshold - save the pass"), oversized ("too large to uproot - mow or spray first").
- Pre-commit: acres, hours, diesel, cost, weeds removed, crop safety and a window warning; in-dialog receipt with settled result and seedbank point.
- Seedbank trend labelled historical with a text summary; strategy framing without claiming resistance the engine does not record.
- Persisted weeding log; retry never double-weeds or double-charges.

## Current UX support

Legend: `yes` = whole requirement visible and operable; `partial` = visible but buried, static or generic; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Guided "Mechanical weed pass" chore | yes | yes | no | `action-catalog.ts:203-212` fixedArgs `operation:'weed', tool:'mechanical_weeder'` |
| Weed stage / window strip | partial | partial | no | `field-ops-plan.ts:97-136` stage bands; `field-pass-planner.tsx:126-140` badge |
| Non-row / clean / oversized refusals | yes | partial | no | `field-ops-plan.ts:138-150`; `language.ts:639-640,1013-1019` |
| Next step on refusal | yes | partial | no | `field-ops-plan.ts:159-163`, `field-pass-planner.tsx:144-146` |
| Crop-injury warning with magnitude | yes | partial | no | `field-ops-plan.ts:152-157`, `field-pass-planner.tsx:147-151` |
| Depth bounded stepper + field/operator pickers | no | partial | no | Generic form under "More arguments" (`action-dialog.tsx:675-692`) |
| Pre-commit deal (acres/hours/L/$/weeds) | no | partial | no | `action-dialog.tsx:506-541` generic preview; no per-pass estimate |
| Seedbank trend card + text summary | no | no | no | `tool-codes.ts:635-637` codes only; no projected trend field |
| Resistance framing without false claim | no | no | no | `language.ts:1015-1017` copy exists; no UI surface |
| Refusal vs row hoe comparison in shop | partial | partial | no | `shop-dialog.tsx:139-179`; no weeder-vs-hoe note |
| Asset page condition/hours/service/lay-up | yes | yes | partial | `equipment-desk.tsx:1419-1483,1610-1654` |
| Weeding log inspectable | partial | partial | partial | `journal-panel.tsx`; no weed-specific log |
| No raw ids on weeding surface | partial | partial | partial | `field-pass-planner.tsx:128` raw field id; `machine-care-wizard.tsx:116` |
| AI trace of stage / seedbank | no | no | partial | `decision-trace-panel.tsx:48-57,115-190` |

## Gaps

- No seedbank trend. The engine publishes seedbank thresholds (`application-constraints.ts:846-876`) and resistance codes (`tool-codes.ts:635-637`), but `WeedPassPlan` (`field-ops-plan.ts:84-95`) carries only current `pressure`, `stage`, `band`, `refusal`, `nextStep` and `injuryWarning`. The long-game fantasy has no visual.
- The injury warning is a percentage derived from `hoeInjuryRisk` (`field-ops-plan.ts:119-121,152-157`), but there is no band label tied to the chosen operator and spacing, and no field-error path when a setting is outside its window.
- The pre-commit deal is missing: `field-pass-planner.tsx:118-173` shows pressure and stage but not acres, hours, litres, dollars or weeds removed; `action-dialog.tsx:506-541` only reports changed sections.
- Row hoe is a separate button (`field-pass-planner.tsx:161-168`) but the shop never explains "wider, faster, more expensive" vs "cheaper, row-specific" as the prompt asks; both catalog rows have 6.1 m width (`equipment.json:663-714`).
- The refusal copy differs from the prompt: the UI says "broadcast crop; a row hoe cannot work between rows" (`field-ops-plan.ts:141`) even on the mechanical-weeder row, which could mislead students about which implement is refused.
- Raw field and machine ids remain (`field-pass-planner.tsx:128`, `machine-care-wizard.tsx:116`, `machine-plan.ts:49`).
- The receipt is generic (`action-dialog.tsx:1043-1134`), with no settled stage, weeds removed or seedbank point.

## Proposed UX

- **Weeding Planner:** reuse `FieldPassPlanner` (`field-pass-planner.tsx:203-230`); each weed row expands into a preview with acres, hours, litres, dollars, weeds removed, crop safety and the weed-stage window, with the primary action after the preview.
- **Weed-stage strip:** keep stage words + bar (`field-pass-planner.tsx:126-140`) and add the crop-safe band from `application-constraints.ts:846-876`, labelled in text and announced.
- **Refusals:** keep the three plain sentences (`field-ops-plan.ts:138-150`) but scope the broadcast refusal to the correct implement per row, and put the next step in the refusal card with a one-click follow-up.
- **Seedbank trend:** add a small multi-season line with a text summary sourced from the engine's seedbank/weed-pressure history; if resistance state is not persisted, show strategic framing only and never claim a resistance change (`tool-codes.ts:635-637` are codes, not a trend).
- **Depth + pickers:** expose a bounded in/cm depth stepper with a default and a field picker whose rows show stage and crop type with the reason inline (`action-fields.ts:14-31`).
- **Receipt:** make `ReceiptStage` (`action-dialog.tsx:1043-1134`) carry settled stage, acres, weeds removed and the seedbank point, with "Weed another field".
- **Manual / AI cockpit:** Manual keeps `operation:'weed'` bound with labelled inputs; the AI cockpit shows each pass and the seedbank direction as level-0 chips (`decision-trace-panel.tsx`).

## Data and server needs

- Project a per-field seedbank history (multi-season points) and the current marker; `WeedPassPlan` (`field-ops-plan.ts:84-95`) has no such field, and `tool-codes.ts:635-637` are refusal codes only.
- Project `weedsRemoved`, hours, litres and dollars for the preview, or state them not published.
- Project a named operator skill for the weeder injury band; currently `hoeInjuryRisk` is a raw field value (`field-ops-plan.ts:119`).
- `language.ts:1015-1017` has resistance copy; show it only if the engine persists resistance state (core dependency).
- Working width, tractor requirement and operations are catalog facts (`equipment.json:663-714`).

## Accessibility

- Keyboard: planner fully operable; primary action follows the preview; focus trapped and restored (`action-dialog.tsx:166`).
- Weed stage uses words plus a scale, never colour alone; refusals are short sentences with a next action.
- Units: ac, h, L, hp, m, in/cm; tabular figures.
- Reduced motion removes field animation (`styles/global.css:216-217,263`).
- 360 px: weed-stage strip, field picker and preview stack with no horizontal overflow, 44 px targets, axe clean with the planner open.
- "Weed" accessible name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has a row crop with weeds and knows weeds compete with the crop.
- **Likely misconception:** the weeder can run any field at any time. It needs a row crop, real pressure and seedling-stage weeds; a clean field wastes the pass and oversized weeds cannot be uprooted.
- **First success:** run the guided seedling-stage pass and see pressure fall and the seedbank trend tick down.
- **Teaching order:** stage window → crop safety → clean/oversized refusals → mechanical vs chemical strategy → seedbank.
- **Safe practice:** a rejected pass does not double-weed or double-charge; a marginal stage shows an injury warning before confirm.

## Usability risks

- **Weeding a clean field** - prevention: "below the threshold - save the pass" refusal and next step; recovery: pass skipped, nothing spent.
- **Weeding weeds too large** - prevention: "mow or spray first" refusal with next action; recovery: follow the named step.
- **Trust risk — seedbank trend overstating certainty** - prevention: label historical with current point marked and a text summary; recovery: text states direction and data behind it.
- **Broadcast refusal shown on the wrong row** - prevention: scope refusal text to the selected implement; recovery: button switches to the valid implement.
- **Disabled field with no reason** - prevention: stage/refusal text on the row; recovery: next implement or mow/spray step.
- **Missing pressure read as clean** - prevention: "not surveyed", never zero weeds; recovery: scout before planning.

## Emotional experience and pacing

- **Before:** quiet strategic intent - playing a long game against the seedbank.
- **During:** attentive timing work.
- **After:** satisfaction from weeds down and a trend moving the right way.
- **Peak and ending:** the seedbank trend ticking down is the peak; the next-pass schedule is the ending. Remove the frustration of a wasted pass.

## Juice and feedback moments

- **Weeding pass** (level 2): weed clumps vanish and pressure bar falls; reduced motion: instant clear; sound: opt-in tines rustle.
- **Seedbank trend** (level 1): multi-season line adds a point; reduced motion: same; sound: none.
- **Refusal card** (level 1): plain sentence plus next action; reduced motion: same; sound: none.

## Open questions

- Do students think about the seedbank, or does it need a visible consequence each season?
- How should the game compare mechanical weeding with spraying without preaching?
- Is the wide weeder ever the right choice over a row hoe for a small farm, given both are 6.1 m in the catalog?

## Acceptance criteria

- [ ] A student can run a weeding pass and see the weed reduction without reading JSON or a tool name.
- [ ] The weed-stage window is visible before confirming.
- [ ] Non-row, clean and oversized fields each get a plain refusal and a next step.
- [ ] Crop-injury risk is warned when the stage is marginal.
- [ ] The seedbank trend is labelled historical with a text summary.
- [ ] Fuel, hours, condition and cash change exactly once; retry does not double-charge.
- [ ] No raw field/machine id appears on the weeding surface.
- [ ] The deal is visible before "Weed" and the receipt keeps the settled result.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the clean-field skip.

## Core dependencies (out of scope)

- Weed pressure, seedbank, crop-injury and yield math, fuel burn and weed growth are engine-owned (`application-constraints.ts:846-876`).
- Whether herbicide-resistance state is persisted is engine-dependent (`tool-codes.ts:635-637`); do not claim a resistance change the simulation does not record.
- Working width, tractor requirement and operations come from the catalog (`equipment.json:663-714`).
- Repair quotes, downtime and auction economics are engine numbers.
- A seedbank trend chart needs a new engine projection of history; the UI must not invent one from a single current pressure value.
