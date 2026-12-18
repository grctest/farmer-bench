# Stone picker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-23-stone-picker.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and the best-supported of the specialist implements. A guided `stone-pick` chore exists (`action-catalog.ts:180-189`), and the Field Pass Planner renders a real stone survey with a load-vs-tolerance meter, a pick/skip/no-survey verdict, the 3 ac/h time cost, a "Plan pass anyway" option and an after-pass stone/bruise readout (`field-pass-planner.tsx:55-116`, `field-ops-plan.ts:36-80`). The gap is the promised economic preview: no acres/hours/diesel/dollars/dockage block appears before commit, and the survey row already shows a bruise-risk figure even though the prompt says the only modelled consequence is dockage.

## What the prompt asks for

- Guided Farm: "Stone load high" card, Stone Picking Planner with a stone survey, below-ceiling refusal card and a harvest dockage note.
- Manual: picker in the machinery roster, `stone_pick` work-order form, repair/lay-up forms and the field stone panel.
- AI cockpit: picking job view with field choice, acres, hours, stone removed and dockage outcome.
- Stone survey card: small field map shaded by stone load, the crop ceiling line and a plain verdict ("Above tolerance: picking pays" / "Below tolerance: skip").
- Slow-pass notice "At 3 ac/h this field takes 14 h - plan around the window" with the window end.
- Pre-commit preview: acres, hours, diesel, cost, stone removed and expected dockage improvement, plus the below-ceiling warning.
- Below-ceiling fields are warned but can be forced, with an honestly small result; no survey shows "no stone survey", never an implied clean field.
- Picker asset page with condition, hours, service due and attached tractor; shop compare new/used/lease, 75 hp, 2.4 m, 3 ac/h.
- Persisted picking log with before/after stone load and harvest dockage; retry never double-picks or double-charges.

## Current UX support

Legend: `yes` = whole requirement visible and operable; `partial` = visible but buried, static or generic; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Guided "Pick stones" chore | yes | yes | no | `action-catalog.ts:180-189` `stone-pick` → `start_work_order` |
| Stone survey card with verdict + ceiling line | yes | partial | no | `game/field-ops-plan.ts:36-80`; `field-pass-planner.tsx:55-116` `<meter>` |
| No-survey honesty | yes | yes | no | `field-ops-plan.ts:57-58`; `field-pass-planner.tsx:76-80` "no survey" |
| 3 ac/h slow-pass hours | yes | yes | no | `field-ops-plan.ts:5,53-56`; `field-pass-planner.tsx:81-85` |
| Below-ceiling warn but allow force | yes | partial | no | `field-pass-planner.tsx:105-113` "Plan pass anyway"; `language.ts:453-454` |
| Pre-commit cost preview (fuel/hours/$ /dockage) | no | partial | no | Survey row has hours only; generic preview `action-dialog.tsx:506-541` |
| Stone removed / before-after meter | partial | partial | no | `field-pass-planner.tsx:97-103` after-pass stone + bruiseRisk |
| Dockage consequence after pass | no | partial | no | No dockage field in `field-ops-plan.ts:9-20`; engine gate `registry-work-orders.ts:959` |
| Bruise-risk claim discipline | partial | partial | no | `field-ops-plan.ts:49-52,73` publishes `stoneBruiseRiskAfterPickPct` from field data |
| Shop card: three prices, 75 hp, 2.4 m, 3 ac/h | partial | yes | no | `shop-dialog.tsx:139-179`; `equipment.json:609-634` |
| Asset page: condition/hours/service/attachment | yes | yes | partial | `equipment-desk.tsx:1419-1483,1610-1654`; `machine-dossier.ts:223` |
| Repair / lay-up / winter | yes | yes | no | `equipment-desk.tsx:1077-1119,1750-1783` |
| Picking log inspectable | partial | partial | partial | `journal-panel.tsx`; no stone-specific log |
| No raw ids on picking surface | partial | partial | partial | `field-pass-planner.tsx:65` raw field id; `machine-care-wizard.tsx:116` raw machine id |
| AI trace of pass and dockage | no | no | partial | `decision-trace-panel.tsx:48-57,115-190` |

## Gaps

- The survey row has no cost block. `field-pass-planner.tsx:81-103` shows hours and stone/bruise readouts but not diesel, dollars, acres or a dockage-gain estimate; the dialog preview (`action-dialog.tsx:506-541`) only says which sections would change.
- Dockage — the one consequence the prompt says is modelled — has no projected field. `StoneSurvey` (`field-ops-plan.ts:9-20`) carries `stoneAfterPick` and `bruiseRiskAfterPickPct`, not dockage; the engine gate `BELOW_STONE_CEILING` (`registry-work-orders.ts:959`) is a refusal, not a numeric forecast.
- The UI already shows a bruise-risk figure after the pass (`field-pass-planner.tsx:100-103`, from published `stoneBruiseRiskAfterPickPct`). This may be appropriate, but the prompt's "do not promise a quality change the engine does not model" must be reconciled: either the engine persists bruise risk as a settled outcome, or the figure should be labelled an estimate/withheld.
- The below-ceiling headline says the pass "costs time and tramples the stand" (`field-ops-plan.ts:65`) but gives no cost comparison in dollars, so the "costs more than it saves" judgment cannot be made.
- The "Plan pass anyway" button (`field-pass-planner.tsx:111`) has no preview of the honestly small result, and no receipt stage specific to stone picking (`action-dialog.tsx:1043-1134` is generic).
- Raw field and machine ids remain on the surface (`field-pass-planner.tsx:65`, `machine-care-wizard.tsx:116`, `machine-plan.ts:49`).

## Proposed UX

- **Stone Picking Planner:** reuse the `FieldPassPlanner` (`field-pass-planner.tsx:203-230`) and make each survey row expand into a preview: acres, hours at 3 ac/h, litres, dollars, stone load before → after and expected dockage gain, with the verdict pinned above the primary button at 360 px.
- **Survey map alternative:** keep the `<meter>` (`field-pass-planner.tsx:38-50`) with numeric `aria-valuetext`; add a table alternative for the shaded map the prompt describes, with the crop ceiling as a labelled row.
- **Verdict + force:** "Above tolerance: picking pays" / "Below tolerance: skip - the pass costs more than it saves"; keep "Plan pass anyway" but attach an "expected result is small" note and an in-dialog receipt with settled before/after stone load and dockage forecast.
- **Honesty on quality:** show `stoneBruiseRiskAfterPickPct` only if the engine records it as a settled post-pass value; otherwise label it "bruise risk (estimate)" and keep dockage as the only promised consequence.
- **Asset page and shop:** reuse the equipment-desk dossier (`equipment-desk.tsx:1419-1900`) for wear/service/lay-up, and the shop compare table (`shop-dialog.tsx:455-541`) with `3 ac/h` added from `DealerMachineView.acresPerHour` (`protocol.ts:3379`).
- **Manual / AI cockpit:** Manual keeps `operation: stone_pick` bound in the schema form with labelled inputs; the AI cockpit shows each pass and the harvest consequence as level-0 tool chips (`decision-trace-panel.tsx`).

## Data and server needs

- Project a dockage-gain estimate on the field/stone observation so the preview and receipt can show the only consequence the prompt allows; `StoneSurvey` (`field-ops-plan.ts:9-20`) has no such field today.
- Clarify whether `stoneBruiseRiskAfterPickPct` (`field-ops-plan.ts:49-52`) is a settled engine outcome or an estimate; label accordingly.
- Project litres, dollars and acres for the pass, or state them not published rather than reconstructing from the flat `3 ac/h` constant.
- Engine gate `BELOW_STONE_CEILING` (`registry-work-orders.ts:959`) already enforces refusal; the UI needs the refusal's numeric context, not a new gate.
- Working width, tractor requirement and throughput are catalog facts (`equipment.json:609-634`).

## Accessibility

- Keyboard: planner fully operable, primary action follows the preview; focus trapped and restored (`action-dialog.tsx:166`).
- Survey verdict exposed as text; `<meter aria-valuetext>` gives load against ceiling (`field-pass-planner.tsx:38-50`).
- Units: ac, ac/h, h, L, hp, m, t; money with separators and tabular figures.
- Warning states use icon + text; reduced motion removes map animation (`styles/global.css:216-217,263`).
- 360 px: survey card, tolerance meter and preview stack with no horizontal overflow, 44 px targets, axe clean with the planner open.
- "Pick stones" accessible name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows a stony field is hard on root crops and that harvest can dock for stones.
- **Likely misconception:** picking always pays. Below the crop ceiling a 3 ac/h pass costs more than it saves, so the survey verdict must lead the decision.
- **First success:** pick a field clearly above tolerance and see the harvest dockage forecast improve.
- **Teaching order:** survey and ceiling → slow-pass time cost → dockage link → field selection.
- **Safe practice:** a below-ceiling field warns but can be forced with an honestly small result; a rejected pass does not double-pick or double-charge.

## Usability risks

- **Picking a below-ceiling field** - prevention: verdict plus a dollar cost comparison; recovery: forced pass reports an honestly small result.
- **Underestimating time** - prevention: 3 ac/h hours estimate pinned above the button; recovery: plan queue shows schedule impact.
- **Trust risk — quality gain the engine does not model** - prevention: dockage is the only promise; bruise-risk figure labelled estimate or withheld; recovery: harvest report is the truth.
- **No survey read as clean** - prevention: "no survey" verdict (`field-ops-plan.ts:57-58`); recovery: survey before planning.
- **Disabled field with no reason** - prevention: verdict text on the row; recovery: survey or wait action.
- **Dockage gain read as guaranteed** - prevention: label estimate beside the settled post-pass log; recovery: harvest report reconciles.

## Emotional experience and pacing

- **Before:** patient assessment - is this ground worth the hours?
- **During:** slow, physical, attentive work.
- **After:** satisfaction of a cleaner field and a better grade forecast.
- **Peak and ending:** the stone meter falling is the peak; the harvest dockage note is the ending. Remove the waste of a long pass that did not pay.

## Juice and feedback moments

- **Stone load falls** (level 2): meter drops and dockage forecast ticks down; reduced motion: final values; sound: opt-in stone rattle.
- **Survey verdict** (level 1): tolerance line and verdict text settle; reduced motion: same; sound: none.
- **Slow-pass notice** (level 1): hours chip expands with the window end; reduced motion: same; sound: none.
- **Below-ceiling refusal** (level 1): skip recommendation with cost comparison; reduced motion: same; sound: none.

## Open questions

- Is 3 ac/h slow enough to make field choice meaningful, or merely tedious?
- Do students connect stone picking to harvest dockage without a hint?
- Is the published post-pass bruise risk a settled engine outcome or an estimate that must be relabelled?

## Acceptance criteria

- [ ] A student can decide whether to pick a field and run the pass without reading JSON or a tool name.
- [ ] Stone load and crop tolerance are shown as a comparable meter with text values.
- [ ] A below-ceiling field is warned, can be forced, and reports an honestly small result.
- [ ] The 3 ac/h hours estimate is prominent before "Pick stones".
- [ ] The modelled harvest consequence (dockage) is visible after the pass.
- [ ] "No stone survey" is shown instead of an implied clean field.
- [ ] Fuel, hours, condition and cash change exactly once; retry does not double-charge.
- [ ] No raw field/machine id appears on the picking surface.
- [ ] The deal is visible before commit and the receipt keeps the settled before/after.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the dockage-only promise.

## Core dependencies (out of scope)

- Stone load, crop tolerance, dockage and fuel math are engine-owned.
- Whether a potato bruise/blight-quality effect is consumed is engine-dependent: `field-ops-plan.ts:49-52` already reads a published bruise-risk-after-pick, so the UI must show exactly what the engine settles, not invent a claim.
- Below-ceiling refusal depends on a defined stone load (`registry-work-orders.ts:959`); without data the UI says "no survey".
- Working width, tractor requirement and throughput come from the catalog (`equipment.json:609-634`); repair quotes and auction economics are engine numbers.
