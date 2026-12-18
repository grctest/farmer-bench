# Irrigation pivot - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-10-irrigation-pivot.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Water desk still carries a Guided irrigation wizard, a per-field irrigation planner, a pivot-uniformity gauge with clog risk, a winterisation checklist and a burst-pipe banner. Since the previous report the planner rows now name each field's next refusal, source, tariff and service status, and the Water service card publishes the engine's first refusal with its reason; but the planner is still not bound to the pivot's field, never draws the wilting-point / field-capacity / saturation bands, shows no stress relief before Confirm, offers no duration stepper, and the pivot itself has no asset page, no curated winterise or repair action and no AI job view.

## What the prompt asks for

- Water stress legible on the field card and pivot chip: which field is thirsty, how thirsty, and what a pass will cost before committing.
- The 28-day pivot lead treated as a planning decision: order early, watch the install date, plan the season around it.
- Winterisation as a real deadline with a visible countdown and a repairable consequence, plus a burst-pipe recovery card.
- Wilting point, field capacity and saturation taught as three different states; watering a saturated field is waste, not progress.
- Honest economics: water, diesel, engine hours and maintenance versus yield actually recovered.
- A pivot asset page (condition, hours, service, install date, calibration, water-balance chart), a planner dialog, records, and empty/delivery states.
- Repair choices, contractor fallback, and an explicit reinstallation flow to change the pivot's bound field.
- Controller policy and a crew winterisation duty, with every automatic run visible and no hidden spend.
- Accessibility: keyboard path, patterned/labelled bands, reduced motion, units, 360 px stacking, axe-clean dialogs.
- An AI cockpit pivot job view with planned runs, the water-balance ledger, the winterisation deadline, and model decisions with before/after field state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field water-stress readout and pivot chip | partial | partial | no | Stress and soil-water chips (`crop-plan.ts:73-179`), water-gate risk chip (`:389-448`); pivot uniformity gauge (`water-desk.tsx:1623-1635`); no ET-deficit number and no pivot chip on the field card |
| Irrigation planner bound to the pivot's field | partial | partial | no | Guided pass wizard (`water-desk.tsx:599-606`); it lists every field freely (`irrigation-pass-wizard.tsx:556-590`); the machine-to-field link exists only in the equipment dossier (`equipment-desk.tsx:667-682`) |
| Soil-moisture gauge with wilting/FC/saturation bands | partial | partial | no | Numeric soil water / field capacity (`water-desk.tsx:1495-1504`); a min/target gauge exists only on the Field desk (`field-desk.tsx:1233-1256`); no saturation band anywhere |
| Bounded rate and duration, defaulted to the recommendation | partial | partial | no | Depth slider 0-100 mm, step 1, initial 12 (`irrigation-pass-wizard.tsx:123,609-634`); engine orders are mm-based and capped at 100 mm (`field-work.ts:470-488`); no duration stepper and no recommended default |
| Live cost/benefit preview before Confirm | partial | partial | no | Estimated litres, kWh and cost (`irrigation-pass-wizard.tsx:394-425`); machine/right/field gate lines (`:234-258`); no ET-deficit change, stress relief or cash-after |
| Post-run summary and receipt | partial | partial | no | Settled receipt repeats energy, cost and events (`irrigation-pass-wizard.tsx:431-445`); no stress change, no journal link |
| Winterisation countdown, checklist, burst recovery | partial | partial | no | Frost watch, deadline, checklist, burst estimate (`water-desk.tsx:1160-1277`); parsing (`water-plan.ts:420,700`); burst banner offers only a repair-ish action (`water-desk.tsx:525-530,608-624`); no amber-14/red-3 chip and no winterise button |
| Pivot asset page, delivery tracker, shop compare | partial | partial | no | Generic machine detail with delivery window (`equipment-desk.tsx:1578-1608`) and calibration board (`:1656-1748`); shop omits undefined used/lease rows silently (`shop-dialog.tsx:161-174,447-575`); pivot row (`equipment.json:528-553`) |
| Repair, service, calibration of the pivot | partial | partial | no | Calibration board (`equipment-desk.tsx:1656-1748`; `machine-dossier.ts:783-860`); `inspect_pivot` is a raw tool only (`field-work.ts:505-527`); no pivot service path in the Water desk |
| Records: runs, maintenance, winterisation, repair | partial | partial | no | Generic journal/inbox; no pivot log component |
| Irrigation automation with visible policy | partial | partial | no | `automation-plan.ts:709-710` describes the irrigation timer; engine rule (`automation.ts:566-740`); the policy editor is generic |
| AI pivot job view with before/after state | no | no | partial | Generic decision trace (`RunDetail.tsx:668`; `decision-trace-panel.tsx:190-260,348`); no pivot view or before/after field snapshot |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The planner is not pivot-bound. It lets the player pick any field (`irrigation-pass-wizard.tsx:556-590`), while the pivot's installation is a machine field (`equipment-desk.tsx:667-682`); nothing warns that the pass is using a pivot on another field or a well instead.
- No moisture-band teaching in the planner. The Field desk draws soil water against wilting point and field capacity (`field-desk.tsx:1233-1256`), but the planner shows plain numbers (`water-desk.tsx:1495-1504`) and never draws saturation, so the "wet-looking field" mistake is unaddressed.
- No benefit half of the deal. The preview is all cost (`irrigation-pass-wizard.tsx:394-425`); expected ET-deficit change and stress-factor change are never estimated, so the player cannot tell whether a pass pays.
- No duration control. The prompt's rate-and-duration stepper is absent; only a millimetre depth exists (`irrigation-pass-wizard.tsx:609-634`), and the engine's allowed range is not published beside the slider.
- Saturation is caught only after the fact. The engine refuses with `SOIL_SATURATED` (`water-rights.ts:764-778`) and reports `wastedWaterMm` after settlement (`:1910-2026`; receipt `irrigation-pass-wizard.tsx:431-445`); the preview never names runoff or wasted cost.
- Winterisation is a readout, not a task. `winterise_irrigation` is a raw work-order tool (`field-work.ts:493-500`) and `manage_water_ops action:winterise` another (`water-operations.ts:257-271`), but neither is curated in `action-catalog.ts`; the burst banner offers no winterise or next-season hint (`water-desk.tsx:608-624`).
- No pivot asset page. The pivot is a generic machine row; install date, bound field, water-balance chart and pivot log have no home (`equipment-desk.tsx:1578-1608,1656-1748`).
- Shop honesty is inverted. The pivot has no used or lease offer (`equipment.json:542-544`) and the dealer row simply omits those lines (`shop-dialog.tsx:161-174,447-575`) instead of explaining "installed per field only".
- No contractor fallback: the contractor catalog has tillage, planting and drilling services but no irrigation service (`equipment.json:545` is the pivot's own capability list).
- AI cockpit has no pivot job view: the trace lists tool calls and rejection explanations (`decision-trace-panel.tsx:190-260`) but no planned runs, ledger or before/after field state.
- (new) The Water service card prints the raw rejection code and enabling tool (`water-desk.tsx:1614-1621`), e.g. "Next refusal: ... · next step <tool>", which breaks the no-raw-tool-name rule.
- (new) The planner's `Irrigate` button hides its refusal reason in a `title` tooltip (`water-desk.tsx:1516-1538`) rather than showing it in the row.

## Proposed UX

- **Pivot card (Holdings):** pivot name, bound-field chip, uniformity ring, condition, engine hours, service due, calibration, delivery countdown when on order, and two verbs: `Irrigate` and `Winterise`. A small water-balance sparkline closes the card.
- **Field Water card:** "Water deficit 38 mm · stress high" with the pivot chip (`Installed · North 40 · Ready`). It opens the planner; if no pivot is installed it reads "Install an irrigation pivot" with a shop CTA.
- **Irrigation Planner dialog:** the bound field is a locked chip with a "Move pivot" link that starts an explicit reinstall flow. A gauge draws wilting point, field capacity and saturation bands with the current soil water; ET deficit and stage weight sit above it. Rate is a slider bounded by the pivot's published range (min/max/step shown), duration a whole-hour stepper, both defaulting to the recommended refill.
- **Preview footer:** applied mm, diesel litres, engine hours, round cost and cash after, beside the expected stress-relief and ET-deficit change (labelled an estimate). A saturated-soil warning says "The root zone is already full. Most of this water will run off." with the wasted cost. A freeze or closed-window warning replaces Confirm with the next valid step.
- **Winterisation panel:** freeze date, days remaining (amber at 14, red at 3), checklist, lay-up fee against the burst-repair quote it avoids, and one explicit confirm. A missed deadline produces a burst card with the repair quote and a "winterise earlier next season" hint.
- **Pivot asset page:** condition ring, hours, service, install date, bound field, calibration status, the water-balance chart and the pivot log (runs, service, winterisation, repairs).
- **Shop compare card:** price, delivery lead, and explicit "Used: not available - pivots are installed per field" / "Lease: not available" rows with reasons.
- Primary flow: thirsty field -> Water card -> planner -> bands and refill -> rate/duration -> preview -> Confirm -> receipt -> next check or winterise.

## Data and server needs

- Project the pivot machine's `installedFieldId`, `leadTimeDays`, `availableDay`, calibration and uniformity into the Water desk (the dossier already reads them from `MachineView`).
- Publish ET deficit, stress factor, wilting point, field capacity and saturation together in the field water service or water budget; `soilWaterMm`, `fieldCapacityMm`, `wiltingPointMm` exist (`observe.ts:1322-1342`), saturation is the missing band.
- Surface `waterBudget.irrigation.last.wastedWaterMm` in the pre-pass check, not only the receipt (`observe.ts:1327`).
- Add curated actions for `winterise_irrigation` and the burst repair (or the `manage_water_ops` verbs) to `action-catalog.ts`, with the field pre-bound.
- Return the saturation refusal as a structured next step ("wait N days" or "check another field") rather than a bare code.
- Add a pivot-specific shop row state with explicit used/lease unavailability reasons.
- For the AI cockpit, tag pivot steps in the transcript and expose before/after field moisture and stress; a burst caused by a skipped winterisation needs a marker on the model's step.

## Accessibility

- Keyboard: Water card -> planner; focus lands on the rate slider, arrows adjust, Enter opens the preview, Confirm is a separate button; Escape closes to the field card with focus on Water.
- Bands use labels and patterns as well as colour; the saturation warning pairs an icon with text; the gauge's accessible name reads "42% of field capacity".
- Reduced motion stops the sprinkler arc and chart tweening; the numbers still settle (`global.css:216-236`).
- Units always shown (mm, %, h, L, $); deltas are signed and explained in words.
- At 360 px the planner and water-balance chart stack in one column; 44 px targets on the slider thumb and Confirm; axe clean with the planner and burst card open.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card, knows a crop can be short of water, and understands that a pivot is bound to one field.
- **Likely misconception:** a wet-looking field is watered enough, or more water is always better. The three bands plus the runoff warning separate wilting point, field capacity and saturation.
- **First success:** water one stressed field with the one-slider guided pass and watch the moisture bar and stress colour improve.
- **Teaching order:** Water card and deficit -> bands -> rate and duration -> cost versus relief -> winterisation -> calibration and repair.
- **Safe practice:** a rejected or cancelled run never changes field water or mints yield; the contractor fallback (if added) waters the field without pivot hours.

## Usability risks

- **Irrigating a saturated field** - prevention: the gauge shows the saturation band and the preview names runoff and wasted cost; recovery: "Wait N days" with another field suggested.
- **Missing the winterisation deadline** - prevention: the banner holds a fixed slot from 14 days, amber then red; recovery: the burst card carries a repair quote and a next-season hint.
- **Assuming the pivot can water any field** - prevention: the planner shows the bound field chip only; recovery: changing it is an explicit reinstallation flow.
- **Reading the preview as the final bill** - prevention: every preview line is labelled an estimate and the ledger line is signed; recovery: the pivot log reconciles each pass.
- **A missing moisture reading drawn as a dry field** - prevention: "moisture not measured" with the refill recommendation withheld; recovery: check another field or wait for the next reading.
- **A planner that traps on mobile** - prevention: Escape and a visible close both return to the field card with focus restored; recovery: cancelling never charges diesel or changes field water.

## Emotional experience and pacing

- **Before:** stewardship and mild worry as the deficit crosses the threshold.
- **During:** calm precision adjusting rate and duration against the bands.
- **After:** quiet pride as stress improves; honesty when the pass was mostly runoff.
- **Peak and ending:** the moisture bar moving after the run is the peak; the ledger line and journal entry are the ending. Remove the dread of a silent freeze loss.

## Juice and feedback moments

- **Run completes** (level 2): the moisture bar fills toward field capacity and the sprinkler arc sweeps once; reduced motion: bar updates without the arc; sound: water hiss, opt-in.
- **Winterisation confirmed** (level 2): the pivot folds into a stored icon and the deadline chip clears; reduced motion: instant state; sound: valve close, opt-in.
- **Saturated-soil warning** (level 1): the saturation band highlights with the wasted cost; reduced motion: same; sound: none.
- **Freeze countdown** (level 1): the chip turns amber then red as days run out; reduced motion: static text; sound: none.

## Open questions

- At what ET deficit does a pass actually pay, and is the threshold honest in the Water card?
- Do students understand field capacity without a tooltip, or does the band need a short lesson?
- Is the winterisation deadline memorable enough as a seasonal duty, or should it appear on the Today checklist every day in the last week?

## Acceptance criteria

- [ ] A student can water a stressed field without reading JSON or a tool name.
- [ ] Every expensive or irreversible action (buy, winterise, repair, sell) has a preview and a confirmation.
- [ ] The result appears in the journal/inbox and can be inspected in the pivot log.
- [ ] Used and lease are shown as unavailable with a reason, not as zero-cost choices.
- [ ] A saturated field is refused in plain language with a next step.
- [ ] The winterisation deadline is visible 14 days ahead; missing it produces a visible repair task.
- [ ] Water applied appears in field moisture and in the ledger exactly once.
- [ ] A pivot on field A cannot silently water field B; changing the bound field is an explicit reinstall flow.
- [ ] No raw tool name, JSON or field id appears in the planner; the field is a labelled chip.
- [ ] Rate and duration are bounded, unit-labelled and defaulted to the recommended refill.
- [ ] Applied mm, diesel, hours, round cost and cash after sit beside the expected stress relief before Confirm, with estimates labelled.
- [ ] An unmeasured moisture reading is never drawn as a dry field, and a test names that behaviour.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean with the planner and burst-pipe card open.

## Core dependencies (out of scope)

- The exact ET model, water-stress yield response, field-capacity arithmetic, burst-pipe probability, lay-up fee, diesel pricing and auction noise are engine-owned; the UX surfaces their outcomes.
- Whether the pump consumes fuel from a buffer, and any yard-tank reserve behaviour, must come from the engine; the UI must not invent a fuel gauge.
- If irrigation calibration or a cold-start penalty is not live in a build, hide the control rather than show a dead dial.
- Auction commission, transport fees and depreciation floors are engine economics; the UI displays the final numbers.
