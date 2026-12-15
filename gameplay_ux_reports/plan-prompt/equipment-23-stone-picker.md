# Stone picker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-23-stone-picker.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the stone survey is already a real planner row with a load-vs-tolerance meter, a pick/skip verdict and the 3 ac/h hours estimate, and the engine books a pick with its trample and wet-ground consequences, but the action dialog shows none of that, the below-ceiling "plan anyway" path is refused by the engine, and no pass is traceable afterwards.

## What the prompt asks for

- Make stone load visible: field stone class, crop tolerance ceiling and a before/after meter.
- Teach that picking is selective - it pays above the ceiling and wastes a slow pass below it.
- Make 3 ac/h felt, so field choice matters.
- Link stone removal to the consequence that is actually modeled (dockage), without promising a quality effect the engine does not consume.
- Keep picker wear, service, breakdown, repair and lay-up on one asset page.
- Guided "Stone load high" card, a Stone Picking Planner with the survey, a below-ceiling refusal card and a harvest dockage note.
- Manual: picker in the roster; `stone_pick` form; repair and lay-up; field stone panel.
- AI cockpit: a picking job view with field choice, acres, hours, stone removed and the dockage outcome.
- Before-commit preview of acres, hours, diesel, cost, stone removed and expected dockage improvement.
- After-commit: stone meter falls, harvest forecast improves, the log records the pass.
- Honest slow-pass notice and schedule impact.
- Failure recovery: power, operator, wet/frozen ground, grounded picker, retry without double pick or double charge.
- Accessibility: keyboard planner, map table alternative, icon+text warnings, reduced motion, units, 360 px, axe clean, verdict as text.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Picker purchasable with price, hp, width, throughput | partial | partial | no | Catalog 75 hp, 2.4 m, 3 ac/h (`equipment.json:609-635`); dealer rows show hp and width but not ac/h (`shop-dialog.tsx:265-275`) |
| Attach picker to a tractor | partial | partial | no | Implement configure flow (`equipment-desk.tsx:2060-2140`) |
| `stone_pick` action with field, machine, operator | yes | yes | no | "Pick stones" over `start_work_order` (`action-catalog.ts:176-185`) |
| Stone survey with load and tolerance meter | yes | no | no | `stoneSurvey` reads `stoneLoad`/`stoneCeiling` (`field-ops-plan.ts:35-79`); meter and verdict (`field-pass-planner.tsx:53-114`) |
| Crop tolerance ceiling | yes | no | no | Projected from the stand's crop (`observe-views.ts:3495`; `soil-grading.ts:370`) |
| 3 ac/h and hours estimate | yes | no | no | Hard-coded published capacity (`field-ops-plan.ts:4,52-55`); shown as `{hours} h · 3 ac/h` (`field-pass-planner.tsx:79-83`) |
| Before/after stone load | yes | no | no | `stoneAfterPick` and post-pick bruise risk (`observe-views.ts:3493-3503`; `field-pass-planner.tsx:95-102`) |
| Below-tolerance verdict | yes | no | no | "Below tolerance ... skip" (`field-ops-plan.ts:62-65`) |
| Below-tolerance pass refused by the engine | partial | partial | no | `BELOW_STONE_CEILING` before the order is committed (`registry-work-orders.ts:516-526`) |
| "No stone survey" state | partial | no | no | Headline says no survey (`field-ops-plan.ts:57`) but the row still offers "Plan pass anyway" (`field-pass-planner.tsx:104-110`) |
| Trample and wet-ground consequences | no | no | no | Young stand loses 3% yield potential; wet/frozen adds compaction (`crop-operations.ts:2029-2065`) |
| Poor-condition result explained | partial | partial | no | Engine notice `STONE_PICK_POOR_CONDITION` (`crop-operations.ts:2066-2093`) appears in the inbox, not the receipt |
| Dockage outcome | no | no | no | Harvest dockage from stones (`crop-completion-harvest.ts:916-932`); no UI link |
| Preview deal (acres, hours, litres, dollars, stone, dockage) | no | no | no | Generic dry run (`action-dialog.tsx:427-530`) |
| Wet/frozen warning on the form | no | no | no | Moisture and trafficability live on the environment board (`field-desk.tsx:1204-1317`); the form does not read them |
| Picking log by field | no | no | no | Work orders grouped by status only (`work-orders-desk.tsx:90-140`) |
| Retry guard | partial | no | no | One settlement per order; no UI retry state |
| AI picking job view | no | no | no | Generic trace (`decision-trace-panel.tsx:163-230`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The survey lives only in the crop desk's "Stone and weed pass planner" card (`crop-desk.tsx:2042`); the `Pick stones` dialog itself shows only field, machine and operator, with no load, ceiling, hours or verdict.
- The row names the field by raw id in mono (`field-pass-planner.tsx:63`), so the picker is chosen by code rather than by name and crop.
- "Plan pass anyway" invites an action the engine refuses - below the ceiling (`registry-work-orders.ts:516-526`) and, worse, on a field with no survey where the load is treated as zero. The UI promises agency the engine denies.
- The prompt's below-ceiling model ("warn, not block; the result is honestly small") disagrees with the engine's hard refusal; the report should not ask for a forced pass unless the engine changes.
- The 3 ac/h time cost is not repeated in the dialog, the queue or the shop; it appears only in the planner chip.
- No dockage forecast. The engine prices stone bruise dockage at harvest (`crop-completion-harvest.ts:916-932`) and the planner even publishes post-pick bruise risk, but neither is connected to a harvest estimate.
- The trample penalty on a young stand and the wet/frozen compaction are invisible before the pass; the player meets them as an inbox notice.
- No receipt: the settled acres, hours, fuel and before/after stone load are not kept.
- No stone-picking log, so a mistimed or wasted pass cannot be reviewed.
- No AI view of the pass or its harvest consequence.

## Proposed UX

- **Stone load card** (Guided, field-scoped, before potato planting or harvest): "Stone load high - above the potato tolerance" with the load/ceiling meter, `3 ac/h · 14 h for this field`, and one primary `Plan stone pass`; a `Skip` that records the decision.
- **Stone Picking Planner sheet**:
  - Field header: name, crop with its ceiling, acres, load meter with `load / tolerance`, and the verdict sentence ("Above tolerance: picking pays").
  - Time strip pinned above the primary button: `3 ac/h - 14 h`, the window end, and what else slips in the queue.
  - Depth/screen controls only if the engine exposes them; otherwise a line "No settings - the picker runs at its fixed depth".
  - Preview block: acres, hours, litres, dollars, stone removed (load before -> after), bruise-risk before -> after labelled estimate, and the dockage note only if the dockage link is modeled.
- **Below-ceiling state**: instead of a live "Plan pass anyway", show "The crop can tolerate this stone load - the engine will not book this pass" with `Pick another field`; if the engine later allows a forced pass, restore the honest small-result wording.
- **No-survey state**: "No stone survey - survey this field first" with a `Survey` action, never an implied clean field and never a pick button.
- **Wet/frozen note** on the form when saturation or frost is present: "Wet ground compacts under the picker - the stone class is removed but the soil is penalised" with the moisture value.
- **Young-stand note** when the crop is planted/emergence/vegetative: "Driving over this stand costs about 3% yield potential".
- **Receipt stage**: settled acres, hours, fuel, cost, stone load before -> after, bruise risk before -> after, and the trample/compaction flags; `Pick another field` and `Done`.
- **Stone log** in Records: field, day, load before/after, hours, fuel, dockage outcome.
- Primary flow: stone alert -> planner -> verdict and hours -> preview -> Pick stones -> receipt -> harvest dockage check.

## Data and server needs

- The survey fields already exist (`stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick`, `stoneBruiseRiskAfterPickPct`, `observe-views.ts:3488-3503`); add expected dockage or a labelled "dockage not modeled for this crop" flag, and the trafficability verdict.
- Return the below-ceiling and no-survey cases as structured dry-run data (code, load, ceiling) so the dialog can disable with a reason instead of accepting then rejecting.
- Project the picker's catalog `acres_per_hour` (3) and working width into the action and the shop card.
- Project the trample/compaction preview from the same inputs the completion path reads (`crop-operations.ts:2029-2065`).
- Project a stone-pass history slice (field, day, acres, hours, fuel, load before/after, dockage) for the log.
- For the AI cockpit, tag stone passes with field choice, acres, hours, stone removed and the dockage outcome.

## Accessibility

- The planner is fully keyboard operable; the primary `Pick stones` action follows the preview in DOM order.
- The stone meter is a labelled `meter` with `aria-valuetext` ("load 3 against a tolerance of 1"), already the pattern in `field-pass-planner.tsx:36-48`; the verdict is text.
- Warning states use icon + text, never colour alone.
- Reduced motion removes map animation; values remain.
- Units are shown (ac, ac/h, h, L, hp, m, t); money uses separators.
- At 360 px the survey card, tolerance line and preview stack without horizontal overflow, targets are 44 px, and axe is clean with the planner open.
- The survey verdict is exposed as text and the button label matches its visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a stony field is hard on root crops and that harvest can dock for stones.
- **Likely misconception:** picking stones always pays. Below the crop's tolerance ceiling the pass costs hours and tramples the stand, so the verdict must lead the decision.
- **First success:** pick a field clearly above tolerance and see the harvest dockage forecast improve.
- **Teaching order:** the survey and tolerance ceiling -> the slow-pass time cost -> the dockage link -> field selection.
- **Safe practice:** a below-ceiling field is refused with the reason and no cost; a rejected pass does not double-pick or double-charge.

## Usability risks

- **Picking a below-ceiling field** - prevention: the verdict plus the true engine refusal, not a dead button that fails after submit; recovery: the dialog points to another field.
- **Underestimating the time cost** - prevention: the hours estimate pinned above the button with what else slips; recovery: the queue shows the schedule impact.
- **Expecting a quality gain the engine does not model** - prevention: the dockage link is the only promise, and an unmodeled effect says so; recovery: the harvest report is the truth.
- **Trusting a field with no survey as clean** - prevention: "No stone survey" with a survey action; recovery: survey before planning.
- **A field greyed out with no reason** - prevention: disabled rows say "no survey", "too wet", "no picker"; recovery: the row names the fix.
- **Reading the bruise-risk estimate as guaranteed** - prevention: estimate label beside the settled post-pass log; recovery: the harvest report reconciles it.
- **The hours estimate hidden below the fold at 360 px** - prevention: the slow-pass strip stays pinned above the primary button without horizontal overflow.

## Emotional experience and pacing

- **Before:** patient assessment - is this ground worth the hours?
- **During:** slow, physical, attentive work.
- **After:** satisfaction from a cleaner field and a better grade forecast.
- **Peak and ending:** the stone meter falling is the peak; the harvest dockage note is the ending. Remove the waste of a long pass that did not pay.

## Juice and feedback moments

- **Stone load falls** (level 2): the field stone meter drops and the dockage forecast ticks down; reduced motion: final values; sound: stone rattle, opt-in.
- **Survey verdict** (level 1): the tolerance line and verdict text settle; reduced motion: same; sound: none.
- **Slow-pass notice** (level 1): the hours chip expands with the window end; reduced motion: same; sound: none.
- **Below-ceiling refusal** (level 1): the skip explanation appears with the cost comparison; reduced motion: same; sound: none.

## Open questions

- Is 3 ac/h slow enough to make field choice meaningful, or just tedious?
- Do students connect stone picking to harvest dockage without a hint?
- Should the engine ever allow a forced below-ceiling pass, or is the refusal the better lesson?

## Acceptance criteria

- [ ] A student can decide whether to pick a field and run the pass without reading JSON or a tool name.
- [ ] The stone load and crop tolerance are shown as a comparable meter.
- [ ] A below-ceiling field is refused with the reason and no cost; if the engine ever allows a forced pass, the result is honestly small.
- [ ] The 3 ac/h time cost is prominent before confirming.
- [ ] The harvest consequence that is actually modeled is visible after the pass.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] The picking log persists and is inspectable.
- [ ] Retrying a rejected pass does not double-charge or double-pick.
- [ ] No raw tool name, JSON or id appears on the picking surface; the field is chosen by name with its survey verdict.
- [ ] "No stone survey" is shown instead of an implied clean field or a pick button.
- [ ] The deal (acres, hours, litres, dollars, stone removed, expected dockage gain) is visible before Pick stones, and the receipt keeps the settled before/after.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the dockage-only promise (no quality claim the engine does not model).

## Core dependencies (out of scope)

- The exact stone load, crop tolerance, dockage and fuel math are engine-owned.
- Today stone removal is consumed by harvest dockage; a potato bruise/blight-quality effect should appear only if the engine consumes persisted stone state. Do not promise a quality change the simulation does not model.
- The below-ceiling gate is a hard engine refusal (`registry-work-orders.ts:516-526`); the UI cannot offer a forced pass unless that rule changes.
- Working width, tractor requirement and throughput come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
