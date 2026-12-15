# Cover crop mixes (crimson clover / rye / radish) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-15-cover-mix.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a cover stand already publishes biomass, a spring termination window and the $5,000/ac service credit, and the companion ribbon explains the nitrogen hand-off, but the "no elevator sale" promise, the Soil Service receipt, the blend/soil-goal choice and the next-crop effect chips have no player surface.

## What the prompt asks for

- Plan covers as part of a rotation, never as a cash crop.
- Make the payoff legible: a soil-service credit plus a nitrogen credit, rotation quality and weed suppression carried into the following crop.
- Time seeding to the autumn window and termination or grazing to spring biomass.
- Watch biomass and nitrogen potential grow, then see the effects land on the next crop.
- Teach that "harvest" for a cover means termination, not a saleable lot.
- Guided Farm: a Cover crop field card with a biomass meter, a Soil Service receipt card and a "No elevator sale" banner.
- Manual: the crop guide record, interseed work order, terminate and graze actions, and a soil-effects panel on the following crop.
- AI cockpit: blend, seeding and termination decisions with the service-credit posting and next-crop effects shown in the transcript.
- Honest failure: late termination, winterkill, blocked grazing and any attempted sale explained in one sentence.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cover field card with biomass meter | partial | no | no | A compact row shows stage, kg/ha biomass, service credit and window (`field-pass-planner.tsx:173-199`) fed by `coverMix` (`observe-views.ts:3465-3485`); no bar, no banner, no dedicated card. |
| "No elevator sale" framing | no | no | no | The catalog has no price (`cover_mix.json:50`) and there is no player copy; a harvest attempt would only reach the generic `UNPRICED_CROP` line (`language.ts:334`, `registry-work-order-harvest.ts:320-332`). |
| Interseed work order with blend and rate | partial | partial | no | `plant_intercrop` exists with the fixed 70/16/7 blend (`intercropping.ts:31,71-84`; `cover_mix.json:24-40`), but it is uncurated, so it appears only through the specialist fallback (`action-catalog.ts:2656-2688`). |
| Termination window and late warning | partial | no | no | The window day 60-151 is shown (`field-pass-planner.tsx:190-196`, `observe-views.ts:3476-3481`) but the engine does not enforce it and no late-termination warning exists. |
| Terminate and graze actions | partial | partial | no | Terminate is curated (`action-catalog.ts:269-277`); `graze_cover_crop` exists as a tool (`intercropping.ts:49-56`) but has no curated card and demands a herd (`intercropping.ts:559-563`). |
| Soil Service receipt, itemized | no | no | no | Termination posts the ledger credit (`crop-operations.ts:1518-1565`) and scoring reads it (`scoring.ts:1187-1211`), but no receipt projects the lines; only the expected catalog figure shows (`field-pass-planner.tsx:184-188`). |
| Nitrogen credit as a labelled range before seeding | no | no | no | The 38 lb/ac catalog credit (`cover_mix.json:49`) is scaled by biomass at termination (`crop-operations.ts:1464-1485`); no pre-seeding range or settled receipt line exists. |
| Next-crop effect chips | partial | no | no | The N planner lists a cover credit (`crop-desk.tsx:1253-1262`) and the rotation hint says "legume N credit possible" (`crop-plan.ts:528-531`); no "from your cover" chip on the next crop. |
| Grazing with herd picker and residue floor | partial | partial | no | Tool exists (`intercropping.ts:254-420`), the 800 kg/ha residue floor is enforced (`intercropping.ts:101-104,329-338`), but no cover card offers it. |
| Crop guide explains what a cover earns | partial | partial | no | One glossary sentence (`glossary.ts:65-70`); the crop guide is generic (`crop-desk.tsx:1686-1740`). |
| Service credit and next-crop effects in the AI trace | no | no | partial | The transcript lists calls (`RunDetail.tsx:642-669`); `plant_intercrop` groups under crops (`decision-trace.ts:68`) but `graze_cover_crop` groups as "other" (no prefix in `decision-trace.ts:20-96`). |

Legend: yes = the surface carries the requirement end to end; partial = a projection or control exists but the decision is incomplete; no = nothing player-facing exists; every evidence cell names the component, module or route.

## Gaps

- The "this crop feeds the next one" promise has no banner and no explanation anywhere; the only cover-specific copy is a glossary sentence (`glossary.ts:65-70`).
- The $5,000/ac service credit is shown as an expected catalog figure in a stone/weed planner (`field-pass-planner.tsx:184-188`), not as a settled receipt after termination, even though the ledger posting is real (`crop-operations.ts:1518-1565`).
- The settled nitrogen credit is banked into the soil (`crop-operations.ts:1464-1485`) and the cover year is recorded with a yield (`crop-operations.ts:1486-1493`), but no UI shows the settled lb/ac against the range.
- Weed suppression is real (`crop-operations.ts:1507-1510`) and invisible; there is no weed-pressure chip on the next crop.
- The +2% preceding-legume quality credit is engine-only (`field-history.ts:69-88`); the UI only prints the generic legume hint (`crop-plan.ts:528-531`).
- There is no blend picker and no soil-goal selector: the blend is fixed at rye 70 / clover 16 / radish 7 (`cover_mix.json:24-40`, `intercropping.ts:71-84`), so "I need nitrogen" versus "I need weed suppression" can only be advisory copy unless the catalog grows goals.
- Seeding date is a generic plant-form field; the autumn window is shown only inside the Guided season wizard (`season-plan.ts:106-119`), not as a restricted picker on the action.
- Interseed and graze are discoverable only through the specialist fallback or the companion ribbon (`field-desk.tsx:445-500`), and the ribbon disappears for a whole-field cover with no `intercropCompanion`.
- Termination is labelled "Terminate a crop - End a stand early" (`action-catalog.ts:270-277`), not "Harvest the cover", so the core metaphor is missing.
- The termination window is a recommendation, not a rule: nothing warns that late termination lets rye set seed or delays the next crop.
- A cover lot cannot be sold, but a player who looks for a Sell button gets no explanation; the market simply has no price (`cover_mix.json:50`).
- The AI cockpit shows no service-credit posting or next-crop effect; cover grazing is misfiled as "other" in the decision trace.

## Proposed UX

- **Cover card on the field.** A banner "No elevator sale - this crop feeds the next one", a biomass bar with its number, the stage, a nitrogen-potential range, the service credit, the termination window and one primary verb that changes with stage: Seed cover -> Graze / Terminate -> Receipt.
- **Blend picker.** Species rows with role and seed rate, plus a soil-goal selector ("I need nitrogen", "I need weed suppression", "I need compaction relief") that explains trade-offs; where the blend is fixed, say so and show the fixed 70/16/7 mix rather than pretending to choose.
- **Termination planner.** Date, biomass, expected N range, rye seed-set risk and any conflict with the following crop's planting date; a plain early-versus-late sentence.
- **Soil Service receipt.** An itemized card after termination - nitrogen banked, soil service dollars, weed suppression, rotation quality - each with an icon, a one-line explanation and where it lands; the same card posts to the inbox with "Plan the next cover".
- **Next-crop chips.** "N 42 lb/ac from your rye cover", "Weed pressure down from your cover", "Quality +2% from your legume" on the following crop card, each with a source label and unit.
- **Sale attempt explained.** If a cover lot is ever presented to a market surface, replace the price with "Cover crops don't go to the elevator - their value is credited to the soil and the next crop."
- **Grazing card.** Herd picker limited to herds with available forage days, a days stepper bounded by the 800 kg/ha residue floor, and the manure return line; disabled with "Requires a herd" and a link when none exists.
- **Guide entry.** "What a cover earns": nitrogen, soil service, weeds, rotation - four rows, each with an icon and a unit.
- **AI cockpit.** Read-only rows for blend, seeding, graze and termination with the service credit and next-crop effects beside the tool call.
- Primary flow: see the field suggestion -> pick the blend or accept the fixed mix -> seed in the autumn window -> watch biomass through winter -> terminate in spring with the trade-off shown -> read the receipt -> plan the next crop with the chips.

## Data and server needs

- Project nitrogen-potential, stage, next tool and the termination window from the cover stand; `coverMix` already carries biomass, stage, service credit and window (`observe-views.ts:3465-3485`).
- Add the settled N credit and the posted service credit to the inbox/ledger receipt view; the ledger memo and reader exist (`ledger.ts:142`, `scoring.ts:1187-1211`).
- Expose the weed-seedbank effect and the predecessor-legume quality credit on the next-crop view (`crop-operations.ts:1507-1510`, `field-history.ts:69-88`).
- Curate `plant_intercrop` and `graze_cover_crop` in the action catalog with herd and drill pickers (`intercropping.ts:31,49-56`).
- Keep the blend fixed unless the catalog gains per-species goals; a soil-goal selector can be advisory copy without new state.
- Add a late-termination warning and a next-planting-date conflict to the termination preview.
- Map `graze_cover_crop` to a domain in the decision trace and show service-credit postings in the cockpit timeline (`decision-trace.ts:20-96`).
- Publish the winterkill outcome when it exists; today the receipt can only show the reduced biomass and credit.

## Accessibility

- The biomass bar always shows its text value; colour is never the only signal.
- Full keyboard path through the blend rows, date, Review and receipt; `ActionDialog` traps focus and Escape returns it (`action-dialog.tsx:137,217-230`).
- Effect icons have text labels, and the receipt reads line by line to a screen reader with units.
- Reduced motion removes the growth animation but keeps the numeric changes.
- Species chips and the soil-goal options are at least 44 px targets and the card fits 360 px in one column.
- The N range is announced as "estimate, 30 to 45 pounds per acre" and the settled line as "settled, 42 pounds per acre".

## Player mental model and learnability

- **Prerequisites:** the student can plan a rotation and read a field card; no market knowledge is needed because a cover has no sale lot.
- **Likely misconception:** every crop ends in a sale. The banner and the absent Sell button must make termination the harvest.
- **First success:** seed rye in the autumn window, terminate in spring, and read the receipt that credits nitrogen, weeds and dollars to the next crop.
- **Teaching order:** what a cover is for, the seeding window, biomass and N potential, termination timing, grazing, then reading the receipt on the next crop.
- **Safe practice:** the first cover is a guided rye-only blend with one terminate step, and the planner shows early-versus-late trade-offs before confirming.

## Usability risks

- **Looking for a Sell button** - prevention: the cover card has no price and says why; recovery: the explanation points to the soil and next-crop chips.
- **Terminating too late** - prevention: the planner warns about rye seed-set and a delayed next planting; recovery: the receipt shows the reduced benefit and a weed-pressure chip.
- **Grazing without a herd** - prevention: the action is disabled with "Requires a herd" and a link; recovery: the herd panel opens from the same card.
- **Expecting a bigger credit than the biomass earned** - prevention: the receipt itemizes each effect and the pre-seeding range was labelled; recovery: winterkill or low biomass is explained in one sentence with the reduced credit.
- **Trust risk: the nitrogen range read as a settled credit** - prevention: every pre-termination figure is labelled a range and the receipt shows the settled number beside it; recovery: the receipt explains any shortfall.

## Emotional experience and pacing

- **Before:** stewardship curiosity - farming the soil, not the elevator.
- **During:** quiet watching, a biomass bar rising over winter, then a termination decision with a real trade-off.
- **After:** the small pride of a receipt that pays the next crop.
- **Peak and ending:** the Soil Service receipt is the peak; the next crop's inherited chips are the ending. Remove the feeling that the cover year was idle.

## Juice and feedback moments

- **Termination posts** (level 3): the receipt lands in the inbox and its line items tick onto the next crop's chips; reduced motion: the receipt appears fully posted; sound: opt-in soft stamp.
- **Biomass grows** (level 1): the bar advances with its numeric value; reduced motion: the same numbers; sound: none.
- **Blocked sale attempt** (level 1): the explanation card appears in place of a price; reduced motion: same; sound: none.

## Open questions

- Does a receipt with four effect lines teach the value better than a single "cover bonus" number?
- Is the early-versus-late termination trade-off concrete enough to be a real choice?
- Should grazing be offered in the first cover season, or wait for the first receipt?

## Acceptance criteria

- [ ] A student can explain what a cover crop earns without ever seeing a sale.
- [ ] The service receipt lists each effect and where it lands.
- [ ] No UI ever offers a Sell action for a cover lot, and any attempted sale is explained.
- [ ] Early-versus-late termination trade-offs are previewed before confirmation.
- [ ] Grazing is discoverable when a herd exists and clearly disabled with a reason otherwise.
- [ ] The next crop visibly shows the effects it inherited, with source and unit.
- [ ] The flow is completable with a keyboard only.
- [ ] Blend, drill, herd and implement are pickers; no player surface asks for a typed entity id.
- [ ] Seed rate and grazing days are bounded, unit-labelled and defaulted to a safe value.
- [ ] The nitrogen credit is shown as a labelled range before seeding and as a settled line on the receipt.
- [ ] The blend rows and receipt fit 360 px without horizontal overflow and are axe clean.
- [ ] Every effect chip on the next crop names its source ("from your rye cover") and its unit.

## Core dependencies (out of scope)

- Biomass-driven nitrogen credit, weed-pressure reduction and rotation quality must be exposed by the server to be shown honestly.
- Grazing needs herd interaction; a no-herd persona cannot use it.
- Residue decay and the per-field-year service-credit watermark are engine-side bookkeeping the UI can only display.
- A multi-species blend with per-goal rates needs catalog support; today the 70/16/7 mix is fixed.
