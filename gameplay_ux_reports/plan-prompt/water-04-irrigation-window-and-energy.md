# Irrigation window, stage weights and energy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-04-irrigation-window-and-energy.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The daily irrigation decision is well grounded in projections: `irrigationPlanner` sorts fields by stage weight then driest-first (`src/_astro/src/game/water-plan.ts:1098-1184`), the desk renders a planner table with a `×N peak` stage-weight badge, soil water, stress, source and tariff (`src/_astro/src/components/game/water-desk.tsx:1470-1545`), and the pass wizard previews litres, kWh and cents from a depth input (`src/_astro/src/game/water-plan.ts:297-332`; `irrigation-pass-wizard.tsx:394-424`). Stage weight and in-peak advice are read from published `irrigationWindowAdvice` (`water-plan.ts:369-404`). But the plan's "days left in the window" counter is explicitly absent — `irrigationPlanner` documents that the engine does not publish it (`water-plan.ts:1100-1102`) — there is no source comparison card with today's cents and reliability, no dedicated sensor-advice card in the planner, and the source selector is not exposed as a two-option Well/River choice in the wizard (source is inferred from the field's service). The "before the bill" decision exists; the "which source today" decision does not.

## What the prompt asks for

- Turn irrigation into a readable daily loop: need, window, stage weight, source, cost, outcome.
- Make crop stage legible: flowering deserves a pass far more than emergence, and the game says so.
- Show the energy bill per source before commitment, post it once after.
- Warn when the window is closing, soil is too wet, the pivot is uneven, or sensor advice is uncertain.
- Teach that advice is advice: sensor guidance is noisy, so the player should check the field.
- Guided Farm Irrigation card, planner strip, field water chips, suggestion cards, journal and inbox.
- Manual `More Tools → Water/Crops` tools, field detail with soil water, stage and uniformity.
- AI cockpit irrigation-planner job view showing each decision, stage weight and cost it saw, and the result.
- Amount slider bounded by deliverable mm with a stage marker; source select carrying cents and reliability; defaults that make Review reachable without typing.
- Deal line on the confirm button; in-dialog receipt with mm, litres, kWh, cents, stage weight and soil water after.
- Accessibility: keyboard planner/dialog path, text labels for weight and confidence, units, reduced motion, tooltips, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = end to end; **partial** = a projection or form exists but the decision-critical piece is missing; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Planner with stage weight and soil water per field | partial | yes | partial | Planner rows with `stageWeight`, `soilWaterPct`, `stressPct`, sorted by weight (`water-plan.ts:1078-1184`; `water-desk.tsx:1470-1504`) |
| Stage-weight badge with multiplier and peak flag | partial | yes | no | `×{stageWeight}` + "peak" badge (`water-desk.tsx:1481-1493`); advice fields (`water-plan.ts:369-404`) |
| Days-left in window | no | no | no | Explicitly not published; "absent rather than guessed" (`water-plan.ts:1100-1102`) |
| Energy cost in cents before commitment | partial | yes | partial | Estimate litres/kWh/cents labelled `estimate` (`irrigation-pass-wizard.tsx:400-423`; `water-plan.ts:297-332`) |
| Source comparison (cents + reliability per option) | no | partial | no | Water service shows one source, tariff, reliability (`water-desk.tsx:1582-1606`); no two-option select |
| Deliverable-mm bounded amount with stage marker | partial | partial | no | Depth number input 1-12 default (`irrigation-pass-wizard.tsx:608-630`); no stage marker on track |
| Pivot uniformity warning below 85% | partial | yes | no | Uniformity gauge with 85% tone (`water-desk.tsx:1623-1635`); no service action in the card |
| Sensor advice with confidence chip | partial | partial | no | `sensorConfidence` projects confidence (`water-plan.ts:836-897`); not surfaced in the planner |
| Warnings (saturated, wilting, drought, low confidence) | partial | yes | no | Drought gauge and refusal reason in wizard (`irrigation-pass-wizard.tsx:468-495`) |
| Pass ends on in-dialog receipt, announced | partial | partial | no | Settled-receipt block with last pass/wasted mm (`irrigation-pass-wizard.tsx:429-467`); generic receipt stage (`game-flows.tsx:216,295`) |
| Power bill posted once with journal/inbox line | partial | partial | no | Settled cost shown from `irrigationSettlement` (`water-plan.ts:252-280`); no per-pass journal receipt at the desk |
| Suggestion card "field X is flowering — irrigate today" | partial | no | no | Generic inference hints (`suggestions-panel.tsx:29-49`); no stage-specific irrigation suggestion |
| AI job view with stage weight and cents used | no | no | no | Decision trace groups tool calls (`decision-trace-panel.tsx:230-232`) but no irrigation-specific job view |

## Gaps

- **No window countdown.** `irrigationPlanner` deliberately omits days-left because the engine does not publish it (`water-plan.ts:1098-1102`). The planner therefore cannot say "2 days left" or warn that the window is closing, so the prompt's central daily urgency is missing.
- **Source is not a player choice.** The wizard infers an active source from the field's service (`irrigation-pass-wizard.tsx:156-161`); there is no Well/River two-option select with today's cents and reliability on each option, so the "is today's water worth today's power bill" comparison cannot be made in the dialog.
- **Amount is a number stepper, not a bounded slider with a stage marker.** Depth defaults to 12 with a plain number input (`irrigation-pass-wizard.tsx:608-630`); `IrrigationEstimateInput` takes arbitrary mm (`water-plan.ts:282-288`), and the deliverable-mm cap and stage-suggested marker are not drawn.
- **Sensor advice is projected but not placed.** `sensorConfidence` (`water-plan.ts:836-897`) reads confidence, last reading and status, but the planner table (`water-desk.tsx:1470-1545`) has no advice/confidence column and the wizard has no "advice, verify in the field" card.
- **Raw codes leak.** The wizard's "Engine gate" line renders `${nextRejectionCode} - ${nextRejectionReason}` (`irrigation-pass-wizard.tsx:375-383`) and the water service card does the same (`water-desk.tsx:1614-1621`); these are internal codes on a player surface.
- **Field ids in mono.** Planner row headers render `row.fieldId` (`water-desk.tsx:1470-1472`), not a human field name.
- **No receipt stage with `Do another field`/`Done`.** The settled block is a static footer (`irrigation-pass-wizard.tsx:429-467`) rather than the shared `ChoreWizard` receipt stage (`game-flows.tsx:295,316`).
- **No per-pass journal line at the desk.** `irrigationSettlement` aggregates a crop year (`water-plan.ts:252-280`) but there is no "pass applied" inbox receipt staged in the dialog.

## Proposed UX

- **Irrigation planner table** (Guided Farm and Manual): one row per field with a human field name, crop + stage, `High/Medium/Low` weight chip showing the multiplier, soil-water bar, a days-left chip (when the server publishes it — otherwise "Not published", never `0`), suggested mm, source, estimated cents and an `Irrigate` button. Disable `Irrigate` with a visible reason when `nextRejectionCode` exists; the current button already uses `title={reason}` (`water-desk.tsx:1527-1531`) — promote that to face text.
- **Stage card** in field detail: "Flowering — water now protects the most yield" with the weight bar, reusing `growth-stage.ts` and `StageWindow` (`water-plan.ts:334-405`).
- **Irrigation dialog** built on `irrigation-pass-wizard.tsx` + `ChoreWizard`: amount slider bounded by deliverable mm with the stage-suggested marker drawn on the track and `mm` beside the value; a two-option source select (Well / River) whose options carry today's cents and reliability; a sensor-advice card with `High/Medium/Low` confidence chip and "advice — verify in the field"; preview block with mm, litres, kWh, cents, stage weight and soil water after.
- **Deal line on confirm:** "Field 2 — flowering — 14 mm — 92 kWh — 1,012¢ — soil 38% after" using `irrigationEstimate` (`water-plan.ts:297-332`), labelled `estimate` until it settles.
- **Receipt stage:** end on mm, litres, kWh, cents, stage weight and soil water after with `Do another field`/`Done`, announced politely; the planner row updates at the same moment. Reuse `SettlementTicket` (`game-flows.tsx:104`) and the shared receipt stage (`:295`).
- **Empty state:** "No irrigation scheduled. Fields with a water right will appear here when they need water." Currently the planner shows an empty table with no such teaching copy.
- **Per mode:** Guided Farm gets the planner, one scripted first pass and a stage-specific suggestion; Manual keeps the water service/zone/pivot detail and the raw tool forms for power users; the AI cockpit shows each pass's stage weight, cents and result with tool labels from `humanizeTool` (`decision-trace-panel.tsx:48-50`), no juice.

## Data and server needs

- Publish `windowDaysLeft`, `suggestedMm` and `deliverableMmLimit` on the field's water budget so the planner can show a countdown and the slider can clamp with a visible reason (currently absent per `water-plan.ts:1100-1102`).
- Publish per-source daily `centsPerMl`, `reliabilityPct`, `flowLpm` and `capacityUsed` as a two-option list on the field budget; `waterSourceOptions` (`water-plan.ts:1043-1077`) is the natural projection home.
- Publish a plain-language `nextRejectionReason` alongside `nextRejectionCode` and stop rendering the code on the player surface (`irrigation-pass-wizard.tsx:380`, `water-desk.tsx:1616`).
- Carry a per-pass receipt (mm, litres, kWh, cents, stage weight, soil water after, day) into the inbox/journal; energy cost posts once and is traceable to that pass.
- Publish sensor advice with a confidence band and a "verify in the field" hint; redact nothing from the player — this is farm data, not model data — but keep AI cockpit tool calls labelled by autonomy.

## Accessibility

- Keyboard path: Tab through planner rows (visible focus), Enter opens the row's dialog, arrows adjust the slider, Escape closes back to the row with focus restored (`use-focus-trap.ts`; `action-dialog.tsx:166,264`).
- Stage weight and confidence use text + icon + bars, never colour alone; all values carry units; the planner has a text summary above the table.
- Reduced motion: numbers update instantly, no sprinkler animation (`global.css:216-218,263-264`); tooltips explain "stage weight", "kWh" and "uniformity" (reuse `glossary.ts`).
- At 360 px the planner collapses to one card per field with no horizontal overflow; `Irrigate` and slider thumb keep 44 px targets; axe-clean with the dialog open; button names match visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows fields need water and a pass costs energy.
- **Likely misconception:** every pass is worth the same. The `×N peak` badge must show flowering above emergence with the multiplier explained (`water-desk.tsx:1481-1493`).
- **First success:** irrigate the flowering field on the suggested day and watch the stress indicator ease.
- **Teaching order:** need and stage → window → source cost → pivot uniformity → sensor caution.
- **Safe practice:** the first guided pass is a fixed low amount at a medium stage; the preview is labelled `estimate` so an early mistake costs little.

## Usability risks

- **Watering a saturated field** - prevention: soil-water bar and saturated warning; recovery: wait or check drainage (the refusal already carries a reason at `irrigation-pass-wizard.tsx:485-495`).
- **Missing the window** - prevention: days-left counter and closing warning (needs server projection); recovery: prioritise the highest stage weight.
- **Trusting sensor advice blindly** - prevention: confidence chip + "verify in the field"; recovery: inspect the field before committing.
- **Sensor advice dressed as settled fact** - prevention: advice card carries confidence and the word "advice", never a plain imperative; recovery: `Inspect pivot` or walk the field.
- **A source option disabled with no visible reason** - prevention: each option states why ("well capacity used", "river below cutoff") and the dialog switches the default to the available source, saying so; recovery: the available source is preselected.
- **Estimate read as settled bill** - prevention: `estimate` state on litres/kWh/cents (`irrigation-pass-wizard.tsx:406-422`); recovery: receipt repeats with a `settled` label and the journal matches.

## Emotional experience and pacing

- **Before:** a calm morning decision. **During:** prioritisation under cost — which field deserves water today.
- **After:** satisfaction when stress eases; honesty when the bill is high.
- **Peak and ending:** the flowering pass that protects yield is the peak; the season energy meter (`water-desk.tsx:1284-1289`) is the ending. Remove paralysis from too many numbers.

## Juice and feedback moments

- **Planner row updates** (level 1): rows re-sort by stage weight with the badge; reduced motion: same; sound: none.
- **Pass applied** (level 2): stress indicator eases, water bar rises, cents post; reduced motion: instant values; sound: water, opt-in.
- **Window closing** (level 1): days-left chip turns amber with a reason; reduced motion: same; sound: none.
- **Pivot serviced** (level 2): uniformity gauge climbs back above 85%; reduced motion: instant; sound: none.

## Open questions

- Do stage weights actually change what students choose, or is the planner suggestion followed blindly?
- Is a cents figure before commitment enough for the energy decision to feel real?
- Should the planner ever recommend *not* irrigating, and how would that read?
- How should a "days left" chip behave when the engine does not publish it — omit, or show a labelled estimate band?

## Acceptance criteria

- [ ] A student can irrigate the most valuable field on the right day without reading JSON or a tool name.
- [ ] Crop stage and its importance are visible before the pass.
- [ ] Energy cost in cents is shown before every pass and posted once after.
- [ ] The source comparison updates when the drought changes.
- [ ] Low pivot uniformity is visible and costs yield.
- [ ] Sensor advice is labelled with confidence and never presented as truth.
- [ ] A failed pass explains the bound limit and the next action with a plain-language reason, not a code.
- [ ] The pass appears in the journal/inbox and can be inspected.
- [ ] No raw tool name, JSON, field id or rejection code appears on a player surface.
- [ ] The amount is bounded by deliverable mm, unit-labelled, defaulted, and clamps with a visible reason.
- [ ] The dialog ends on a receipt stage with settled numbers, announced; the deal line is on the confirm button before commitment.
- [ ] At 360 px the planner and dialog have no horizontal overflow, 44 px targets and axe-clean.
- [ ] A test names that low-confidence sensor advice never reads as certainty and that an out-of-bound amount clamps with a reason.

## Core dependencies (out of scope)

- Stage weights, crop coefficients, ET demand and yield response are engine calibration (`src/farmbench/engine/...`); the UI only displays the published `weight`/`inPeakWindow` (`water-plan.ts:369-404`).
- Source flow, reliability, drought cut and tariffs are catalog/weather values; the UI quotes them.
- Pivot uniformity math and variable-irrigation factors are engine rules; the UI reads the resulting gauge value.
- Sensor noise and advice generation are engine behaviour; the UI only shows confidence. A published days-left and per-source list are required before the UI can promise the window countdown and source comparison.
