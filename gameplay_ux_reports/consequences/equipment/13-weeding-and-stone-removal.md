# Weeding and stone removal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/13-weeding-and-stone-removal.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Stone and weed pass planner is one of the strongest guided surfaces, with a load-versus-ceiling meter, a 3 ac/h time cost, go/wait refusals and a crop-injury warning, but it shows neither the weed bank behind the stage nor the compaction cost of a wet pass, and depth calibration, implement wear and harvest dockage are not connected to it.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/equipment/13-weeding-and-stone-removal.e2e.ts` · 7 expected · 5 unexpected · 0 flaky · 113 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The field card shows stone load and seedbank before the first pass | gap holds | gap: the stone load is shown against tolerance, but the weed card shows only a bounded stage band - the raw seedbank is deliberately withheld and no projection stands in for it (report; weedManagementAlerts does publish seedbank and resistance alerts engine-side) [assertion: Error: expect(locator).toBeVisible() failed] |
| Wrong-stage and wet-ground passes show their consequences before commit | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Weed window') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Weed window') resolved to 3 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-13--175e8-consequences-before-commit-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-13--175e8-consequences-before-commit-/error-context.md) |
| Seed return from a seeded weed persists into the next season | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Weed window') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Weed window') resolved to 3 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-13--4453f-sists-into-the-next-season-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-13--4453f-sists-into-the-next-season-/error-context.md) |
| A stone load is traceable to harvest bruise dockage | gap holds | gap: post-pass bruise risk is shown, but nothing reads it at harvest or links the settled dockage back to the stone load (report; gate 4 proves stone load feeds harvest stone dockage and seeded harvester repair engine-side) [assertion: Error: expect(locator).toBeVisible() failed] |
| Implement wear, repair and crop sales reconcile once in the ledger | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-13--36b9c-concile-once-in-the-ledger-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-13--36b9c-concile-once-in-the-ledger-/error-context.md) |
| No raw implement id, tool name or JSON appears on a player surface; the implement and… | UNEXPECTED FAIL | Error: the tool name "get_nutrient_status" must not appear · expect(received).not.toContain(expected) // indexOf · Expected substring: not "get_nutrient_status" · Received string: "Farm office Day 1 · morning · $100,000.00 cash · 65 records Close Overview Fields Crops Land Animals Apiary Dairy Perennials Equipment People Money Counterparty Market Processing… (artifact: ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-13--4ac84-nd-pass-are-named-in-words-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-13--4ac84-nd-pass-are-named-in-words-/error-context.md) |
| Depth and acres are bounded, unit-labelled and defaulted; an unpublished value reads… | gap holds | gap: the planner has no depth or acres controls at all, so nothing is bounded, unit-labelled or defaulted (report; F3: none of the three implements has a calibration routine - calibrate_equipment refuses CALIBRATION_NOT_APPLICABLE) [assertion: Error: expect(locator).toBeVisible() failed] |
| The pass dialog shows the deal (expected control, stone removed, compaction risk, fuel,… | gap holds | gap: the stone-pick dialog is the generic action form - no deal block with expected control, stone removed, compaction risk, fuel or cash before -> after, and no in-dialog receipt [assertion: Error: expect(locator).toBeVisible() failed] |
| The pass dialog is 360 px overflow-free and axe serious/critical clean, and stage and… | UNEXPECTED PASS | the known gap now passes - the test.fail marker is stale |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Wrong-stage and wet-ground passes show their consequences before commit` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Weed window') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Weed window') resolved to 3 elements:.
- **New truth** - `Seed return from a seeded weed persists into the next season` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Weed window') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Weed window') resolved to 3 elements:.
- **New truth** - `Implement wear, repair and crop sales reconcile once in the ledger` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements:.
- **New truth** - `No raw implement id, tool name or JSON appears on a player surface; the implement and…` fails before its gap marker: Error: the tool name "get_nutrient_status" must not appear · expect(received).not.toContain(expected) // indexOf · Expected substring: not "get_nutrient_status" · Received string: "Farm office Day 1 · morning · $100,000.00 cash · 65 records Close Overview Fields Crops Land Animals Apiary Dairy Perennials Equipment People Money Counterparty Market Processing….
- **New truth** - `The pass dialog is 360 px overflow-free and axe serious/critical clean, and stage and…` was marked as a known gap but now passes; re-verify the surface and remove the marker.



### Notes

- Strict-mode ambiguity in 2 tests: `getByText('Weed window')` matched 3 elements (the "Stone load against tolerance, weed window and cro…" paragraph, the "Weed window" heading and "No weed window reported.").
- Strict-mode ambiguity: `getByText('Year boundary')` matched 2 elements (the heading and the "No carryover is reported yet…" paragraph).
- `plainLanguage` found the tool name `get_nutrient_status` in the Crop desk's Loss explanations alert: "F-001 nutrient pools have a runoff/sufficiency concern; call get_nutrient_status and get_nitrogen_balance" (not in KNOWN_TOOL_NAME_LEAKS).
- The known-gap test passed with no error (the `pass.getByText(/tolerance/i).first()` assertion was satisfied), so its `test.fail` marker is stale.
<!-- test-run-evidence:end -->

## What the prompt asks for

- The baseline: stone picker, mechanical weeder and row hoe condition, hours, service, depth calibration, tractor pairing; field stone load, weed seedbank and stage, soil compaction and moisture, crop stage.
- Named limits: a 75 hp tractor for all three; 2.4 m at 3 ac/h for the picker, 6.1 m for the weeder and hoe; T1 mount and acquisition cost.
- First effects: a skipped pass raises the weed stage, a wet pass adds compaction, a stone load rises on the field card, a tine breaks.
- Compounding and spread: seed return, stone bruise dockage, compaction, wear, breakdown hazard, missed windows; stones into the harvester, weeds into adjacent fields, compaction into the next crop, a broken implement consuming the shared tractor and crew.
- Year-boundary memory: stone load, seedbank, resistance, compaction, wear and debt.
- First warnings with cause, ids, deadline and action: stage rising, stone load high, wet or frozen soil, calibration overdue, tine strike.
- Recovery once and bounded: calibrate, re-pass, treatment charge, repair with parts, hire or replace.
- Buyer and ledger consequences: downgraded crop discounted at every outlet, a damaged implement selling low, one reconciliation of treatments, repairs, crop sales and NAV.
- Guided surfaces: implement tiles, field-care planner, field ground card, crop-stage strip, repair shop and weed alert card.
- Manual field-work and machinery groups with implement and field pickers and a depth/timing form; AI cockpit with the pass call, seedbank and stone deltas and any refused pass code.
- Accessibility: keyboard path, icon-plus-text stage/stone/compaction, seeds/m², kg stones/ha, % compaction, acres and $, reduced motion, plain tooltips, 360 px and axe-clean pass dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stone survey with load versus ceiling and verdict | yes | partial | partial | `StoneRow` (`field-pass-planner.tsx:53-114`); `stoneSurvey` (`field-ops-plan.ts:35-79`) |
| Stone-pass time cost at 3 ac/h | yes | no | no | `field-ops-plan.ts:4`, `:52-55`; shown `field-pass-planner.tsx:79-83` |
| After-pass stone load and bruise risk | yes | no | no | `field-pass-planner.tsx:95-102`; engine projection (`observe-views.ts:3493-3502`) |
| Weed window with stage, pressure and band | yes | partial | partial | `WeedRow` (`field-pass-planner.tsx:116-171`); `weedPassPlan` (`field-ops-plan.ts:104-175`) |
| Plain refusal for broadcast, late or zero pressure | yes | partial | partial | `field-ops-plan.ts:139-149`; shown `field-pass-planner.tsx:139-141` |
| Crop-injury warning before a pass | yes | partial | partial | `field-ops-plan.ts:151-156`; shown `field-pass-planner.tsx:145-149` |
| Weed seedbank and multi-season return | partial | no | no | Stage band only (`observe-views.ts:3561-3582`); the raw seedbank is deliberately withheld (`:3568-3572`) |
| Wet-ground compaction risk before a pass | no | no | no | `compaction` is published (`observe-views.ts:3441`) but the planner never reads it |
| Implement condition, hours, service and calibration | partial | partial | no | Calibration section (`equipment-desk.tsx:1469-1557`); due interval not published (`:1557`) |
| Tractor pairing and power gate | partial | partial | no | `machineChoices` (`machine-plan.ts:13-34`); warnings (`:42-112`); no hp pairing text |
| Repair quote, downtime and blocked work | partial | partial | no | Repair & resume (`equipment-desk.tsx:1565-1577`); `repairTimeDays` (`machine-plan.ts:47-49`) |
| Stone load traced to harvest bruise dockage | no | no | no | Engine only (`crop-completion-harvest.ts:913-932`, `:499-541`) |
| Weeder/hoe pass hours, fuel and cost estimate | no | no | no | Only the stone survey has hours (`field-ops-plan.ts:52-55`) |
| Result in the journal and ledger | partial | partial | partial | Generic action receipt (`action-dialog.tsx:883-1010`) |

Legend: yes = surfaced and reachable; partial = some of it is shown or only in one mode; no = not surfaced in that mode.

## Gaps

- The planner offers "Plan pass anyway" for a stone pass the engine will refuse: `start_work_order` returns `BELOW_STONE_CEILING` when the load is at or under the ceiling (`registry-work-orders.ts:511-523`), yet the button stays enabled (`field-pass-planner.tsx:103-111`).
- No depth or timing input exists on the pass dialog: the catalog sends only `machine_id` and `operator` (`action-catalog.ts:176-220`), so the prompt's bounded cm depth defaulted to the calibrated setting has no home.
- Calibration lives far away in the machine dossier (`equipment-desk.tsx:1469-1557`), and the planner never shows a calibration chip, so the student cannot connect a pass to a stale calibration.
- Compaction is absent from the pass decision: the field publishes `compaction` (`observe-views.ts:3441`) and the machine dossier can read it (`machine-dossier.ts:1310-1318`), but the planner shows only stage, pressure, moisture-free rows and injury.
- The weed card shows a bounded stage band, not the bank: `weedStage`, `weedPressure` (0.25/0.6/0.9) and `hoeInjuryRisk` are published, while the raw `weedSeedbank` is intentionally hidden (`observe-views.ts:3561-3582`). There is no multi-season projection anywhere.
- Implement wear and condition are not on the planner row: condition appears only in the machine dossier and the fleet list (`equipment-desk.tsx:1138-1220`).
- The row hoe is disabled only for a broadcast crop (`field-pass-planner.tsx:159-166`); it stays clickable in the late band even though the refusal says the hoe will bury the crop (`field-ops-plan.ts:145-149`).
- No weed alert card, no tine-strike card and no repair-shop view of the passes a repair blocks.
- The stone survey exists for every field (`field-pass-planner.tsx:209-212`), but a survey with no load shows "no survey" with no explanation of how to obtain one.

## Proposed UX

- Turn the planner row into a single pass card with a three-part header: field id and crop stage; stone load meter or weed stage chip; and one verdict word ("pick", "wait", "skip") with the reason. Keep the detail lines under it.
- Add a target band to the weed row: current stage on a before-window → window → late ribbon, with the seed-return arrow showing what a pass now saves and what a missed pass costs next season.
- Read `compaction` and soil moisture into the same row: show a wet-ground warning with the compaction delta and the next dry window, and label the pass "will compact" rather than hiding it.
- Make the pass dialog real: field and implement pickers with condition and calibration chips, a bounded depth (cm) defaulted from calibration, acres defaulted to the field, and an estimate block (acres, expected stone removed or weed control, compaction risk, fuel, hours, cost) with cash before → after.
- Add a calibration chip and a "Calibrate" link on the implement tile that opens the existing calibration action with the machine prefilled (`equipment-desk.tsx:1520-1545` is the pattern).
- Disable or re-label the stone pass below the ceiling: "Skip - below tolerance" with the engine's own reason (`registry-work-orders.ts:511-523`), not an enabled "Plan pass anyway".
- Show tine strike and wear on the implement tile, with the repair quote and the field passes it blocks.
- Add a harvest-risk chip on the field card that reads "stones: bruise dockage risk N%" from the published projection (`observe-views.ts:3493-3502`) and links to the pass.
- Keep the cover-mix credit card (`field-pass-planner.tsx:173-199`) as the third column but collapse it when empty.

## Data and server needs

- The field observation already publishes `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick`, `stoneBruiseRiskAfterPickPct`, `weedStage`, `weedPressure`, `rowCrop`, `rowSpacingM`, `hoeInjuryRisk`, `weedControl.nextEnablingTool` and `compaction` (`observe-views.ts:3441`, `:3488-3582`); the planner needs to consume them, not new engine work.
- `start_work_order` needs a depth argument (cm) for stone/weed passes, wired to the calibrated setting; today the schema has no depth (`action-catalog.ts:176-220`).
- The calibration board (`equipment-desk.tsx:596-606`) and `calibrationBoard` already expose stamps per machine kind; surface the latest stamp in the planner row.
- `BELOW_STONE_CEILING` and the weed refusals already carry `fieldId`, `stoneLoad` and `ceiling` (`registry-work-orders.ts:511-523`); translate them through `language.ts` rather than showing the raw code.
- Elysia/protocol: expose the per-machine implement condition and calibration in the same view the planner reads, instead of requiring the Equipment desk dossier.
- Harvest bruise dockage is settled in the engine (`crop-completion-harvest.ts:913-932`); the UI can only show the pre-harvest projection until the lot is graded.

## Accessibility

- Keyboard path: Crop desk → Stone and weed pass planner → field row → Weeder/Row hoe/Plan stone pass → pass dialog → Confirm; rows are `li` groups with buttons (`field-pass-planner.tsx:103-111`, `:150-168`).
- The stone meter is a native `<meter>` with `aria-valuetext` and a text "value / tolerance" line (`field-pass-planner.tsx:30-48`), so the band is not the only signal.
- Stage, pressure and injury are text with badges (`field-pass-planner.tsx:126-149`); keep them icon plus words when adding the weed ribbon.
- Units are explicit where present (h, ac/h, m rows, % pressure); the pass estimate block must always print seeds/m², kg/ha, %, acres, L and $ with tabular figures.
- Reduced motion: the planner has no animation today; any new stone-band or stage ribbon must settle instantly under `prefers-reduced-motion`.
- 360 px: the planner is a two-column grid at `lg` (`field-pass-planner.tsx:232`) and collapses below it; the new pass card must keep the button row wrapping and the meter full width.

## Player mental model and learnability

- **Prerequisites:** weeds multiply if they seed; stones damage machines and crops; wet soil compacts; a pass must be timed to the crop.
- **Likely misconception:** "one pass solves weeds." The card must show the seedbank as a bank that pays out over years, so one pass reads as a deposit, not a cure (`observe-views.ts:3561-3582` gives the band; the projection is the missing piece).
- **First success:** a timely weed pass that visibly lowers the stage and the seed return (`field-pass-planner.tsx:126-137`).
- **Teaching order:** stage and timing → depth and calibration → stones → compaction → seedbank over seasons → resistance.
- **Safe practice:** practice mode; every pass is previewed; treatment and repair are quoted (`equipment-desk.tsx:1565-1577`).

## Usability risks

- **A pass is run at the wrong stage** - prevention: the planner's go/wait verdict and stage chip (`field-ops-plan.ts:127-149`); recovery: crop injury shows on the field card after the pass.
- **The seedbank is mistaken for the visible weeds** - prevention: separate "weeds now" from "seed return next season" on the card; recovery: the multi-season projection shows when it pays down.
- **A wet pass is completed as if dry** - prevention: show moisture and compaction risk before commit; recovery: the compaction stays on the field and the next dry pass is offered.
- **A stone pass is booked below tolerance** - prevention: disable the pass with the ceiling reason (`registry-work-orders.ts:511-523`); recovery: the refusal keeps the field selected and points to the survey.
- **The expected control is read as settled** - prevention: label the estimates until the work order settles (`action-dialog.tsx` preview state); recovery: the receipt shows the settled values with the difference explained.
- **Depth is applied from a stale calibration** - prevention: calibration chip plus due warning on the picker; recovery: Calibrate before the pass.

## Emotional experience and pacing

- **Before:** a practical, grounded mood - a field, a tool, a decision.
- **During:** the steady rhythm of a good pass; a wince at a strike or a wrong stage.
- **After:** quiet satisfaction at a cleaner field, or a lesson learned from a seeded weed.
- **Peak and ending:** the peak is a clean, timely pass on dry ground; the ending is next season's seedbank. Remove tedium: the pass should be one clear decision, not a spreadsheet.

## Juice and feedback moments

- **Weed pass completes** (level 2): the weed stage chip drops and the row's seed-return arrow shortens; reduced motion: final chip; sound: soft tine rustle, opt-in.
- **Stone load cleared** (level 2): the stone meter falls and the harvest-risk chip dims; reduced motion: final meter; sound: clatter into the hopper, opt-in.
- **Crop injury** (level 2): the field card holds an amber injury note naming the stage that caused it; reduced motion: static note; no sound.

## Open questions

- Should the seedbank be a number, a band or a species list?
- How many seasons should a student see before weed pressure feels real?
- Is row-hoe crop injury too punishing for a first pass, or the right lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field card shows stone load and seedbank before the first pass.
- [ ] Wrong-stage and wet-ground passes show their consequences before commit.
- [ ] Seed return from a seeded weed persists into the next season and is visible.
- [ ] A stone load is traceable to harvest bruise dockage.
- [ ] Implement wear, repair and crop sales reconcile once in the ledger.
- [ ] No raw implement id, tool name or JSON appears on a player surface.
- [ ] Depth and acres are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The pass dialog shows the deal before Confirm and ends in a receipt with "Do another".
- [ ] The pass dialog is 360 px overflow-free and axe serious/critical clean, and stage and stone load read without the band shading.

## Core dependencies (out of scope)

- Seedbank advance, weed stage, stone damage, bruise dockage, compaction and crop injury are engine models (`field-ops-plan.ts` only reads them); the UI displays them.
- Calibration stamps, implement condition and settlement are engine/catalog truth.
- A multi-season seedbank projection needs an engine view; the UI must not compute one from the hidden raw bank.
