# Mechanical weeder - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-25-mechanical-weeder.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the weed planner row and the pest desk already carry the stage band, pressure, refusals, next step, injury warning, seedbank projection and resistance, and the engine has a real tool ladder and timing model, but unsurveyed fields are hidden rather than shown, the injury warning ignores the operator's skill, the weeder's partial efficacy at medium stage is never stated, and a pass is not logged against the seedbank trend.

## What the prompt asks for

- Weed pressure and the seedbank visible, with the long game made felt.
- The timing window taught: weeds small enough to uproot, crop safe, soil dry enough.
- Mechanical versus chemical as a real strategy with a resistance angle.
- Wrong-field refusals that are clear: non-row crop, clean field, weeds too large.
- Weeder wear, service, breakdown, repair and lay-up on one asset page.
- Guided "Weed window" card, Weeding Planner, refusal card and seedbank trend card.
- Manual: weeder in the roster; `weed` form with field, depth, tractor and operator; repair and lay-up; field weed panel.
- AI cockpit: a weeding job view with field choice, stage, acres, fuel, weeds removed and the seedbank trend.
- Before-commit preview: acres, hours, diesel, cost, weeds removed, crop safety, window warning.
- After-commit: pressure falls, the seedbank trend updates, the log records the stage.
- Clean field not silently wasted; oversized weeds refused with "Mow or spray first".
- Crop-injury warning at a marginal stage before confirming.
- Retry without double-weeding or double fuel.
- Accessibility: keyboard planner, stage as words plus scale, refusals as sentences with a next action, reduced motion, units, seedbank text summary, 360 px, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weeder purchasable with price, hp, width | partial | partial | no | Catalog 75 hp, 6.1 m, `weed` capability (`equipment.json:663-689`); dealer rows show hp and width (`shop-dialog.tsx:265-275`) |
| Attach weeder to a tractor | partial | partial | no | Implement configure flow (`equipment-desk.tsx:2060-2140`) |
| `weed` action | yes | yes | no | "Mechanical weed pass" over `start_work_order` (`action-catalog.ts:199-208`) |
| Weed stage and pressure per field | yes | partial | no | Stage band and bounded pressure (`observe-views.ts:3570-3585`); printed in the row (`field-pass-planner.tsx:125-138`) |
| Window band from the stage | partial | no | no | `weedPassPlan` maps stage words to before-window / window / late (`field-ops-plan.ts:127-135`); no visual band |
| Non-row-crop refusal | yes | no | no | "This is a broadcast crop; a row hoe cannot work between rows" (`field-ops-plan.ts:139-141`); the weeder itself is not refused for row crops |
| Clean-field refusal | partial | no | no | Only when `pressure === 0` (`field-ops-plan.ts:142-145`); a clean field with no seedbank has no row at all |
| Oversized-weed refusal and next step | yes | no | no | Late band refusal with terminate/harvest clean-up (`field-ops-plan.ts:145-149`); engine `WEED_TOO_LARGE_FOR_MECHANICAL` (`application-constraints.ts:935-943`) |
| Crop-injury warning | partial | no | no | `hoeInjuryRisk` from crop stage and row spacing only (`observe-views.ts:3569-3576`); warning thresholds (`field-ops-plan.ts:151-156`) |
| Injury includes operator skill | no | no | no | Engine adds a low-skill penalty at settlement (`application-constraints.ts:1060-1090`; `crop-operations.ts:1677-1690`) |
| Tool suitability by stage | no | no | no | Engine ladder: weeder 100% on small, 55% on medium (`application-constraints.ts:945-960`) |
| Seedbank projection and resistance | yes | partial | no | Weed screen table with projection, carryover, resistance and passes (`pest-desk.tsx:1170-1298`); alerts (`observe-alerts.ts:2484-2560`) |
| Unsurveyed field shown as "not surveyed" | no | no | no | Fields without stage/pressure/rowCrop are filtered out (`field-pass-planner.tsx:213-220`) |
| Preview deal (acres, hours, litres, dollars, weeds, safety) | no | no | no | Generic dry run (`action-dialog.tsx:427-530`) |
| Weeding log by field | no | no | no | Work orders grouped by status (`work-orders-desk.tsx:90-140`) |
| Seedbank trend line with this season marked | partial | no | no | Table projection only; no multi-season trend, labelled historical (`pest-desk.tsx:1286-1293`) |
| Retry guard | partial | no | no | Engine settles once per order; no UI retry state |
| AI weeding job view | no | no | no | Generic trace (`decision-trace-panel.tsx:163-230`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The "not surveyed" honesty rule is violated by omission: the planner drops fields with no weed reading (`field-pass-planner.tsx:213-220`), so a silent field looks clean. Stones got the opposite fix (`field-pass-planner.tsx:210-211`); weeds did not.
- The injury warning is computed without the chosen operator's skill (`observe-views.ts:3569-3576`), while the engine penalises a low-skill operator at settlement (`application-constraints.ts:1060-1090`). The preview can promise safety the pass does not deliver.
- The tool ladder is invisible: the weeder is the perfect tool for small weeds but only 55% effective on medium ones (`application-constraints.ts:945-960`), and nothing in the row says so or suggests the row hoe for medium weeds.
- No window strip - the band is only an internal enum, and the crop-safe band is not marked.
- No dry-run deal: weeds removed, crop safety, hours and fuel are not previewed.
- No weeding log, so the stage of each pass and its effect is unreviewable; the seedbank table does not know which pass moved it.
- The seedbank projection is labelled as a one-season advisory in the pest desk, which is good, but there is no multi-season trend line with the current point marked as this season.
- The weeder's wear/throughput effect on weed reduction is not stated on the asset page beyond the generic condition readouts.
- No AI view of the pass and the seedbank trend.

## Proposed UX

- **Weed window card** (Guided, field-scoped): "Weeds: seedling - window open", a three-notch stage strip with the crop-safe band marked, pressure as a small bar, and one primary `Weed this field`; a `Scout` secondary when the field is unsurveyed.
- **Weeding Planner sheet**:
  - Header: field name, crop (row/broadcast), row spacing, stage strip with words, pressure, soil moisture and trafficability.
  - Implement line: weeder with its suitability note ("best on small weeds; medium weeds expect escapes"), condition, attached tractor.
  - Operator picker with skill beside each name and the injury band recomputed for the selected operator: `low / elevated / high`, never a yes/no.
  - Preview block: acres, hours, litres, dollars, expected weeds removed, crop safety, and the window verdict.
- **Refusal card** replaces the action when the case is refused: broadcast crop ("This weeder works between rows; this crop is solid-seeded" with the alternative implement), oversized weeds ("Too large to uproot - mow or spray first" with the next action), or no survey ("Survey this field first").
- **Clean-field state**: "Weed pressure is below the threshold - save the pass", with `Skip` and `Scout again later`, not a silent empty list.
- **Seedbank trend** on the weed screen: a small multi-season line labelled historical with this season's point marked, plus a text summary ("falling 0.18 -> 0.14 over two seasons").
- **Receipt stage**: settled acres, fuel, hours, cost, weeds removed, stage, efficacy note and the seedbank point; `Weed another field` and `Done`.
- **Weeding log** in Records: field, day, stage, implement, operator skill, weeds removed, injury, seedbank before/after.
- Primary flow: weed alert or stage strip -> planner -> operator and implement check -> preview -> Weed -> receipt -> seedbank check.

## Data and server needs

- The stage band and bounded pressure are already projected (`observe-views.ts:3570-3585`); add a `weedSurveyed` flag so an unmeasured field can render "not surveyed" instead of being filtered out.
- Include the selected operator's skill in the injury projection, or publish the engine's `weedPassTimingOutcome` for the chosen operator.
- Project the implement suitability note from the engine ladder (`application-constraints.ts:911-970`) with the estimated efficacy.
- Project the crop-safe band and window verdict for the stage strip.
- Add a typed weed-pass preview payload (acres, hours, litres, dollars, weeds removed, safety, seedbank point) to the dry run.
- Project a weeding history slice (field, day, stage, implement, skill, result, seedbank before/after) for the log and the trend.
- For the AI cockpit, tag weed passes with field choice, stage, acres, fuel, weeds removed and the seedbank trend.

## Accessibility

- The planner is fully keyboard operable; the primary `Weed` action follows the preview in DOM order.
- The stage strip uses words plus a scale and announces "seedling, crop-safe window" as text; colour is never the only carrier.
- Refusals are short sentences with a next action, not codes.
- Injury risk is text plus an amber icon, not a colour chip alone.
- Reduced motion removes field animation; the seedbank trend has a text summary.
- Units are shown (ac, h, L, hp, m, %); money uses separators.
- Tables have headers and readable row heights.
- At 360 px the stage strip, field picker and preview stack without horizontal overflow, targets are 44 px, and axe is clean with the planner open.
- `Weed` matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has a row crop with weeds and knows weeds compete with the crop.
- **Likely misconception:** the weeder can run any field at any time. It needs real pressure and small weeds; a clean field wastes the pass, and large weeds cannot be uprooted.
- **First success:** run the guided seedling-stage pass and see pressure fall and the seedbank point tick down.
- **Teaching order:** the stage window -> crop safety and skill -> the clean-field and oversized refusals -> mechanical versus chemical -> the seedbank.
- **Safe practice:** a rejected pass does not double-weed or double-charge, and a marginal stage shows the crop-injury band before confirming.

## Usability risks

- **Weeding a clean field** - prevention: "Weed pressure is below the threshold - save the pass"; recovery: skip and scout later, with nothing spent.
- **Weeding oversized weeds** - prevention: "Too large to uproot - mow or spray first"; recovery: the next-step action is in the refusal.
- **Running a field with no survey** - prevention: "not surveyed" with a scout action, never an implied clean field; recovery: survey before planning.
- **Injuring the crop with a low-skill operator** - prevention: the injury band recomputed for the chosen operator; recovery: the log records stage, skill and injury.
- **Expecting full control from the weeder on medium weeds** - prevention: the suitability note states the expected escapes; recovery: the row hoe is suggested.
- **Reading the seedbank projection as certainty** - prevention: labelled historical advisory with this season marked; recovery: the text summary states direction and data.
- **A field greyed out with no reason** - prevention: disabled rows say "solid-seeded", "weeds too large" or "below threshold"; recovery: the row offers the next implement or step.

## Emotional experience and pacing

- **Before:** quiet strategic intent - a long game against the seedbank.
- **During:** attentive timing work with a real implement choice.
- **After:** satisfaction from weeds down and a seedbank trend moving the right way.
- **Peak and ending:** the seedbank point falling is the peak; the next-pass schedule is the ending. Remove the frustration of a wasted pass.

## Juice and feedback moments

- **Weeding pass** (level 2): weed clumps vanish from the field map and the pressure bar falls; reduced motion: instant clear; sound: tines rustle, opt-in.
- **Seedbank trend** (level 1): the multi-season line adds this season's point; reduced motion: same; sound: none.
- **Refusal card** (level 1): a plain sentence plus the next action; reduced motion: same; sound: none.
- **Window strip** (level 1): the crop-safe band marks the stage; reduced motion: same; sound: none.

## Open questions

- Do students actually think about the seedbank, or does it need a visible consequence each season?
- How should the game compare mechanical weeding with spraying without preaching?
- Is the wide weeder ever the right choice over a row hoe on a small farm?

## Acceptance criteria

- [ ] A student can run a weeding pass and see the weed reduction without reading JSON or a tool name.
- [ ] The weed-stage window is visible before confirming.
- [ ] A non-row crop, a clean field and oversized weeds each get a plain refusal and a next step.
- [ ] Crop-injury risk, including the chosen operator's skill, is warned when the stage is marginal.
- [ ] An unsurveyed field shows "not surveyed", never an implied clean field.
- [ ] The seedbank trend is labelled historical and has a text summary for screen readers.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] The weeding log and seedbank trend persist and are inspectable.
- [ ] Retrying a rejected pass does not double-charge or double-weed.
- [ ] No raw tool name, JSON or id appears on the weeding surface; the weed stage is words plus a scale, and refusals are sentences with a next action.
- [ ] The deal (acres, hours, litres, dollars, weeds removed, crop safety) is visible before Weed, and the receipt keeps the settled result and seedbank point.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the clean-field skip (nothing spent when the pass is skipped).

## Core dependencies (out of scope)

- The exact weed pressure, seedbank, crop-injury and yield math, fuel burn and weed growth are engine-owned.
- Whether herbicide-resistance state is persisted is engine-dependent; the UI may show the strategic framing but must not claim a resistance change the simulation does not record.
- Working width, tractor requirement and operations come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
