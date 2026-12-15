# Irrigation window, stage weights and energy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-04-irrigation-window-and-energy.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water & Energy desk already has a cross-field irrigation planner sorted by stage weight then driest soil, a peak-window badge, per-field soil water, stress, source tariff and a refusal, a stage-window block, pivot uniformity, a sensor-confidence card with an "advice is an estimate" note, today's kWh and cents, and a settled per-field irrigation receipt; but days left in the window are not published, there is no stage sentence or closing warning, the amount slider is unbounded and not stage-defaulted, the energy estimate omits pump efficiency, and there is no month-to-date energy meter.

## What the prompt asks for

- Turn irrigation into a readable daily loop: need, window, stage weight, source, cost, outcome.
- Make crop stage legible: flowering needs a pass far more than emergence, and the game says so.
- Show the energy bill per source before commitment and post it once after.
- Warn when the window is closing, the soil is too wet, the pivot is uneven or sensor advice is uncertain.
- Teach that advice is advice: sensor guidance is noisy and can be wrong, so check the field.
- Provide a planner table, a stage card, an irrigation dialog, a pivot panel, a sensor advice card with a confidence chip, an energy meter and an empty state.
- Bound the amount by the field's deliverable millimetres with the stage-suggested marker on the track and the unit beside the value.
- Default the dialog to the suggested field, the cheaper available source and the stage-suggested amount.
- Receipt on settled mm, litres, kWh, cents, stage weight and soil water after; deal line on the confirm button.
- Warn on window closing, saturation, wilting point, uniformity below 85%, low sensor confidence and near annual limit.
- Never hide the stage-weighted benefit difference or the source cost difference.
- Recover from no right, well capacity, used limit, saturated soil, poor uniformity and burst.

## Current UX support

Legend: yes = the surface does the player-facing job today; partial = something adjacent exists but the job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Planner with stage, weight, soil, stress, source, pass | yes | partial | no | `Irrigation planner` table with `×N peak` badge, soil water / capacity, stress, source · tariff, Irrigate (`water-desk.tsx:1428-1545`); rows sorted by stage weight then driest (`water-plan.ts:1102-1182`) |
| Stage explained in a sentence | partial | partial | no | Stage badge, window days and a note `In peak water window · stage weight N` (`irrigation-pass-wizard.tsx:724-753`, `water-plan.ts:342-403`); no "Flowering - water now protects the most yield" |
| Days left in the window | no | no | no | Explicitly not published (`water-desk.tsx:1431-1434`, `water-plan.ts:1096-1100`); the engine publishes window length only (`water-rights.ts:877-900`) |
| Energy per source before commit | partial | partial | no | Wizard estimate shows kWh and cents (`irrigation-pass-wizard.tsx:402-417`, `water-plan.ts:295-330`); source comparison table (`:754-816`); today's pass energy posted (`water-desk.tsx:679-685`) |
| Energy meter, month to date | no | no | no | Only today's passes, kWh and cents from irrigation event records (`water-desk.tsx:299-332`, `:679-685`) |
| Pivot uniformity visible | yes | partial | no | Pivot panel with `clog risk` / `uneven` / `good` and a gauge (`water-desk.tsx:1096-1154`); uniformity also on the service row (`:1621-1633`) |
| Sensor advice labelled with confidence | partial | partial | no | Sensor confidence card with a gauge and the note "Sensor advice is an estimate, not truth" (`water-desk.tsx:1710-1767`); no confidence chip on the advice itself, and `schedule_irrigation` is a specialist form (`crop-animal-expansion.ts:293-...`) |
| Bounded amount with stage marker | no | no | no | Slider 0-100, default 12 mm (`irrigation-pass-wizard.tsx:121`, `:601-628`); stage weight is text, not a marker |
| Dialog defaults are decisions | no | no | no | Field defaults to the first field (`:120`), source to well when present (`:148-149`), never the cheaper or highest-stage |
| Receipt with settled numbers | partial | partial | no | Wizard footer repeats the year's settled ML, kWh, cents and last pass (`irrigation-pass-wizard.tsx:449-460`); the action receipt is generic (`action-dialog.tsx:883-981`) |
| Deal line on confirm | no | no | no | The confirm label is `Do it` (`action-dialog.tsx:432`); the wizard confirm is `Open irrigation form` (`irrigation-pass-wizard.tsx:541`) |
| Warnings: window, saturation, wilting, uniformity, sensor | partial | partial | no | Wizard warnings cover burst, freeze and winterisation (`:254-269`); saturation and wilting only arrive from the engine gate (`water-rights.ts:689-721`); no closing or confidence warnings |
| Refusal with next action | partial | partial | no | Engine gate alert with code, reason and enabling action (`irrigation-pass-wizard.tsx:479-511`, `observe-alerts.ts:3314-3346`); missing UI copy for several codes (`language.ts:3-376`) |

## Gaps

- No closing-day projection: `days left in window` is absent by design from the planner (`water-plan.ts:1096-1100`), so the "window closing in 2 days" warning cannot fire even though the engine knows the stage and calendar (`water-rights.ts:877-900`).
- No stage sentence or multiplier explanation in words; the weight is a numeric badge (`water-desk.tsx:1479-1491`) and a note (`irrigation-pass-wizard.tsx:742-744`).
- The energy estimate omits pump efficiency: `energyRate` reads a `kwhPerMl` record (`irrigation-pass-wizard.tsx:90-97`, `:160`) while the settled bill divides by `pumpEfficiency` (`water-rights.ts:792-808`, `:1858-1877`). The preview understates kWh and cents by roughly 1/0.65.
- The source tariff in the wizard is the first matching record's (`irrigation-pass-wizard.tsx:157-159`), not the chosen source's.
- No month-to-date energy meter; the desk shows only today's passes and the season water budget (`water-desk.tsx:679-685`, `:625-657`).
- The pivot panel is read-only: `inspect_pivot` (with its `service` flag) is a specialist action (`field-work.ts:501-560`), not a `Service pivot` button on the gauge.
- Sensor confidence is disconnected from the advice: the card lists sensor ids and a gauge (`water-desk.tsx:1710-1767`) but the `schedule_irrigation` advice never carries its confidence chip or a `verify in the field` hint.
- The amount slider is not bounded by deliverable mm and has no stage marker (`irrigation-pass-wizard.tsx:601-628`); a request above capacity is only refused later by the engine (`water-rights.ts:749-769`).
- Defaults are not decisions: the first field and the well are chosen regardless of stage weight, dryness or price (`irrigation-pass-wizard.tsx:120`, `:148-149`).
- The planner's Irrigate button opens the form with no mm prefill (`water-desk.tsx:1518-1536`), so the stage suggestion is lost at the hand-off.
- No irrigate-specific deal line in the summary builder (`action-summary.ts:414-443` shows only acres and volume).
- The wizard has no receipt stage; it closes and opens the generic form (`irrigation-pass-wizard.tsx:271-286`).

## Proposed UX

- **Daily planner strip** above the table: `Today's water: 2 fields worth irrigating · Field 2 flowering ×1.5 · 14 mm suggested · River 880¢ cheaper than well`. Fields below the fold keep the full table.
- **Planner table** stays one row per field but adds a stage sentence in the Stage cell (`Flowering - protects the most yield`), a suggested mm column with the unit, and a `days left` chip that reads `not published` honestly until the engine projects a closing day.
- **Stage card** in the field detail: crop, days in stage, the sentence, the weight bar and the crop's peak stages as chips (`irrigationWindowAdvice` already returns `peakStages`, `water-rights.ts:877-900`).
- **Irrigation dialog** keeps Field → Amount → Review. Amount: slider bounded by the field's deliverable mm with a stage-suggested marker and the unit beside the value; source: two cards with `today's cents` and `% reliable`; defaults: highest stage weight, then driest, then cheaper available source.
- **Deal line** on Review: `Field 2 - flowering - 14 mm - 92 kWh - 1,012¢ - soil 38% after`.
- **Receipt**: settled mm, litres, kWh, cents, stage weight, soil water after and any clamp, with `Do another field` / `Done`; the planner row behind it updates at the same time.
- **Energy meter**: today and month-to-date kWh and cents split by source, with the last settled bill and the tariff used.
- **Sensor advice card**: recommendation plus a `High` / `Medium` / `Low` confidence chip, the reading age, and `verify in the field`; low confidence renders the suggestion as a question, not an imperative.
- **Pivot panel**: uniformity gauge with a word grade, clog risk, last inspection and a `Service pivot` button that opens the existing `inspect_pivot` with `service: true`.
- Primary flow: planner → row (stage + days + mm) → dialog → bounded amount → source card → Review (deal line) → confirm → receipt.

## Data and server needs

- Project the window's closing day or days left per field, derived from the stage's window length and the stand's stage-entry day (`water-rights.ts:877-900`); until then keep the honest `not published` copy.
- Publish per field `deliverableMmToday` and `bindingLimit` from the feasibility result (`water-rights.ts:643-779`) into the field observation (`observe-alerts.ts:3722-3779`).
- Carry `pumpEfficiency` and the settled `energyKwhPerMl` on the source option so the estimate matches the bill (`water-rights.ts:792-828`).
- Add month-to-date irrigation energy and cents to the water desk slice, from the retained irrigation events (`water-rights.ts:93-94`, `observe-alerts.ts:3746-3778`).
- Publish the sensor advice with its accuracy band and age (`observe-alerts.ts:3348-3357` already defines confidence bands).

## Accessibility

- The planner table needs a text summary above it (already promised by the prompt) and row focus that is visible; Enter opens the row dialog and Escape returns focus to the row.
- Stage weight and confidence use text labels plus bars, never colour alone (`water-desk.tsx:1479-1491`).
- Every value carries a unit (`mm`, `kWh`, `¢`, `%`) with tabular figures (`water-desk.tsx:1442`).
- Reduced motion: values update instantly and no sprinkler animation plays in the dialog (`global.css:216-218`).
- Tooltips explain `stage weight`, `kWh` and `uniformity`; the slider keeps an accessible name with its unit (`irrigation-pass-wizard.tsx:620`).
- At 360 px the table collapses to one card per field with no horizontal overflow; the Irrigate button and slider thumb keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** fields need water and a pass costs energy.
- **Likely misconception:** every pass is worth the same. The stage weight must put flowering above emergence and explain the multiplier.
- **First success:** irrigate the flowering field on the suggested day and watch its stress indicator ease.
- **Teaching order:** need and stage → the window → source cost → pivot uniformity → sensor caution.
- **Safe practice:** the first guided pass is a fixed low amount at a medium stage.

## Usability risks

- **Watering a saturated field** - prevention: the soil water bar plus a saturated warning before Review; recovery: `Wait` or `Check drainage` (the engine refuses `SOIL_SATURATED`, `water-rights.ts:689-704`).
- **Missing the window** - prevention: days-left chip with a closing warning; recovery: prioritise the highest stage weight (the planner already sorts by it, `water-plan.ts:1176-1181`).
- **Trusting sensor advice blindly** - prevention: confidence chip plus `verify in the field`; recovery: `Inspect pivot` or walk the field.
- **Ignoring low uniformity** - prevention: the grade warns below 85% (`water-desk.tsx:1114-1131`); recovery: service the pivot.
- **A source disabled with no visible reason** - prevention: each source card states `well capacity used` / `river below cutoff`; recovery: the dialog switches the default and says it did.
- **The energy estimate read as the bill** - prevention: an `est.` chip and the pump-efficiency line; recovery: the receipt repeats the settled kWh and cents.

## Emotional experience and pacing

- **Before:** a calm morning decision.
- **During:** prioritisation under cost - which field deserves water today.
- **After:** satisfaction when stress eases; honesty when the bill is high.
- **Peak and ending:** the flowering pass that protects yield is the peak; the season's energy meter is the ending. Remove paralysis from too many numbers by keeping one suggested row above the table.

## Juice and feedback moments

- **Planner rows re-sort** (level 1): the stage badge moves with the row; reduced motion: same; sound: none.
- **Pass settles** (level 2): the stress indicator eases, the water bar rises and cents post; reduced motion: instant values; sound: water, opt-in.
- **Window closing** (level 1): the days-left chip turns amber with a reason; reduced motion: same; sound: none.
- **Pivot serviced** (level 2): the uniformity gauge climbs back above 85%; reduced motion: instant; sound: none.

## Open questions

- Do stage weights change what students choose, or do they follow the top suggestion blindly?
- Is a cents figure before commitment enough for the energy decision to feel real?
- Should the planner ever recommend not irrigating?

## Acceptance criteria

- [ ] A student can irrigate the most valuable field on the right day without reading JSON or a tool name.
- [ ] The crop stage and its importance are visible before the pass.
- [ ] The energy cost in cents is shown before every pass and posted once after.
- [ ] The source comparison updates when the drought changes.
- [ ] Low pivot uniformity is visible and costs yield.
- [ ] Sensor advice is labelled with confidence and never presented as truth.
- [ ] A failed pass explains the bound limit and the next action.
- [ ] The pass appears in the journal/inbox and can be inspected.
- [ ] A refused pass changes nothing.
- [ ] No raw tool name, JSON or field id appears on a player surface; the field and source are labelled choices and ids live only in hover titles.
- [ ] The amount is bounded by today's deliverable millimetres, unit-labelled and defaulted; a test names that the slider clamps at the limit with a visible reason.
- [ ] The dialog ends on a receipt stage with the settled numbers, announced; the deal line is on the confirm button before commitment.
- [ ] Sensor advice is labelled with confidence and a verify hint; a test names that low confidence never reads as certainty.
- [ ] At 360 px the planner and dialog have no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Stage weights, crop coefficients, ET demand and yield response are engine calibration (`water-rights.ts:830-861`).
- Source flow, reliability, drought cut and tariffs are catalog and weather-engine values (`catalog/water.ts`).
- Pivot uniformity math and variable-irrigation factors are engine rules (`water-rights.ts:907-948`, `variable-irrigation.ts`).
- Sensor noise and advice generation are engine behaviour (`sensor-irrigation.ts`); the UI only shows confidence.
