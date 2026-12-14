# White mould - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-04-white-mould.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a scout and a fungicide form exist and the pest desk lists soybean disease records, but the defining experience - spending $28/acre on a 55%-effective pass and finding out at harvest - has no honest treatment surface and no harvest inspection.

## What the prompt asks for

- Make cool, wet canopy conditions the visible driver of white mould risk.
- Set honest expectations for a 55% efficacy treatment: it helps, it does not guarantee.
- Show that the disease can be settled at harvest/crop completion, so scouting alone does not tell the whole story.
- Let the player see the 22% maximum loss on grade and yield.
- Make resistance from repeated same-mode sprays visible.
- Keep the 380 degree-day band advisory, not a promise.
- Provide a canopy risk card, pressure gauge with advisory ghost, efficacy honesty panel, treatment compare, harvest inspection card and resistance meter.
- Provide an Inbox cool-wet-spell alert, a plan-queue fungicide pass and a "dense canopy - consider a pass" suggestion.
- Never say "treated, so safe"; say "treated - residual risk remains".
- Make the loss follow the lot to every buyer.
- Let the AI cockpit attribute loss to white mould at harvest.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| White mould chip on the soybean field card | no | no | no | Field tiles show id, crop and acres only (`farm-board.tsx:176-238`); the selected-entity card has one summary line (`selected-entity.tsx:13-42`) |
| Scout soybeans, read pressure and canopy context | yes | yes | no | `Scout a field` chore (`action-catalog.ts:116-124`); `scout_field` returns pressure, expected loss and epidemiology (`field-work.ts:960-1022`); the cockpit cannot act (`AIScreen.tsx`) |
| Profile: $28/acre, 55%, 22%, 380 DD, 16 h wetness | partial | no | no | Name plus a `title` tooltip only (`pest-desk.tsx:531-571`); the projection sends threshold and max loss only (`protocol.ts:986-998`) |
| Canopy-closure and cool-wet risk card | no | partial | no | Manual has a generic weather card; Guided has one weather line (`farm-summary.tsx:83-87`); no canopy or wetness-hours projection exists (`protocol.ts:1163-1166`) |
| Pressure gauge with advisory ghost | partial | no | no | `ThresholdMeter` (`pest-desk.tsx:759-811`) over flat records (`pest-plan.ts:145-190`); the advisory band is a caption (`pest-desk.tsx:377-394`) |
| Efficacy honesty panel ("controls about 55 of 100") | no | no | no | No component states efficacy before a spray; the profile tooltip omits it (`pest-desk.tsx:553-557`) |
| Spray with cost/window/PHI/resistance preview | partial | yes | no | `Spray a field` chore (`action-catalog.ts:106-115`); generic form and dry-run (`action-dialog.tsx:84-227`, `249-382`); PHI/REI gates (`application-constraints.ts:612-646`) |
| Treatment compare (spray / rotate / wait) | partial | no | no | Triage wizard lists three reported value groups (`pest-triage-wizard.tsx:278-337`) |
| Harvest inspection card | no | no | no | Harvest readiness covers maturity and moisture only (`crop-desk.tsx:1090-1140`); no disease inspection exists |
| Harvest attribution of white-mould loss | partial | no | no | `pest-desk.tsx:396-524`; the soybean disease-pressure limiter is computed at harvest explain (`observe-views.ts:2630-2652`) but `yieldLimiters` has no frontend consumer |
| Resistance meter and mode history | partial | no | partial | `ResistanceHistory` (`pest-desk.tsx:717-729`, `859-930`); cockpit groups a `pest` domain only (`decision-trace.ts:14-17`) |
| Cool-wet alert and dense-canopy suggestion | partial | no | no | Generic infection-pressure alert at >= 0.5 (`observe-alerts.ts:1274-1284`); head-rot alert is sunflower/dry bean only (`observe-alerts.ts:1285-1305`); no canopy suggestion |
| Lot sale at settled grade | partial | no | no | Lots carry grade and moisture (`harvest-attribution.ts:104-162`); selling is a generic market action |
| AI attribution at harvest | no | no | partial | `DecisionTracePanel` shows tool names and error codes only (`decision-trace-panel.tsx:163-238`) |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- No field-card chip or canopy risk indicator for white mould; the player cannot see a cool-wet-spell problem without scouting and reading the Inbox.
- Canopy density, wetness hours and the 16-hour wetting threshold are engine terms (`pests.ts:777-802`, `869-902`) but are never projected; the dashboard shows only raw temperature and rain.
- No efficacy honesty panel anywhere: 55% is the lowest efficacy in the profile set (`pests.ts:403`), yet the UI never says that a treated field can still lose most of what the disease would take.
- The treatment compare never shows $28/acre, 55%, 22% max loss or the residual-loss band; the wizard prints only the values that happen to be on records.
- No harvest inspection card and no "found / not found" stem-symptom result; the harvest readiness card is about maturity and moisture, not disease.
- The harvest-time disease path that does exist is the dry-bean/sunflower Sclerotinia timing gate (`crop-quality.ts:2054-2080`); soybean white mould is not wired to it, so the UI must not imply that the dry-bean card is the soybean card.
- `explain.yieldLimiters` (including disease pressure) is published but unread, so a mouldy lot's settled cause never reaches the player.
- The resistance meter cannot see modes stored in nested spray effect data (`records.ts:149-165`), and the tank-mix increment (`application-constraints.ts:1805-1826`) has no UI warning.
- The 380-degree-day band is a caption at best; there is no advisory ghost on the gauge and no "not a promise" class.
- No "treated - residual risk remains" copy after a spray; the outcome banner says only "Done" or the code (`outcome-banner.tsx:242-258`).
- No white-mould empty state, no wetness alert subscription and no harvest-inspection reminder automation.
- The AI cockpit has no white-mould attribution at harvest.

## Proposed UX

- **Canopy risk card** on the selected soybean field card: canopy badge (open / closing / dense), wetness-hours bar for today and a 7-day mini-strip, temperature band, and one sentence: "A closed canopy with 16+ wet hours favours white mould." Status is icon + word + colour.
- **White mould chip** with status word and a mini pressure bar; opens the **Disease drawer**.
- **Drawer zones:**
  - **Decide:** pressure gauge with threshold notch and a hatched **Advisory** 380-degree-day ghost; a stage strip (flowering / grain fill - vulnerable now or too late); a weather line; and a prominent **Efficacy honesty** panel: "A spray controls about 55 of 100 pressure points. Expect some loss even after treatment." with a small untreated/treated loss band.
  - **Compare:** Spray ("$28/ac × acres", 55%, resistance +, PHI, "does not guarantee a clean lot"), Rotate mode, Wait ("up to 22% loss at full pressure"). Each card shows the projected pressure and the residual loss that remains even when treated.
  - **Review:** resistance meter with mode history, last spray and residual-risk copy, and a harvest attribution block split into estimate and settled grade.
- **Harvest inspection card** on the lot/field at harvest: stem symptoms, a plain found/not-found line announced as text, the grade deduction, and the scouting history beside it so the player can see what was missed.
- Post-spray copy is always "Treated - residual risk remains", never "Treated, so safe"; the journal sentence includes the efficacy reminder and the day.
- Add a **fungicide pass** plan-queue entry and an Inbox letter "Cool wet spell - white mould risk on Field 5" with Scout and Plan fungicide buttons, plus a **harvest inspection** option on the harvest card.
- Primary flow: field tile -> canopy card -> chip -> drawer -> compare -> Spray/Rotate -> confirm with cost/window/PHI/resistance -> residual-risk notice -> harvest inspection -> attribution -> sale.

## Data and server needs

- `FieldDiseaseRiskView`: canopy susceptibility, leaf-wetness hours today and forecast (engine-projected), wetness threshold, degree days and share, pressure, economic threshold, stage window.
- `PestEconomicsView`: $28/acre, efficacy 55%, max loss 22%, preventable cents at 55% efficacy, residual loss after treatment, net benefit as an estimate band.
- `HarvestInspectionView` per lot: inspection result (found / not found), grade deduction, disease pressure at harvest, and the scouting history that preceded it.
- `HarvestAttributionView`: the disease-pressure limiter magnitude and source, estimated bushel equivalent, settled grade and quantity, and outlet prices.
- `ResistanceView` from persisted spray state, not flat records.
- Protocol: extend `PestDeskView`/`FieldPestView` (`protocol.ts:986-998`, `1127-1135`), add a `harvestInspection` block to the lot/inventory view, and keep nested economics alive through preview (`preview-details.ts`).
- Routes: `GET /api/sessions/:id/fields/:fieldId/disease-risk`, `GET /api/sessions/:id/lots/:lotId/inspection`, `GET /api/sessions/:id/lots/:lotId/attribution`.
- Project the persisted `treatment` fields from scouting history intentionally; do not rebuild from Records, which caps fields at 14 (`records.ts:125`).

## Accessibility

- Keyboard path: field tile -> canopy card -> chip -> drawer -> compare -> spray -> confirm; focus is trapped in the drawer and returns to the chip.
- The gauge has `aria-valuetext` including the threshold and status; the advisory ghost is described text, not an unlabeled second bar.
- The efficacy panel is plain text with the numbers spelled out ("55 of 100"), not a doughnut chart alone.
- Harvest inspection result is announced as text (found/not found, grade), never colour alone; the card is a definition list with labelled values.
- Wetness and pressure have text values; reduced motion replaces bar growth with static numbers; sound is opt-in.
- Units are labelled (hours, $/acre, total $, bu, days, %); tabular figures; no raw cents.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a soybean field and knows a canopy can trap moisture; they can read a cost line.
- **Likely misconception:** "a treated field is safe". The honesty panel says a spray controls about 55 of 100 pressure points and the post-spray copy says residual risk remains, so the player learns that treatment reduces, not removes, the loss.
- **First success:** scout in a cool wet spell, decide with the 55% reality visible, spray inside the window, then inspect at harvest and read the grade result.
- **Teaching order:** canopy and wetness, the pressure gauge, the 55% efficacy reality, the window and PHI, then the harvest inspection.
- **Safe practice:** every rejection is recoverable and leaves the field and cash untouched; a refused spray keeps the form.

## Usability risks

- **Over-trusting the spray** - prevention: the honesty panel appears before the decision and "residual risk remains" after it; recovery: the harvest inspection shows what survived and the attribution explains the settled result beside the scouting history.
- **Being surprised by disease at harvest** - prevention: the harvest card announces "White mould found at harvest" with the grade deduction, and the pre-season alert warns during the wet spell; recovery: the inspection card links back to the scouting entries that preceded it.
- **Trust risk: treating the advisory band as a loss estimate** - prevention: the ghost is hatched, tagged Advisory, and never rendered in dollars; recovery: only the settled harvest attribution shows money, with the estimate column labelled.
- **Repeating one mode** - prevention: the resistance meter with mode history and a third-pass warning; recovery: the rotate-mode option sits in the compare.
- **Expecting the dry-bean Sclerotinia card to explain soybean** - prevention: the drawer names the crop and says which harvest gate applies; recovery: the glossary explains white mould versus Sclerotinia head rot.

## Emotional experience and pacing

- **Before:** unease - fog, a closed canopy, a disease that hides until you pull a stem.
- **During:** sober calculation - a modest tool against a stubborn disease; the compare stays quiet at level 1 while the student reasons about 55%.
- **After:** acceptance with an honest number, not false safety; the salvage decision (sell at settled grade) should feel like a real outcome, not a punishment.
- **Peak and ending:** the decision to spend $28/acre knowing it is 55% effective is the peak; the harvest inspection card is the ending. Remove the "you failed" tone: the copy attributes the result to the weather and the disease, and offers a next-season note.

## Juice and feedback moments

- **Spray work order** (level 2): ledger line and journal post once with the efficacy reminder; reduced motion: instant; sound: mist, opt-in.
- **Harvest inspection** (level 2): the card reads found or not found with the grade deduction and no celebratory styling for either; reduced motion: static text; sound: none.
- **Canopy risk card** (level 1): humidity and canopy values update with a plain sentence; reduced motion: same; sound: none.
- **Harvest attribution** (level 3, milestone): the estimated loss counts beside the settled grade and ends on the engine value; reduced motion: final numbers with a highlight; sound: none.

## Open questions

- Is a 55% efficacy spray worth offering in a student's first season, or should wait be the default lesson?
- Does the harvest inspection teach more than the in-season gauge?
- How should the game explain sclerotia without a pathology lecture?
- Does "residual risk remains" reduce trust in the tool or increase trust in the game?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands that a $28/acre spray is only 55% effective.
- [ ] Cool wet canopy conditions visibly raise risk.
- [ ] The preview shows cost, window, PHI and resistance.
- [ ] Harvest-time disease is visible and reaches grade and sale.
- [ ] The advisory band is never money.
- [ ] Resistance is visible.
- [ ] Rejections are specific and recoverable.
- [ ] The AI cockpit attributes loss to white mould at harvest.

## Core dependencies (out of scope)

- Pressure math, the separate harvest-time Sclerotinia path, wetness thresholds and canopy terms.
- The 380-degree-day band (advisory-only today), the threshold formula and resistance constants.
- How grade loss and mycotoxin-style quality settle at each outlet.
- Whether soybean white mould should reuse the dry-bean Sclerotinia timing gate or its own harvest branch.
- Season scoring and the price simulation behind the final sale.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - No field-card chip or canopy risk indicator for white mould; the player cannot see a cool-wet-spell problem without scouting and reading the Inbox. - still open
  - Canopy density, wetness hours and the 16-hour wetting threshold are engine terms (`pests.ts:777-802`, `869-902`) but are never projected; the dashboard shows only raw temperature and rain. - still open
  - No efficacy honesty panel anywhere: 55% is the lowest efficacy in the profile set (`pests.ts:403`), yet the UI never says that a treated field can still lose most of what the disease would take. - still open
  - The treatment compare never shows $28/acre, 55%, 22% max loss or the residual-loss band; the wizard prints only the values that happen to be on records. - still open
  - No harvest inspection card and no "found / not found" stem-symptom result; the harvest readiness card is about maturity and moisture, not disease. - still open
  - The harvest-time disease path that does exist is the dry-bean/sunflower Sclerotinia timing gate (`crop-quality.ts:2054-2080`); soybean white mould is not wired to it, so the UI must not imply that the dry-bean card is the soybean card. - still open
  - `explain.yieldLimiters` (including disease pressure) is published but unread, so a mouldy lot's settled cause never reaches the player. - still open
  - The resistance meter cannot see modes stored in nested spray effect data (`records.ts:149-165`), and the tank-mix increment (`application-constraints.ts:1805-1826`) has no UI warning. - still open
  - The 380-degree-day band is a caption at best; there is no advisory ghost on the gauge and no "not a promise" class. - still open
  - No "treated - residual risk remains" copy after a spray; the outcome banner says only "Done" or the code (`outcome-banner.tsx:242-258`). - still open
  - No white-mould empty state, no wetness alert subscription and no harvest-inspection reminder automation. - still open
  - The AI cockpit has no white-mould attribution at harvest. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
