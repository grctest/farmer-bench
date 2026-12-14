# Potato late blight wet canopy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/65-potato-late-blight-wet-canopy-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine turns mild wet nights, canopy stage and potato history into a persisted blight pressure that feeds pest quality, the harvest protectant window and the cure forecast, and it raises a protectant-window alert; but the dashboard has no Blight card or pressure band, no wet-canopy counter, no per-season rotation memory, and no spray dialog that says whether the pass can lower the stored pressure.

## What the prompt asks for

- A pressure reading with a plain Low/Watch/High band, wet-canopy days and canopy hours, temperature band and a one-line source.
- Rotation memory: prior potato seasons raise pressure, and the field card says so before the seed goes in.
- An intervention that is legible: a spray or resistant variety changes something visible, or the card states exactly what changed and what did not.
- Pressure carried into harvest grade and cure outcome, with the blight share named on the summary and reconciled at sale.
- A warning before back-to-back potato planting, with the rotation reason.
- Warnings as wet days stack, pressure crosses High, and the spray window closes.
- A scout record as the in-game check, distinct from a weather-driven estimate.
- Accessibility: keyboard path, band as text and icon, consistent units, reduced motion, one-time explanations.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Blight pressure with a named band and source line | no | partial | partial | `potatoBlightPressure` settles at Night (`crop-quality.ts:62-102`, `agronomy.ts:1513-1525,1539-1542`); it reaches a read only through `get_field_status` (`observability.ts:1114`) and no component renders it |
| Wet-canopy days, canopy hours and temperature band | no | no | no | `leafWetnessHours`/`infectionPressure` are projected (`observe-views.ts:3244-3249`) but unread; the blight curve uses daily precipitation and stage, not canopy hours (`crop-quality.ts:73-92`) |
| Prior-potato memory on the field card | partial | partial | no | Field history strip (`crop-desk.tsx:1039-1063`) reads four seasons (`observability.ts:1117-1123`); rotation hint names only the previous crop (`crop-plan.ts:216-247`); the blight history term is invisible (`crop-quality.ts:93-96`) |
| Spray window and honest effect line | no | partial | partial | The window is flowering -10/+14 days (`crop-completion.ts:1343-1354`) and an alert (`observability.ts:870-889`); the generic spray form (`field-work.ts:374-446`) never says the pass leaves stored pressure unchanged |
| Resistance / variety lever beside pressure | partial | partial | no | Resistance history groups modes by target (`pest-plan.ts:336-413`); no potato variety blight trait is shown next to pressure |
| Harvest quality, grade and cure attribution | no | partial | partial | `potatoBlightQuality` (`crop-quality.ts:104-109`), `potatoCureOutcome` (`crop-quality.ts:127-190`), `potatoBlightTimingAdjustment` (`crop-quality.ts:2000-2034`); `cureForecast` is projected (`observe-views.ts:2883-2925`) but unread |
| Back-to-back planting warning with reason | partial | partial | no | Planting preview returns `rotationInterval` with inoculum and violated (`registry-work-order-planting.ts:1720-1726`); the UI hint only flags a continuous-crop penalty (`crop-plan.ts:236-246`) |
| Scout record as the in-game check | partial | yes | partial | Triage can prefill a scout action (`pest-triage-wizard.tsx:59-65,209-238`); scouting records are counted (`pest-desk.tsx:244`) |
| Empty state and plain-language glossary | no | no | no | No blight empty state exists; the glossary has no blight, canopy-hours or cure entry (`glossary.ts`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list, record or alert; no = absent.

## Gaps

- There is no Blight card: `blightPressure` and the whole `cureForecast` block are projected into observations that no component reads, so a potato stand's central disease number is invisible in Guided Farm.
- The only Guided Farm signal is the protectant-window alert (`observability.ts:870-889`) plus the generic spray-window alert (`observe-alerts.ts:1306-1328`); neither shows the pressure band, the source of the rise or the cost of missing the window.
- Wet-canopy evidence is missing: the stand publishes `leafWetnessHours` and `infectionPressure`, but no screen shows consecutive wet days, canopy hours or the mild-temperature band, and the pressure formula itself reads precipitation rather than the persisted wetness.
- Rotation memory is a generic history line of crop ids; it does not show which prior potato seasons carried which pressure or grade, and the pressure's rotation addend is never explained.
- The spray dialog is a schema form. It does not state the window position, the mode of action, the resistance state against blight, or whether the pass can lower the stored pressure - a spray that leaves the number unchanged will read as a broken game.
- The harvest summary does not name the blight contribution: the timing grade and value factor settle inside the lot, and the cure forecast is never shown before lifting.
- The planting preview contains the rotation fact but the dialog's preview renderer only surfaces codes and settlement lines (`action-dialog.tsx:248-300`), so the reason is effectively hidden.
- The pressure is a 0..1 engine number with no band, no icon and no estimate label wherever it leaks through generic record fields.

## Proposed UX

- **Blight card (Pest desk, only while a potato stand exists):** header `Potato late blight · Field F-12`, a band pill `Watch` with a small leaf icon, and the number `0.42` beside it. One gauge with three labelled zones (Low / Watch / High) and a marker; the band is always spelled out, never colour alone.
- **Source line under the gauge:** `3 mild wet days this week + potatoes here 2 years ago`. Inputs are one expander away: wet days, canopy hours, temperature band, rotation addend - each labelled `estimate from weather and rotation`.
- **Counter row:** `6 wet days · 41 canopy hours · 14-22 °C`. When the engine has not published a value, the cell says `not available` rather than `0`.
- **Actions inline:** `Scout field`, `Spray fungicide` (enabled only in the window), `History`. Scout posts a scouting record and shows `checked: no visible lesions` or the threshold state; spray opens the dialog below.
- **History drawer:** season tiles for each prior potato year with pressure at harvest, sprays recorded and harvested grade - actual seasons only, labelled a summary, never a simulated counterfactual.
- **Spray dialog:** product, mode of action, label rate with the cap, window `inside the potato fungicide window - day 4 of 9`, resistance line `strobilurin used twice here`, cost, and the honest effect line. When the engine will not lower pressure: `This pass is recorded and protects the canopy; it does not lower the stored blight pressure.` When it will: `Pressure falls from High to Watch.` After settlement, the persisted pressure is shown beside the before value.
- **Planting rotation chip:** on the potato planting form, `Potatoes here 2 years ago - pressure history raises blight risk`, with the engine's required interval and inoculum, expandable to the history.
- **Harvest summary line:** `Blight: pressure High at lift · protectant in window · grade US No. 2 · cure 14 days` with the value factor itemised, and the sale ticket reconciling the grade once.
- **Primary flow:** notice the Blight card rising after wet nights -> read the source -> scout or open the spray window -> confirm the effect line and cost -> see the persisted pressure and journal line -> at harvest read the blight line -> next season read the rotation chip before planting.

## Data and server needs

- Extend `PestDeskView` (`protocol.ts:986-992`) with a bounded `blight` block: `fieldId`, `cropId`, `pressure`, `band` (`low|watch|high`), `wetDays`, `canopyHours`, `temperatureBand`, `priorPotatoSeasons`, `rotationAddend`, `window {startDay,endDay,dayOf}`, `resistance {target, distinctModes, lastMode}`, and `cureForecast {grade, curingDays, storability}`.
- Project `field.cropQuality.blightPressure` and the stand's `leafWetnessHours`/`infectionPressure` on the field row; today the pressure appears only inside `cureForecast` (`observe-views.ts:2906-2908`) and on the status tool (`observability.ts:1114`).
- Publish the band as an engine-derived value so the UI never invents thresholds; keep the raw number beside it.
- Move `blightProtectantWindow` (`observability.ts:870-889`) into the pest desk payload and the alert detail with the same window maths.
- Type the planting preview's `rotationInterval` (`registry-work-order-planting.ts:1720-1726`) into `TurnResultView.details` and render it in the dialog.
- Expose the harvest-time `potatoBlightTimingAdjustment` result (value factor, grade) and the persisted `cureForecast` in the harvest completion details and lot quality line.
- Allowlist new keys in the observation redaction layer (`observation.ts:207-208` pattern) so the cockpit and Manual see the same values as Guided Farm.
- Do not derive a counterfactual season: the recap may compare actual season tiles only.

## Accessibility

- Keyboard path: Blight card -> Scout / Spray / History -> dialog -> confirm, with focus returned to the card and `Escape` closing the drawer.
- The band carries text (`High`) plus an icon and the numeric pressure; the gauge has `aria-valuetext` spelling pressure and band.
- Units are consistent and tabular: days, canopy hours, °C, dollars, and a 0-100 pressure index with the raw 0..1 value one layer down.
- Reduced motion: the gauge snaps to its value and the harvest grade flips without a reel (`global.css:216-219`).
- One-time plain-language explanations for "late blight", "canopy hours" and "cure" via tooltips, not a manual.

## Player mental model and learnability

- **Prerequisites:** moisture favours plant disease, potatoes are a susceptible crop, and a rotation history is remembered.
- **Likely misconception:** "spraying always lowers the disease number." The correction is the dialog's honest effect line plus the harvest grade as the real settlement.
- **First success:** reading the source line and correctly predicting a rise after three mild wet days.
- **Teaching order:** wetness -> pressure -> band -> scout -> window -> spray -> grade -> rotation.
- **Safe practice:** practice mode with a small potato field; scouting is free of spray cost and the first spray is previewed against the resistance check.

## Usability risks

- **Spraying below the threshold** - prevention: the gauge shows the Watch/High line and the dialog prices the pass against it; recovery: the preview states the expected effect honestly instead of promising a drop.
- **A spray that does not change the number read as a broken game** - prevention: the effect line distinguishes "protects" from "lowers" and quotes the persisted value after; recovery: the harvest line and history show whether protection paid.
- **Trust risk: pressure read as a confirmed diagnosis** - prevention: label it a weather-and-rotation estimate with inputs visible; recovery: scouting records are the in-game check.
- **Rotation memory forgotten between seasons** - prevention: the history drawer and the planting chip appear before the seed goes in; recovery: the planting dialog warns with the engine's interval and inoculum.

## Emotional experience and pacing

- **Before:** watchfulness - the nights are mild and wet and the player suspects the canopy is holding something.
- **During:** a tense, deliberate spray decision with a cost, a window and an honest effect line.
- **After:** quiet satisfaction when the protectant lands in the window, or an honest sting at a poor grade - never a shrug.
- **Peak and ending:** the peak is the timely spray inside the window; the ending is the graded sale that shows what the season was worth. Remove panic-spraying pressure and hidden-number frustration.

## Juice and feedback moments

- **Pressure band steps up after wet nights** (level 2): the gauge marker eases to the new zone, the band word updates and the source line rewrites; reduced motion: final band and value; sound: soft rain, opt-in.
- **Spray recorded inside the window** (level 2): a static stamp lands on the card and the cost posts; reduced motion: same stamp without easing; sound: a short spray hiss, opt-in.
- **Harvest grade posts** (level 3): the grade letter and the blight value factor settle together with the price; reduced motion: final values; sound: one quiet warm note, opt-in.

## Open questions

- Should pressure be a 0-100 number with bands, or bands first with the number one layer down?
- How do we teach "the spray protects, not cures" without making spraying feel pointless?
- What visual makes rotation memory feel like memory rather than a penalty?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field readout shows wet-canopy days, prior-potato history and blight pressure before any treatment decision.
- [ ] Pressure is described as a weather-driven estimate with its inputs, and a scout record is offered as the in-game check.
- [ ] The spray dialog states honestly whether the pass lowers stored pressure or only protects, and the persisted value is shown afterwards.
- [ ] The harvest summary and sale ticket attribute the blight quality effect once, with grade and price reconciled.
- [ ] A back-to-back potato planting warns with the rotation reason before it is confirmed.

## Core dependencies (out of scope)

- The blight pressure curve, quality factor, timing adjustment and cure outcome are engine calibration (`crop-quality.ts`, `crop-completion.ts`); the UI displays them and never recomputes them.
- Whether a spray or variety mutates persisted pressure is engine behaviour; where it does not, the UI must say so instead of animating a fake drop.
- Pest settlement economics and the market price ladder are engine authority.
- Where the engine publishes no counterfactual run, the recap shows only the actual season and labels any comparison a summary.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no Blight card: `blightPressure` and the whole `cureForecast` block are projected into observations that no component reads, so a potato stand's central disease number is invisible in Guided Farm.
  - The only Guided Farm signal is the protectant-window alert (`observability.ts:870-889`) plus the generic spray-window alert (`observe-alerts.ts:1306-1328`); neither shows the pressure band, the source of the rise or the cost of missing the window.
  - Wet-canopy evidence is missing: the stand publishes `leafWetnessHours` and `infectionPressure`, but no screen shows consecutive wet days, canopy hours or the mild-temperature band, and the pressure formula itself reads precipitation rather than the persisted wetness.
  - Rotation memory is a generic history line of crop ids; it does not show which prior potato seasons carried which pressure or grade, and the pressure's rotation addend is never explained.
  - The spray dialog is a schema form. It does not state the window position, the mode of action, the resistance state against blight, or whether the pass can lower the stored pressure - a spray that leaves the number unchanged will read as a broken game.
  - The harvest summary does not name the blight contribution: the timing grade and value factor settle inside the lot, and the cure forecast is never shown before lifting.
  - The planting preview contains the rotation fact but the dialog's preview renderer only surfaces codes and settlement lines (`action-dialog.tsx:248-300`), so the reason is effectively hidden.
  - The pressure is a 0..1 engine number with no band, no icon and no estimate label wherever it leaks through generic record fields.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
