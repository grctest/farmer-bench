# Vole pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-04-vole.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - voles share the same general Wildlife card, which shows the year-round window as a sentence, the rodent-control catalogue and an installed list, but there is no vole pressure, no storage-edge location or storage damage, no habitat note, no season wheel with the early peak, no per-field cap, and no way to remove or replace a habituated control.

## What the prompt asks for

- Vole pressure as a year-round background threat with an early peak, not a one-week event; damage can hit root crops and quality as well as yield; decisions stay economic (threshold before purchase).
- The four-control cap and habituation enforced, so "buy everything" does not work; observations dated and expired after 30 days.
- Guided Farm: a vole-silhouette `Wildlife` chip during damp or cold spells, a Vole card, suggestion cards, journal and inbox; Manual: `More Tools` -> `Crops`/`Wildlife`, field and storage detail with species and controls; AI cockpit: a `Wildlife` job view with observation, threshold, control and damage effect.
- Card contents: pressure meter with threshold marker, season wheel with the all-year band and early peak, habitat note, observation line (`Scouted day 12 - 9 runs, pressure 0.55`) with age chip and `Scout again`, threshold card, control list with cost/efficacy/days left/habituation/Remove, damage card with the 40% cap, empty state. Scout and install forms: field/storage-edge picker with last scouting date, control picker with cost/efficacy/days, pressure bounded 0-1 with a band word, cheapest break-even control preselected, cap `2 of 4` inline.
- Before install: control, cost, cash before -> after, efficacy, duration and verdict together, with storage damage labelled `estimate` and naming the stored crop; in-dialog receipt for both scouting and installing, with `Do another` and `Done`.
- Warnings: pressure rising, stale observation, cap reached, habituated control; never hide the cap or which crop the loss applies to; failure recovery for out-of-season, stale, capped, unaffordable, habituated and duplicate cases, with no refusal spending cash or changing pressure.
- Workers: trap lines and mowing as work orders; a guardian dog or cat as a living control.
- Accessibility: keyboard path, text + icon bands, textual wheel summary, units, tabular figures, static wheel, 44 px targets, no 360 px overflow, axe clean.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Vole chip with silhouette and band | partial | partial | no | The aggregate `Wildlife` chip shows pressure, stale and age with no species, silhouette or band (`crop-plan.ts:324-340`; `field-desk.tsx:1530-1560`); it appears whenever the seam exists, not on a damp or cold trigger |
| Vole card | partial | no | no | Shared species card for Voles with in-season badge (always true for the 0-365 window), cap badge, season sentence, threshold, rodent-control row and installed list (`pest-desk.tsx:841-1008`; `wildlife.ts:65-74`) |
| Season wheel with all-year band and early peak | no | no | no | One sentence `Peak day 30, spread 120 days; vulnerable day 0-365` (`pest-plan.ts:1135`); no wheel, no peak marker, no "year-round but prepare for the early peak" reading |
| Habitat note | no | no | no | No habitat copy anywhere; margin/storage pressure is only implied by the species crop list (`wildlife.ts:68`) |
| Observation line with run count, age and `Scout again` | partial | partial | no | Field chip gives pressure/age/confidence/stale (`pest-desk.tsx:1025-1066`); observations store 0-1 pressure values only, so `9 runs` cannot be produced (`wildlife.ts:815-820`); `Scout again` is a stale-only suggestion (`suggestions.ts:265-274`) |
| Threshold card in words and ¢ | yes | no | no | Break-even pressure plus cheapest-control price per acre (`pest-desk.tsx:868-890`; `pest-plan.ts:1097-1102`) |
| Control list: cost, efficacy, duration, habituation, Remove | partial | partial | no | Rodent control shows $14/ac, 62%, 60 d and Install (`pest-desk.tsx:891-966`); installed rows say `not reported` and Remove is disabled (`967-1004`; `wildlife.ts:717-722`) |
| Damage to root crop or storage, estimated and capped | partial | no | no | Only a hidden whole-field yield factor (`wildlife.ts:506-532`) and a cap badge (`pest-desk.tsx:796-801`); no storage-edge pressure or storage loss, though the Storage desk has its own heating/pest flags for lots (`storage-desk.tsx:296-312`) |
| Four-control cap per field | partial | no | no | Counted across all fields per species (`pest-plan.ts:1119-1139`) against the engine's per-field cap (`wildlife.ts:689-691`) |
| Separate field and storage-edge scouting | no | no | no | The field picker lists fields only (`action-catalog.ts:1889-1912`); no storage-edge target exists in the tool or projection (`registry/wildlife.ts:37-44`) |
| Install dialog with control/field pickers and preview | partial | partial | no | Control picker is name + id (`entity-options.ts:248-254`); field is bound to `wildlifeChips[0]` (`pest-desk.tsx:183-198`); generic dry run with no economics (`action-dialog.tsx:457-510`) |
| In-dialog receipt | partial | partial | no | Generic receipt stage with money lines and `Do another` (`action-dialog.tsx:443-455, 902-920`); no scouting receipt and no damage delta |
| Stale observation unusable | partial | partial | no | Stale chip exists; Install is disabled only when every field is stale (`pest-desk.tsx:184-185, 941-953`); the engine silently uses hidden pressure (`wildlife.ts:699-703`) |
| Warnings | partial | no | no | Pressure >= 0.3 and complaint-risk alerts only (`wildlife.ts:837-888`); no winter/early-peak, cap or habituation warning |
| Refusals with a next action | partial | partial | no | Three codes have copy (`language.ts:52-58`); no stale or out-of-season code; the cap copy says `settle or archive` rather than remove (`language.ts:56`) |
| Journal/inbox | yes | partial | - | Journal lists done/refused with code text (`journal-panel.tsx:412-417`); wildlife notices carry their enabling tool (`wildlife.ts:868-874`) |
| Empty state | partial | partial | - | Generic wildlife empty states (`pest-desk.tsx:803-806, 1019-1022`); not vole- or storage-specific |
| AI cockpit view | no | no | no | `scout_wildlife` groups under `pest` (`decision-trace.ts:61`); `install_wildlife_control` and `get_wildlife_status` fall into `other` (`decision-trace.ts:91-100`); counts and errors only (`decision-trace-panel.tsx:295-380`) |
| Text bands, summary and units | partial | yes | no | Native table with caption (`pest-desk.tsx:891-913`); no wheel summary; pressure has no band word |

## Gaps

- **No vole pressure.** The projection publishes one maximum across species (`observe.ts:1223-1234`; `wildlife.ts:594-630`), so the Voles card has no vole number even though the engine keeps per-species values (`wildlife.ts:233-271`).
- **The all-year band hides the early peak.** `inSeason` is always true for a 0-365 window (`wildlife.ts:71-72`; `pest-plan.ts:1127-1131`), so the badge says nothing about the day-30 peak or the winter preparation the prompt is about.
- **No stage or season trigger.** The chip appears whenever a field has the wildlife seam; there is no damp/cold spell, no root harvest moment and no post-harvest storage cue (`crop-plan.ts:324-340`).
- **No storage edge.** Storage lots have their own heating and pest flags (`storage-desk.tsx:296-312`), but vole pressure is field-addressed only and the scouting tool takes a single `fieldId` (`registry/wildlife.ts:37-44`); stored roots cannot be scouted or damaged by voles.
- **No run count.** Observations store a 0-1 pressure value (`wildlife.ts:815-820`); the prompt's `9 runs` line has no source and would need a count field or different copy.
- **Damage is one hidden yield multiplier.** `wildlifeFieldFactor` folds every species into a single factor (`wildlife.ts:506-532`); no root-crop or quality read is published, and the cap badge is the only number (`pest-desk.tsx:796-801`).
- **The habitat note is missing.** Nothing explains that runs cluster along margins and near root storage, so the player has no reason to scout both places.
- **The threshold prices rodent control only.** The break-even sentence uses the cheapest targeting control (`wildlife.ts:322-339, 464-481`; `pest-plan.ts:1097-1102`), which is fine today but is not labelled as "for rodent control".
- **The cap is farm-wide and the field is implicit** (`pest-plan.ts:1119-1139`; `pest-desk.tsx:183-198`).
- **Installed controls are shells** with `not reported` fields and no Remove (`pest-desk.tsx:967-1004`), so habituation and replacement cannot be played.
- **Stale is contradicted by the engine** (`wildlife.ts:699-703`).
- **No vole identity** - no silhouette, no habitat note, no storage section, no empty state, no suggestion except stale scouting (`suggestions.ts:265-274`).
- **The AI trace cannot group a vole decision** (`decision-trace.ts:61, 91-100`).

## Proposed UX

- **Wildlife chip** on the field and storage-edge tiles: a vole silhouette, a band word and a stale dot; in cold weather or after a root harvest it reads `Voles · pressure rising · peak passed` or `Voles · early peak in 12 d`.
- **Vole card** at Pest desk > Wildlife (species tab): header `Voles · pressure watching (0.55) · peak day 30 · active all year`.
  - **Season wheel**: a full ring for the year-round band with the early peak marker and today; the text summary reads `Active all year; pressure peaks around day 30. Prepare controls before the peak, not after.`
  - **Habitat note**: `Runs cluster along grass margins and near root storage - scout both.` with two location buttons.
  - **Location rows**: `Field 4 · scouted day 12 · pressure 0.55` and `Root cellar edge · not scouted` - each with its own age chip and `Scout` button; unsampled reads `Not scouted`, never 0.
  - **Pressure meter** with the threshold notch and `Rodent control pays above the notch; at 0.55 you are above it.`
  - **Threshold card**: `Rodent control starts paying around pressure 0.28 · $14/ac`.
  - **Control list**: Control | Cost | Efficacy | Lasts | Habituation | Remove, with `2 of 4 on Field 4` and a plain note when habituation has cut efficacy.
  - **Damage card**: `Root crop loss estimate $310 · 2.1% of crop value · capped at 18% · Field 4 (alfalfa)` and, for storage, `Root cellar · estimate · names the stored crop` once the engine publishes it.
- **Install flow**: field/storage edge picker defaults to the card's location and shows the last scouting date; control rows read `Rodent baiting · $14/ac · 62% · 60 d · fades 0.2%/day`; cap `2 of 4` inline; the footer shows cash before -> after with `estimate`.
- **Scout receipt**: new count, day, confidence and the damage estimate before -> after, with `Do another` and `Done`.
- **Empty state**: `No voles recorded. Scout margins and storage to start a log.`
- **Primary flow**: root harvest or cold snap -> chip -> scout the field and the storage edge -> read the year-round wheel and the early peak -> compare pressure with the notch -> install one control -> watch the damage estimate -> recheck and replace when habituated.

## Data and server needs

- Project per-species observation values and a per-location observation (field, storage edge) instead of one field maximum (`observe.ts:1223-1234`; `wildlife.ts:233-271`).
- Add a storage-edge scouting target and a storage damage estimate (`registry/wildlife.ts:37-44`; `wildlife.ts:506-532`).
- Project `efficacy`, `daysLeft`, `habituated` and a per-field cap count (`wildlife.ts:273-293`).
- Add a run-count or presence-count field if the `9 runs` copy is kept (`wildlife.ts:815-820`).
- Add `remove_wildlife_control` so habituation has a response (`registry/wildlife.ts:27-286`).
- Bind the install location explicitly instead of `wildlifeChips[0]` (`pest-desk.tsx:183-198`).
- Stop the hidden-pressure fallback on stale observations (`wildlife.ts:699-703`).
- Emit early-peak and winter alerts (`wildlife.ts:837-888`).
- Add wildlife and storage groups to the decision trace (`decision-trace.ts:61, 91-100`).
- Add `language.ts` copy for stale, out-of-season and the wildlife cap (`language.ts:52-58`).

## Accessibility

- Species and band are silhouette + word + number, never colour alone.
- The year wheel is `role="img"` with a text summary that names the all-year band and the early peak (`work-window-strip.tsx:42-47` shows the pattern).
- Each location row is a list item with its own label, day and pressure; `Not scouted` is text, not an empty cell.
- The control table has a caption, column headers and row headers (`pest-desk.tsx:891-913`).
- Units on every number: `¢`, `acres`, `days`, `%`; tabular figures for pressure and money.
- Keyboard path: field card -> Vole card -> location -> scout/install -> review -> confirm, with focus return and Escape plus discard guard (`action-dialog.tsx:215-235`).
- Reduced motion: static wheel and instant meter updates.
- At 360 px the wheel, habitat note and control list stack in one column; `Scout again` and `Remove` keep 44 px targets.
- Axe serious/critical clean on the card and the install dialog; the wheel's name is its text summary.

## Player mental model and learnability

- **Prerequisites:** the student knows root crops and stored feed can be damaged and that a storage edge can carry its own pressure.
- **Likely misconception:** voles are a summer field problem. The band runs all year with an early peak, and damage can hit stored roots as well as the field.
- **First success:** scout the margin and the storage edge, read the pressure, and install one control that lowers the damage estimate before winter.
- **Teaching order:** the year-round wheel and early peak, the habitat note, scouting both locations, the threshold, then winter control and replacement.
- **Safe practice:** the first voles appear around the first root harvest and scouting is free on a small field.

## Usability risks

- **Scouting the field but not storage** - prevention: the habitat note names storage and the card offers both locations; recovery: the storage row keeps its own scouting and estimate.
- **Reading a year-round band as "nothing to do"** - prevention: the early peak marker and a sentence about preparing before it; recovery: the suggestion card fires near the peak.
- **Buying below break-even** - prevention: the threshold card and the below-break-even button state with an explicit override; recovery: remove the control.
- **Using a stale count in a year-round season** - prevention: the 30-day chip disables install; recovery: `Scout again` refreshes both locations.
- **Mistaking storage loss for the field's loss** - prevention: the damage card titles its location and crop; recovery: the storage row shows its own estimate.
- **Missing observation read as zero pressure** - prevention: the meter and location rows say `Not scouted`; recovery: `Scout` sits in the same row.

## Emotional experience and pacing

- **Before:** low-grade unease in the cold season.
- **During:** careful inspection of margins and the storage edge.
- **After:** quiet satisfaction at a clean root cellar.
- **Peak and ending:** finding the runs before the damage is the peak; the storage check is the ending. Keep it a slow pressure, not a jump scare.

## Juice and feedback moments

- **Control installed** (level 2): the trap line appears at the margin and the pressure number eases; reduced motion: instant chip; sound: none.
- **Storage damage estimate changes** (level 1): the storage card updates its ¢ and share; reduced motion: same; sound: none.
- **Early-peak marker crossed** (level 1): the wheel's peak marker passes today and the card changes its sentence; reduced motion: static wheel; sound: none.

## Open questions

- Do students understand that a year-round band still has an early peak worth preparing for?
- Is storage damage visible enough to make winter control feel urgent?
- Should the habitat note link straight to a mowing or margin action?

## Acceptance criteria

- [ ] A student can scout and act on voles without reading JSON or a tool name.
- [ ] The year-round season and the early peak are visible.
- [ ] Damage applies to the crop or storage, not just a note.
- [ ] Controls show cost, efficacy, duration and habituation.
- [ ] Below-threshold purchases are discouraged.
- [ ] The cap and stale observations are enforced.
- [ ] The result appears in the journal/inbox and a refusal changes nothing.
- [ ] Field and storage-edge scouting are separate labelled locations, and storage damage is an estimate that names the stored crop.
- [ ] An unsampled location reads `Not scouted`, never 0 pressure, and a stale count disables install with `Scout again` beside it.
- [ ] The control count (`2 of 4`) is visible on the card and in the install dialog before purchase.
- [ ] Card, wheel and install dialog are axe clean, keyboard-safe with Escape and focus return, and free of horizontal overflow at 360 px.
- [ ] A test names the behaviour: both locations are offered, the early peak is drawn inside the year-round band, and a refused install spends nothing.

## Core dependencies (out of scope)

- Seasonal pressure, damage per animal-day, the cap and the threshold are engine calibration (`wildlife.ts:34-85, 150-157, 320-404`).
- Control values and habituation are engine and catalog data (`wildlife.ts:96-133`).
- Storage loss modelling and the storage-edge pressure target are engine work (`wildlife.ts:506-532`; `registry/wildlife.ts:37-44`).
- The run count, if kept, is an observation field the engine must publish (`wildlife.ts:815-820`).
- The prompt's 40% cap is a calibration target; the engine caps at 18% (`wildlife.ts:150-157`).
