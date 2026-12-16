# Potato late blight wet canopy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/65-potato-late-blight-wet-canopy-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine computes a weather-and-rotation blight pressure, uses it at harvest for grade and value, and publishes a fungicide-window alert, while the Pest desk offers generic scouting, spraying and resistance history - but the blight pressure itself never reaches a player surface, and no dialog says whether a spray lowers it or merely protects.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/65-potato-late-blight-wet-canopy-farmer.e2e.ts` · 11 expected · 3 unexpected · 0 flaky · 182 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The field readout shows wet-canopy days, prior-potato history and blight pressure… | gap holds | gap: there is no Blight card - no wet-canopy day counter, no prior-potato history and no blight pressure band on the Pest desk; PB-2: the pressure is a rain-only daily snapshot with no accumulation or leaf-wetness input, and PB-6: the rotation term treats potato four seasons ago as last season [assertion: Error: expect(locator).toBeVisible() failed] |
| Pressure is described as a weather-driven estimate with its inputs, and a scout record… | gap holds | gap: no blight pressure readout exists to label as an estimate; scouting is a generic pest-record list with no pressure check offered; PB-7: the persisted pressure is only visible through the spray-window alert and the cure forecast, and the harvest fallback can substitute a different quantity [assertion: Error: expect(locator).toBeVisible() failed] |
| The spray dialog states honestly whether the pass lowers the stored pressure or only… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Crop protection' }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Crop protection' }) resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-65-p-dea21--value-is-shown-afterwards-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-65-p-dea21--value-is-shown-afterwards-/error-context.md) |
| The harvest summary and the sale ticket attribute the blight quality effect once, with… | gap holds | gap: the crop and market desks show no blight-attributed quality line, so the grade and price cannot be reconciled against it; the cure forecast is published and never rendered; PB-3: the potato outlet matrix promises refusals the settlement does not apply, and PB-5: the cure outcome's 30-day loss is computed but never consumed [assertion: Error: expect(locator).toBeVisible() failed] |
| A back-to-back potato planting warns with the rotation reason before it is confirmed | gap holds | gap: the planting dialog has no rotation warning - a back-to-back potato planting is not identified with a reason before confirm; PB-6: the rotation term is years-blind, so the engine itself cannot tell last season from four seasons ago [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON, product id or mode-of-action code appears on the spray surface;… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Crop protection' }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Crop protection' }) resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-65-p-c681d-ld-and-product-are-pickers-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-65-p-c681d-ld-and-product-are-pickers-/error-context.md) |
| The spray rate is bounded to the label, unit-labelled and defaulted to the label rate,… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Crop protection' }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Crop protection' }) resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-65-p-0383b-t-the-input-when-it-clamps-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-65-p-0383b-t-the-input-when-it-clamps-/error-context.md) |
| The preview shows cost, window position and the honest effect line before Confirm, and… | gap holds | gap: no spray preview names the cost, the window position or the effect line, and no receipt repeats the persisted pressure; the window is recorded only when the persisted pressure is at least 0.3, so the preview would depend on a value the player cannot see (PB-7) [assertion: Error: expect(locator).toBeVisible() failed] |
| The pressure band is labelled an estimate with its inputs everywhere it is shown; a… | gap holds | gap: no pressure band is shown at all; the pest details fall back to an em dash for an unpublished pressure instead of an unavailable state; PB-2: the pressure has no published inputs to label, and two blight authorities (the pest profile and the crop-quality helper) coexist unreconciled [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the card and dialog do not overflow horizontally, targets are 44 px, and axe… | gap holds | gap: no blight spray dialog exists to open, and the shared button size is h-8 (32 px), below the 44 px target [assertion: Error: every target is at least 44 px tall] |
| A test names the behaviour: the spray dialog distinguishes "lowers" from "protects" and… | gap holds | gap: no spray dialog distinguishes "lowers" from "protects", and no receipt carries a persisted pressure to match; PB-1: the engine never lowers the persisted pressure from a spray, so the honest line today would always be "protects only" [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The spray dialog states honestly whether the pass lowers the stored pressure or only…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Crop protection' }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Crop protection' }) resolved to 2 elements:.
- **New truth** - `No raw tool name, JSON, product id or mode-of-action code appears on the spray surface;…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Crop protection' }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Crop protection' }) resolved to 2 elements:.
- **New truth** - `The spray rate is bounded to the label, unit-labelled and defaulted to the label rate,…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Crop protection' }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('heading', { name: 'Crop protection' }) resolved to 2 elements:.



### Notes

- 3 tests fail on one strict mode violation: `getByRole('heading', { name: 'Crop protection' })` resolved to 2 elements - `<h2 class="font-medium">Crop protection</h2>` (aka `getByRole('heading', { name: 'Crop protection', exact: true })`) and `<h2 class="font-medium">Crop protection labels</h2>`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A Blight card on the potato field: consecutive wet-canopy days, canopy hours, temperature band and a pressure reading with a plain band (Low, Watch, High).
- Rotation memory: prior potato seasons raise pressure and the card says so before the seed goes in.
- An honest intervention: a spray or resistant variety changes something the player can see - or the card says exactly what changed and what did not.
- Pressure carried into quality: the quality factor reaches the harvest grade, cure outcome and sale ticket, reconciled once.
- A spray dialog with field picker, product and mode of action, rate bounded to the label, window position, resistance warning, cost and an honest effect line (`lowers pressure` versus `protects only`).
- A receipt in the dialog with field, product, MoA, rate, window day, cost and the persisted pressure before/after.
- A history strip of prior potato seasons with pressure at harvest and grade.
- Scouting as the in-game check on an estimate; an unscouted field marked, not silently assumed clean.
- Warnings: wet days stacking, pressure crossing High, window closing, back-to-back potatoes.
- Accessibility: band as text and icon, pressure number beside it, units (days, canopy hours, °C, %, $), reduced motion snap, plain-language blight/canopy/cure, keyboard path, 360 px stacking, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Blight pressure read with band | no | no | no | `potatoBlightPressure` is engine-side (`crop-quality.ts:62-103`) and persisted (`agronomy.ts:1549-1578`); the only projections are the potato cure forecast (`observe-views.ts:3495-3540`) and the harvest settlement (`crop-completion-harvest.ts:1115-1195`), neither read by the client |
| Wet-canopy days and canopy hours | no | no | no | No counter is published or shown; the leaf-wetness threshold is a pest-profile field (`pests.ts:413-426`) with no accumulated display |
| Temperature band | partial | partial | partial | The weather strip shows each day's low/high and band (`weather-strip.tsx:40-55`); nothing relates it to blight |
| Prior potato seasons as pressure | no | no | no | `priorPotatoSeasons` is folded into pressure (`crop-quality.ts:95-97`) from history (`agronomy.ts:1556`); the crop desk shows generic history rows (`crop-desk.tsx:1818-1830`) but never the blight consequence |
| Pressure labelled an estimate with inputs | no | no | no | The source line the prompt asks for does not exist |
| Spray dialog with product, MoA, rate | partial | partial | partial | The Pest desk offers `spray/release/wait` options (`pest-desk.tsx:1444-1480`) and `spray_field` takes `product_id` and `rate_l_ac` (`action-catalog.ts:233-242`); the rate input has no label maximum (`action-fields.ts:544-556`) though the desk knows it (`pest-plan.ts:481,534-560`) |
| Window position (day 4 of 9) | partial | partial | partial | The engine alert carries `windowStartDay` and `deadlineDay` (`pests.ts:1376-1440`) and appears in the alerts tab (`observe-alerts.ts:1393-1412`); the dialog shows only stage susceptibility (`pest-desk.tsx:1544-1553`) |
| Honest effect line (lowers vs protects) | no | no | no | The options card estimates preventable loss (`pest-plan.ts:1384-1440`) but never distinguishes a persisted pressure drop from a protective pass |
| Resistance warning and history | yes | yes | partial | Same-mode factor and last spray are shown (`pest-desk.tsx:1600-1640`), with a resistance-history section (`pest-desk.tsx:1125-1135,1749-1800`) and mode meter (`pest-plan.ts:337-405`) |
| Scout as the in-game check | yes | yes | partial | A scout action exists (`action-catalog.ts:243-250`) and the pressure record is scouted (`pest-plan.ts:1245-1320`) |
| Variety blight trait | partial | partial | no | The variety table shows a generic disease-resistance percent (`crop-desk.tsx:1142-1168`); no blight trait is named |
| Harvest quality line and cure outcome | partial | no | partial | `cureForecast` is published (`observe-views.ts:3495-3540`) and never rendered; the field performance card lists grade and moisture but no blight line (`crop-desk.tsx:1376-1520`) |
| Sale ticket reconciles the quality | partial | partial | partial | The market depth quality detail shows grade and discount (`market-depth.tsx:107-213`); nothing attributes the grade to blight |
| History strip of potato seasons | no | no | no | No per-crop season pressure/grade tiles exist |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- The weather-driven `blightPressure` never leaves the engine observation: `cureForecast` is projected (`observe-views.ts:3495-3540`) and unused, and no pest row displays it (`pest-plan.ts:1269-1320` joins only scouted `pestPressure`).
- The Pest desk's potato row shows the scouted pressure or nothing (`pest-plan.ts:1269-1320`, `pest-desk.tsx:1550-1560`); the blight estimate with its inputs is absent, so an unscouted field is neither marked pressurised nor clean.
- Rotation memory is invisible before planting: the prior-season penalty is engine-only (`crop-quality.ts:95-97`).
- No window position is shown in the dialog even though the alert already computes start and deadline (`pests.ts:1400-1430`).
- The spray rate is `min: 0` with no maximum (`action-fields.ts:544-556`) while the product label maximum is available (`pest-plan.ts:481,534-560`), so a rate above the label is only refused after submission.
- The dialog has no honest effect line; a protective pass that leaves the stored pressure unchanged would read as a broken game.
- No persisted pressure is shown after a pass; the receipt is the generic action receipt (`action-dialog.tsx:997-1080`).
- The harvest quality effect is unattributed: the yield-limiter list publishes advisory bands for corn rootworm and fusarium only (`observe-views.ts:3313-3340`), not potato blight.
- No history strip exists for prior potato seasons with pressure and grade.
- The glossary has entries for pests and mode of action (`glossary.ts:668-672`) but none for `late blight`, `canopy hours` or `cure`.

## Proposed UX

- **Blight card** at the top of the Pest desk when a potato stand is selected: a horizontal pressure gauge with Low / Watch / High bands and the number beside it, `6 wet days · 41 canopy hours · 14-22 °C`, and one source line in plain words: `3 mild wet days this week + potatoes here 2 years ago`. A `scout to check` link sits on the same line because the pressure is an estimate.
- **Rotation strip** under the card: four season tiles, each with the potato mark, pressure at harvest and grade; a back-to-back tile is outlined with `potatoes last year - pressure starts higher`.
- **Spray dialog** opened from the card: field picker (name, acres, potato years, current band), product select with its mode of action named, a rate stepper bounded to the label with the unit chip and the clamp reason written under it, and a window ribbon `day 4 of 9 · closes day 148`.
- **Effect block above Confirm**: `Pressure High 72 -> Watch 48 (the engine lowers stored pressure)` or `Protects only: this pass does not lower stored pressure - it slows the next rise`, the cost, the resistance note and the label/withdrawal state.
- **Receipt in the dialog**: field, product and MoA, rate, window day, cost and the persisted pressure before/after, with `Spray another field`.
- **Harvest summary line**: `Blight pressure High for 21 days · quality factor 0.71 · grade B · cure 14 days` with `Why?` expanding to the wet-day count and the sprays recorded.
- **Sale ticket**: one blight line with the grade effect and the price, settled once.
- **Empty state**: `No blight pressure on this field. Potatoes after a wet stretch will bring it back.`

## Data and server needs

- The persisted blight pressure with its inputs (wet days, canopy hours, temperature band, prior potato seasons) on the field observation, plus a band word and a `estimate` basis (`crop-quality.ts:62-103`).
- The fungicide window as a structured block on the Pest desk row: start day, deadline, pressure, action pressure (`pests.ts:1376-1440` already builds it for the alert).
- An effect projection for a spray: whether the engine mutates stored pressure, and by how much, or an explicit `protects only` (`crop-completion-harvest.ts:1115-1195` shows the timing adjustment that really settles).
- The rate maximum and product metadata per crop at the input (`pest-plan.ts:481,534-560`).
- A per-field season history of pressure at harvest and grade for the rotation strip (`fieldHistory` stores crop, year and yield only, `field-history.ts:6-12`).
- The cure forecast and blight quality factor on the harvest summary (`observe-views.ts:3495-3540`).
- An attributed sale line from the settled grade effect, not a recomputed one.

## Accessibility

- Keyboard path: Blight card -> Spray -> product select -> rate stepper -> Review -> Confirm, with Escape closing behind a discard guard when the rate changed and focus returning to the card.
- Bands are text and icon as well as colour, with the pressure number always beside the band.
- Units are consistent: days, canopy hours, °C, percent pressure and dollars, in tabular figures.
- Reduced motion: the gauge snaps to its value and the harvest grade flips without a reel.
- Plain language for `late blight`, `canopy hours` and `cure`, added to the glossary.
- At 360 px the gauge, counter and dialog fields stack in one column with no horizontal overflow, and product rows and Confirm are 44 px targets.
- The accessible names contain the visible band and count; axe is clean with the spray dialog open.

## Player mental model and learnability

- **Prerequisites:** moisture favours plant disease, and potatoes are susceptible.
- **Likely misconception:** "Spraying always lowers the disease number" - the correction is that a spray may protect the canopy while stored pressure stays put, and the harvest grade is the real settlement.
- **First success:** reading the source line and predicting a rise after three wet days.
- **Teaching order:** wetness -> pressure -> band -> scout -> window -> spray -> grade -> rotation.
- **Safe practice:** practice mode with a small potato field; scouting costs no spray and the first spray is previewed against the resistance check.

## Usability risks

- **A spray that does not change the number reads as broken** - prevention: the effect line distinguishes `protects` from `lowers` before the pass and the post repeats the persisted value; recovery: the harvest line shows whether the protection paid.
- **Pressure is read as a confirmed diagnosis** - prevention: label it a weather-driven estimate with its inputs and offer a scout record as the check; recovery: the scout record and harvest grade settle it.
- **Rotation memory is forgotten between seasons** - prevention: the history strip sits on the card before planting; recovery: the planting dialog warns on back-to-back potatoes with the reason.
- **The spray button is disabled with no reason** - prevention: the disabled control carries `window closed - reopens at flowering, estimated 6 days` and Scout stays enabled beside it; recovery: the refusal is journaled with the window state.
- **The rate above the label is only caught on submit** - prevention: the input clamps to the label with the reason; recovery: the dialog keeps the typed value and shows the capped one.
- **A missing reading is read as zero pressure** - prevention: `pressure not read` with an unavailable band; recovery: scouting fills it.

## Emotional experience and pacing

- **Before:** watchfulness - the weather is doing something and the player suspects it.
- **During:** a tense, deliberate spray decision with a cost and a window.
- **After:** the quiet satisfaction of a protected crop, or the honest sting of a poor grade - never a shrug.
- **Peak and ending:** the peak is the timely spray inside the window; the ending is the graded sale that shows what the season was worth. Remove panic-spraying pressure and hidden-number frustration.

## Juice and feedback moments

- **Pressure band rises after wet days** (level 2): the gauge steps from Watch to High with the band name spelled out and the source line updating; reduced motion: final band; sound: soft rain, opt-in.
- **Spray recorded inside the window** (level 2): the pass stamps on the card and the cost posts; reduced motion: static stamp; sound: a short spray hiss, opt-in.
- **Harvest grade posts** (level 3, milestone): the grade letter and price settle together with the quality line itemised; reduced motion: final values; sound: one quiet warm note, opt-in.

## Open questions

- Should pressure be a 0-100 number with bands, or bands alone with the number one layer down?
- How do we teach "the spray protects, not cures" without making spraying feel pointless?
- What visual makes rotation memory feel like memory rather than a penalty?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field readout shows wet-canopy days, prior-potato history and blight pressure before any treatment decision.
- [ ] Pressure is described as a weather-driven estimate with its inputs, and a scout record is offered as the check.
- [ ] The spray dialog states honestly whether the pass lowers stored pressure or only protects, and shows the persisted value afterwards.
- [ ] The harvest summary and sale ticket attribute the blight quality effect once, with grade and price reconciled.
- [ ] A back-to-back potato planting warns with the rotation reason before it is confirmed.
- [ ] No raw tool name, JSON, product id or mode-of-action code appears on the spray surface; field and product are pickers.
- [ ] The spray rate is bounded to the label, unit-labelled and defaulted, with the reason written at the input when it clamps.
- [ ] The preview shows cost, window position and the honest effect line before Confirm, and the receipt repeats the persisted pressure.
- [ ] The pressure band is labelled an estimate with its inputs everywhere; a missing readout is not shown as zero.
- [ ] At 360 px the card and dialog do not overflow horizontally, targets are 44 px, and axe is clean with the dialog open.
- [ ] A test names the behaviour: the dialog distinguishes `lowers` from `protects` and the persisted pressure matches the receipt line.

## Core dependencies (out of scope)

- The blight pressure curve, quality factor, timing adjustment and cure outcome are engine calibration (`crop-quality.ts`, `crop-completion-harvest.ts`); the UI displays them and never recomputes.
- Whether a spray or variety mutates persisted pressure is engine behaviour; where it does not, the UI must say so instead of animating a fake drop.
- Pest settlement economics at harvest and the market price ladder are engine authority.
- Where the engine does not publish a counterfactual run, the recap shows only the actual season and labels any comparison as a summary, not a simulated alternate.
