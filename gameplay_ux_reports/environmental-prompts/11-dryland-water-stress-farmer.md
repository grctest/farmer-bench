# Dryland water stress - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/11-dryland-water-stress-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Soil water, rain and a stress percent are visible, but the ET deficit, the Ky stage weighting, the dry-spell overlap and the rainfed framing are invisible, so a dry week and a dry stage look the same.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/11-dryland-water-stress-farmer.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 283 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Soil water, recent rain, ET demand and the dry spell outlook are visible together | gap holds | gap: soil water and rain are shown on separate surfaces and ET demand is not shown anywhere, so the four reads never sit together; etDemandMm, etActualMm, etDeficitMm and etDeficitFactor are all published but no dashboard module reads them, and get_climate carries no soil moisture, ET or dry-spell fields [assertion: Error: expect(locator).toBeVisible() failed] |
| The daily balance updates from infiltration, ET and drainage rather than a fixed… | gap holds | gap: the Water desk shows a derived stress percent, but no daily balance from infiltration, ET and drainage - and ET deficit is never published to the client; the soil removes ET at reference et0 while the deficit denominator uses et0 * Kc, so a high-Kc stage books a structural deficit even on a well-watered field (D-1) [assertion: Error: expect(locator).toBeVisible() failed] |
| The deficit is weighted by stage and the sensitive stage is named | gap holds | gap: the stress alert names a stage in engine text, but no Ky band or stage weight is shown and the sensitive stage is never named on the water surface; WATER_STRESS_KY publishes corn at overall 1.3, V6_V12 0.4, VT_R1 1.5 and R2_R5 0.8, and those weights are never rendered [assertion: Error: expect(locator).toBeVisible() failed] |
| Irrigation is absent and stated as unavailable, never implied as a rescue | gap holds | gap: no surface states that irrigation is unavailable in a rainfed scenario - the Water desk always offers a pass and the rainfed flag is never published; the water-stress alert even tells the player to "check irrigation" in a scenario with no rescue (D-4), and the irrigated counterfactual is a fixed 15% haircut keyed to a boolean (D-3) [assertion: Error: expect(locator).toBeVisible() failed] |
| The water-stress factor flows into the harvest settlement and the recap explains it | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-015/environmental-prompts-11-d-afac3--and-the-recap-explains-it-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-015/environmental-prompts-11-d-afac3--and-the-recap-explains-it-/error-context.md) |
| Every forecast dry run shows uncertainty, and any unpublished Ky value shows an… | gap holds | gap: the run chip carries a length and p(wet tomorrow) but no uncertainty state of its own, and an unpublished Ky value can say nothing because no Ky surface exists; several catalog crops (cover mix, pumpkin) have no Ky table entry at all, so they get no stage weighting [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or field id appears on the Drought tab or planting wizard;… | gap holds | gap: the Field desk lists the field as the raw engine id F-001, and there is no Drought tab or planting wizard that names it [assertion: Error: the tool name "get_grid_status" must not appear] |
| Soil water, deficit and rain are mm, the stress factor is decimal and percent, and the… | gap holds | gap: the stress factor appears only as a percent - never as a decimal beside it - and no deficit in mm is published to any surface; the stand field is schema-bounded but the moisture-fit verdict is not shown per date [assertion: Error: expect(locator).toBeVisible() failed] |
| The planting preview shows moisture fit, early demand and stage risk before Confirm,… | gap holds | gap: the planting preview prints soil water as a bare millimetre figure - no good/marginal/poor fit, no early demand and no stage risk - so the receipt cannot keep them; cropCoefficient also ignores cropId, so the demand behind the fit is stage-only (D-2) [assertion: Error: expect(locator).toBeVisible() failed] |
| No irrigation control is shown or implied; the note appears once, plainly | gap holds | gap: the irrigation control is always shown and no rainfed note exists, so the scenario implies a rescue it may not have; the alert copy itself suggests irrigation (D-4) [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: the same deficit at flowering costs more than at emergence… | gap holds | gap: no Ky bands, no stage marker and no harvest water-stress line exist, so the same deficit cannot be shown costing more at flowering; today the Kc asymmetry means a well-watered flowering field books a loss anyway (D-1) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The water-stress factor flows into the harvest settlement and the recap explains it` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms.



### Notes

- The `Season recap` opens only once the session is `completed`; the final day settle takes ~18 s (measured through the API on a 1-day session), which is right at the 20 s expect timeout - the recap assertions time out, so give this wait a longer timeout instead of building a recap.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Soil water, recent rain, ET demand and the forecast dry spell in one place.
- A deficit that accumulates against crop demand day by day, not one flat penalty.
- The deficit converted to yield loss through a stage-weighted Ky factor, with the sensitive stage visible.
- Planting date, stand size and crop choice as the levers, since irrigation is deliberately absent.
- The water-stress factor flowing into harvested bushels and revenue, with the recap explaining the loss.
- A teaching test: the student can say why the same dry spell cost more at flowering than at emergence.
- A Drought tab with a soil-water card, an ET demand card, a deficit chart with Ky bands, a dry-spell alert and a harvest water-stress line.
- A planting moisture fit, a no-irrigation note stated once and plainly, an honest Ky-unavailable state, and a 360 px layout with the sensitive stage named in text.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil water, rain, ET demand, dry spell together | partial | partial | partial | Soil water and rain are shown (`field-desk.tsx:1232-1283`, `crop-plan.ts:76-88`); the dry run is a weather chip (`weather-strip.tsx:84-113`); ET demand is not shown anywhere |
| Daily deficit accumulation | partial | partial | no | `water-plan.ts:786-803` converts the deficit factor into a stress percent, shown at `water-desk.tsx:1498-1502` and `water-desk.tsx:1686-1690`; no trend or mm deficit |
| Ky stage weighting and the sensitive stage | partial | partial | no | The alert names the stage and factor (`observe-alerts.ts:1575-1598`); no Ky bands or chart exist |
| Dry-spell forecast with uncertainty and stage overlap | partial | partial | partial | `weather-strip.tsx:103-113` shows "dry run day N" and p(wet tomorrow); no overlap with stages |
| Planting moisture fit | no | partial | no | `season-plan.ts:89-91` prints soil water in mm; no good/marginal/poor verdict and no early-demand line |
| No-irrigation note, no rescue implied | no | no | no | The Water desk always offers a pass (`water-desk.tsx:1428-1544`) and the wizard always runs (`irrigation-pass-wizard.tsx:517-544`) |
| Harvest water-stress line with stage attribution | partial | partial | no | The journal alert is the only surface (`observe-alerts.ts:1575-1598`); the harvest card (`crop-desk.tsx:2054-2146`) and the sale ticket carry no stress line |
| Season recap drought panel | no | no | no | `season-recap.ts:355-415` has rain and regime rows; `season-recap.ts:512-527` has irrigation settlement only |
| Honest Ky-unavailable state | partial | partial | no | The alert marks the loss advisory-only (`observe-alerts.ts:1591-1595`); no band can say "sensitivity not published" |
| Units and bounded inputs | partial | partial | no | mm is used consistently; the stress factor appears only as a percent; the stand is a schema-bounded form field |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The field publishes `etDemandMm`, `etActualMm`, `etDeficitMm` and `etDeficitFactor` (`observe-views.ts:3895-3917`), and no dashboard module reads them; only the derived stress percent reaches the Water desk.
- `waterStressKyStage` and `waterStressKy` are published (`observe-views.ts:3883-3894`) and never shown; there is no Ky band, no stage weight and no sensitive-stage label.
- The water-stress alert carries Ky diagnostics, the deficit factor, the advisory label and the settlement path in `data` (`observe-alerts.ts:1585-1596`), but `AlertRow` renders only the message, the enabling tool and links (`game-ui.tsx:62-134`).
- The dry-run chip gives a run length and a wet probability (`weather-strip.tsx:103-113`) but never says which stage the run would overlap - the lesson the prompt is built around.
- The planting preview shows soil water as a bare millimetre figure (`season-plan.ts:89-91`); it has no moisture-fit verdict and no early-demand comparison.
- No surface states that irrigation is unavailable in a rainfed scenario; the engine has a rainfed-versus-irrigated counterfactual (`agronomy.ts:186-252`) that the UI never uses.
- The harvest readiness card stops at moisture (`crop-desk.tsx:2054-2146`), and the harvest explain does not list water stress among its limiters (`observe-views.ts:3167-3341`), so the bushel loss is never attributed.
- The season recap has no per-stage deficit or yield-loss panel (`season-recap.ts:355-415,512-527`).

## Proposed UX

- Add a **Drought** tab to the Field desk, one field at a time: a soil-water card, an ET-demand card, a deficit chart with Ky bands, a dry-spell alert and the harvest water-stress line.
- **Soil water card:** the existing band from wilting point to field capacity, recent rain in mm, the ET demand arrow for the day, and the deficit in mm; the sensitive stage is named under it.
- **Deficit chart:** cumulative deficit as a line, each stage's Ky weight as a labelled band behind it, a stage marker, and the plain sentence "flowering: high sensitivity - the same 20 mm costs more here".
- **Dry-spell alert:** the forecast run with its uncertainty state, the stages it would overlap and one sentence - "this would hit flowering". When the run is uncertain, show the probability and say the length is a forecast, never a confident day count.
- **Planting wizard:** a three-word moisture fit (good, marginal, poor) beside stored water and the crop's early demand, with the verdict per date in the picker; a risky date can still be planted with the risk stated.
- **No-irrigation note:** in a rainfed scenario, one plain line in the Drought tab and the planting receipt - "This scenario is rainfed: irrigation is not available." No disabled control, no tease.
- **Harvest line:** the settled factor as decimal and percent, the bushels it removed, and the stages that caused it.
- **Primary flow:** Office -> Fields -> field -> Drought -> read the deficit and Ky band -> "Plant this field" -> compare dates by moisture fit -> Confirm -> receipt keeps the fit, stored water, early demand and the overlapping stage.
- **Recap panel:** deficit by stage, yield loss, and the dry-spell timeline with the forecast beside the realised run.

## Data and server needs

- Surface the already-published `etDemandMm`, `etActualMm`, `etDeficitMm`, `etDeficitFactor`, `waterStressKyStage` and `waterStressKy` (`observe-views.ts:3883-3917`) on the field projection and read them.
- Project per-stage Ky weights and the stage band series from the yield engine (`yield.ts:190-215` owns the Ky table); the UI must not read the table itself.
- Add a long-range dry-run uncertainty state to the weather projection; today's run chip only has a length and a wet probability (`weather-strip.tsx:103-113`).
- Publish the scenario's rainfed flag on the session or field so the UI can state the no-irrigation note truthfully.
- Attribute the settled water-stress loss at harvest and include it in the recap; the stress factor is an engine value, never recomputed in the UI.

## Accessibility

- Keyboard path: Office -> Fields -> field -> Drought -> chart -> plant dialog -> Confirm.
- The Ky bands use labels and hatching as well as shade, and the sensitive stage is named in text.
- Soil water and deficit are mm; yield loss names bushels and percent; the stress factor is shown as a decimal and a percent.
- At 360 px the stage labels become a vertical list under the line and the Ky bands text rows; wizard controls are 44 px targets.
- Reduced motion: the deficit line appears in full and the dry-spell alert never pulses; the no-irrigation note is part of the dialog description for screen readers.

## Player mental model and learnability

- **Prerequisites:** the student knows crops need water and that some stages are more fragile than others.
- **Likely misconception:** that all dry days are equal. The Ky bands show the same deficit costing more at flowering than at emergence, and the recap replays it.
- **First success:** planting into a good moisture fit and reaching a sensitive stage with water still in the bank.
- **Teaching order:** soil water -> ET demand -> deficit -> stage weight -> planting fit -> harvest attribution -> recap.
- **Safe practice:** Practice mode with a fixed seed; a planting decision can be previewed and compared across dates before confirming.

## Usability risks

- **The forecast dry run is read as certain** - prevention: every run shows its uncertainty state; recovery: the alert compares forecast with the realised run.
- **Yield loss is blamed on the last hot day** - prevention: the harvest line names the stages and the deficit; recovery: the recap timeline shows each stage.
- **The player hunts for an irrigation rescue that does not exist** - prevention: the rainfed note is stated once and the planting levers are prominent; recovery: the note links to the Drought tab.
- **Trust risk: the stress factor looks precise** - prevention: it is labelled an engine estimate with its stage inputs; unavailable Ky is stated.
- **A missing Ky value read as no sensitivity** - prevention: "sensitivity not published for this stage" on the band; recovery: the harvest line names only the stages it published.

## Emotional experience and pacing

- **Before:** resolve - this is a gamble with the sky, but a reasoned one.
- **During:** slow-building tension as the dry run lengthens toward a sensitive stage.
- **After:** relief when rain arrives in time, or the honest grief of a lost stage with a clear cause.
- **Peak and ending:** the peak is the sensitive-stage forecast showing rain or none; the ending is the harvest attribution. Remove helplessness: the player always has a lever, even if it is only the next planting.

## Juice and feedback moments

- **Dry run enters a sensitive stage** (level 2): the Ky band brightens under the deficit line and the stage marker moves; reduced motion: static band and marker; sound: one dry wind note, opt-in.
- **Rain breaks the run** (level 2): the soil-water band rises and the deficit line bends down; reduced motion: final band; sound: a soft rain burst, opt-in.
- **Harvest stress line** (level 3): the factor settles and the bushel loss counts down to the final number; reduced motion: final numbers; sound: none.

## Open questions

- Should the Ky weight be shown as a multiplier, a percent, or a plain sensitivity word?
- Does the planting moisture fit teach better as three words or as a small band with the threshold marked?
- How early should the sensitive-stage warning appear without making the season feel scripted?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Soil water, recent rain, ET demand and the dry-spell outlook are visible together.
- [ ] The daily balance updates from infiltration, ET and drainage rather than a fixed moisture.
- [ ] The deficit is weighted by stage and the sensitive stage is named.
- [ ] Irrigation is absent and stated as unavailable, never implied as a rescue.
- [ ] The water-stress factor flows into the harvest settlement and the recap explains it.
- [ ] Every forecast dry run shows uncertainty, and any unpublished Ky value shows an unavailable state.
- [ ] No raw tool name, JSON or field id appears on the Drought tab or planting wizard; fields and crops are named.
- [ ] Soil water, deficit and rain are mm, the stress factor is decimal and percent, and the stand is bounded and defaulted.
- [ ] The planting preview shows moisture fit, early demand and stage risk before Confirm, and the receipt keeps them.
- [ ] A test names the behaviour: the same deficit at flowering costs more than at emergence and the harvest line attributes it to the stage.

## Core dependencies (out of scope)

- The soil water balance, evapotranspiration, crop coefficient and stage-weighted Ky factors are engine systems; the UI displays their values.
- Yield settlement from the water-stress factor remains engine authority.
- The irrigated flag and the default seed's dormancy are engine concerns; this prompt neither promises nor designs around them.
