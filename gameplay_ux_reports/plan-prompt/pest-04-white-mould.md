# White mould - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-04-white-mould.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the white mould profile, its $28/acre cost, 55% efficacy, 22% maximum loss and the honest efficacy sentence are projected in the Pest desk, but the harvest inspection that the prompt treats as the ending does not exist for soybean, an uninspected lot reads as an ordinary lot, and the canopy/wetness driver is only a threshold sentence.

## What the prompt asks for

- Cool, wet canopy conditions as the visible driver of white mould risk.
- Honest expectations for a 55% efficacy treatment: it helps, it does not guarantee.
- The disease settled at harvest/crop completion, so scouting alone does not tell the whole story, with a harvest inspection card ("found / not found", grade deduction).
- The 22% maximum loss visible on grade and yield.
- Resistance from repeated same-mode sprays, visible before the next pass.
- The 380-degree-day band advisory, not a promise.
- No overclaim: "treated - residual risk remains", never "treated, so safe".
- Sale price carrying the settled grade at every outlet.
- An uninspected lot reading "not inspected" with a provisional grade, never a green check.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| White mould pressure on a soybean field | partial | partial | no | `crop-plan.ts:201`; one profile from `observe-alerts.ts:3997` |
| 16-hour wetness threshold stated | partial | partial | no | `pest-desk.tsx:1552-1554`; field `protocol.ts:3162` |
| $28/acre, 55% efficacy, 22% max loss | yes | partial | no | `pest-desk.tsx:1348`; `pest-plan.ts:1387-1408`; profile `pests.ts:384-396` |
| Honest efficacy sentence | yes | no | no | `pest-plan.ts:1445-1450`; `pest-desk.tsx:1579` |
| Treatment compare Spray/Rotate/Wait | partial | partial | no | `pest-plan.ts:1387-1441`; `pest-desk.tsx:1565-1593` |
| Beneficial option | no | no | no | release card says no profile is published (`pest-plan.ts:1409-1416`) |
| Harvest inspection card | no | no | no | no such surface; `pest-desk.tsx:463` shows lots and factors only |
| "Not inspected", provisional grade | no | no | no | `grain-sale-wizard.tsx:197` shows `ungraded`, not provisional |
| Settled grade beside the estimate | partial | partial | partial | `harvest-attribution.ts:241`; `pest-desk.tsx:487-509` omits grade |
| Resistance before a spray | partial | partial | no | `pest-desk.tsx:1595-1628`; `:1749` |
| 380-degree-day advisory | partial | partial | no | `pest-desk.tsx:1548-1555`; `:444-461` |
| Loss priced at every outlet | partial | yes | partial | `lot-quality.ts:149`; `settlement-preview.ts:387` |
| Receipt repeats the honesty line | no | no | partial | `action-dialog.tsx:883-990` |

Legend: yes = the surface exists and shows the value; partial = something is shown but it is incomplete, mislabelled or not the value the decision needs; no = nothing player-facing exists. Guided Farm = `/game` desks and cards; Manual = `/play` tool browser and forms; AI cockpit = `/ai` run log plus the RunDetail decision trace (`RunDetail.tsx:580`).

## Gaps

- **The harvest inspection is missing.** The engine grades sclerotinia timing for dry bean and sunflower (`sclerotiniaTimingGrade`, `crop-quality.ts:2096-2128`) but no soybean harvest inspection exists, and the UI has no card that says "White mould found at harvest" or "not found". The prompt's ending has no surface.
- **An uninspected lot looks normal.** The lot list shows `ungraded` when a grade is absent (`grain-sale-wizard.tsx:197`), which reads as "no problem" rather than "not inspected", and nothing marks the grade provisional.
- **Attribution cannot show grade.** `HarvestLot` parses grade (`harvest-attribution.ts:144`) but the pest desk table shows only lot, field, product, quantity and moisture (`pest-desk.tsx:487-509`), so the estimate has nothing settled to sit beside.
- **The efficacy caveat stops at the compare.** `efficacyHonesty` is rendered in the Compare view only (`pest-desk.tsx:1579`), not in Review or the receipt, and the receipt shows money lines from result details (`action-dialog.tsx:937-950`) with no residual-risk sentence.
- **The canopy driver is prose.** The wetness threshold is a sentence (`pest-desk.tsx:1552`), the 7-day outlook is general weather (`weather-strip.tsx:67`), and canopy density is not projected anywhere.
- **No fungicide window for soybean.** `CROP_SPRAY_WINDOWS` covers dry bean, barley and potato (`pests.ts:1340-1373`), so no window alert or strip exists for white mould.
- **No beneficial release exists for this disease.** The compare states it (`pest-plan.ts:1409-1416`), which is honest, but the card still presents a release action that cannot help.
- **Pressure units differ across surfaces** (`0.34 / 0.2` on the chip, `34%` in the drawer).
- **Alert copy leaks tool names** (`pests.ts:783`; `game-ui.tsx:101-113`).

## Proposed UX

- **Canopy risk card.** A compact three-row card on the field: canopy `dense`, wetness `14 of 16 h threshold`, temperature band `cool`, and the sentence "Cool, wet canopy - white mould risk is rising". Values come from the weather and stand projection; a missing wetness reads "not reported".
- **Pressure gauge with an advisory ghost**, threshold notch, and the status word (Low / Watch / Treat / Outbreak).
- **Efficacy honesty panel, not a badge.** A bordered sentence: "A spray controls about 55 of 100 pressure points - expect some loss even after treatment." It stays visible in Compare, Review and the receipt.
- **Treatment compare.** Spray `$28/ac`, `55%`, `resistance +`; Rotate `different mode`; Wait `up to 22% loss (estimate)`. With no beneficial profile, the release row is replaced by "No beneficial release is published for this disease" rather than a dead button.
- **Harvest inspection card.** On the lot after harvest: "White mould - found" or "not found", the grade deduction, the settled grade, and the scouting history that led here. Before inspection the lot badge reads "not inspected - grade provisional".
- **Primary flow:** canopy card -> drawer -> Compare -> Spray -> form (product, acres bounded, machine) -> Review `Spray 40 acres - $1,120 - about half the pressure controlled` -> receipt leading with "Treated - residual risk remains", then $28 x acres, pressure before -> after and resistance.
- **Sale guard.** An uninspected lot's sale control stays behind the inspection with the reason in words.
- **Empty state.** "No soybean scouted yet - scout a field to start a white mould watch."

## Data and server needs

- Publish canopy density (or a closed-canopy flag) and wetness hours observed/forecast per field.
- Publish the economic threshold and preventable-loss range from `pestTreatmentDecision` (`pests.ts:1053-1110`).
- Add a soybean harvest-time white mould inspection result (found/not found, grade deduction) or a persisted sclerotinia grade path for soybean - today only dry bean/sunflower have `sclerotiniaTimingGrade` (`crop-quality.ts:2096`).
- Publish the lot's inspection state and provisional grade so the UI can distinguish "not inspected" from "clean".
- Carry grade and settlement path on `HarvestLotView` rows.
- Publish degree days accrued against 380 with an advisory label.
- Publish the resistance factor and projected delta for the chosen mode.
- Add a soybean spray-window rule if the flowering window is to be shown (`CROP_SPRAY_WINDOWS`, `pests.ts:1340`).

## Accessibility

- Keyboard path: canopy card -> drawer -> Compare -> Spray -> Review -> receipt; Escape closes with a discard guard and focus returns to the disease chip.
- The efficacy panel is a sentence, not a chart, and survives 360 px without clipping.
- The harvest inspection result is text ("found" / "not found") plus an icon, never colour alone.
- Units: hours, `$`, `$/acre`, acres, bu, days.
- Reduced motion: the pressure delta is static; no count-up is required.
- 44 px targets on mode chips and confirm; axe clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a soybean field and knows a canopy can trap moisture.
- **Likely misconception:** a treated field is safe. The honesty panel says 55 of 100 pressure points are controlled, and the post-spray copy reads "treated - residual risk remains".
- **First success:** scout in a cool wet spell, spray inside the window, then inspect at harvest and read the grade result.
- **Teaching order:** canopy and wetness -> pressure gauge -> the 55% efficacy reality -> window and PHI -> harvest inspection.
- **Safe practice:** every rejection is recoverable, and a refused spray leaves the field and cash untouched.

## Usability risks

- **Over-trusting the spray** - prevention: the honesty panel and residual-risk language appear before and after; recovery: the harvest inspection shows what remained.
- **Being surprised by disease at harvest** - prevention: the harvest card announces "White mould found at harvest"; recovery: the settled grade deduction is explained beside the scouting history.
- **Treating the advisory band as a loss estimate** - prevention: the ghost is tagged Advisory and never money; recovery: only the settled harvest attribution shows dollars.
- **Repeating one mode** - prevention: the resistance row and mode history; recovery: Rotate is in the compare.
- **An uninspected lot read as clean** - prevention: "not inspected" with a provisional grade, never a green check; recovery: Inspect at harvest runs before the sale control enables.
- **A disabled Rotate mode with no reason** - prevention: each mode chip shows its block ("PHI - 9 days to harvest") in text; recovery: Wait and Harvest stay visible.

## Emotional experience and pacing

- **Before:** unease - fog, closed canopy, a disease that hides.
- **During:** sober calculation - a modest tool against a stubborn disease.
- **After:** acceptance with an honest number; no false safety.
- **Peak and ending:** spending $28/acre knowing it is 55% effective is the peak; the harvest inspection card is the ending.

## Juice and feedback moments

- **Spray work order** (level 2): the ledger line and journal post once with the efficacy reminder; reduced motion: instant; sound: mist, opt-in.
- **Harvest inspection** (level 2): the card reads found or not found with the grade deduction; reduced motion: static text; sound: none.
- **Canopy risk card** (level 1): humidity and canopy values update with a plain sentence; reduced motion: same; sound: none.

## Open questions

- Is a 55% efficacy spray worth offering in a student's first season, or should Wait be the default lesson?
- Does the harvest inspection teach more than the in-season gauge?
- How should the game explain sclerotia without a pathology lecture?

## Acceptance criteria

- [ ] A student understands that a $28/acre spray is only 55% effective.
- [ ] Cool wet canopy conditions visibly raise risk.
- [ ] The preview shows cost, window, PHI and resistance.
- [ ] Harvest-time disease is visible and reaches grade and sale.
- [ ] The advisory band is never money.
- [ ] Resistance is visible.
- [ ] Rejections are specific and recoverable.
- [ ] An uninspected lot is "not inspected", not clean; a disabled mode names its block in text.
- [ ] No tool name, JSON or raw resistance value appears on the canopy card, honesty panel or receipt; efficacy is stated in words ("about 55 of 100").
- [ ] Acres is bounded and defaults to the field; cost, PHI and day units are labelled at every step.
- [ ] Review shows the price beside the honest control range, and the receipt repeats it rather than claiming safety.
- [ ] At 360 px no horizontal overflow, axe clean with the drawer open; a test names the "treated - residual risk remains" copy.

## Core dependencies (out of scope)

- Pressure math, the separate harvest-time sclerotinia path for soybean, and wetness thresholds.
- The 380-degree-day band (advisory today), the threshold formula and resistance constants.
- How grade loss and mycotoxin-style quality settle at each outlet.
