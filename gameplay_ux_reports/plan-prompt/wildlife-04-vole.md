# Vole pressure - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/wildlife-04-vole.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - voles still share the general Wildlife card, which shows the year-round window as a sentence, the rodent-control catalogue and an installed list, but no gap from the previous report is closed: there is no vole pressure, no storage-edge location or storage damage, no habitat note, no season wheel with the early peak, no per-field cap, and no way to remove or replace a habituated control. This run adds a sharper identity problem: the vole profile lists `alfalfa`, `corn` and `soybean` (`wildlife.ts:63-72`) while the game's root crops are `potato` and `sugar_beet` (`catalog/schemas.ts:44-62`; `catalog/loader.ts:133`), so vole pressure can never occur on a root-crop field - the prompt's root-cellar fantasy has no engine target. Also verified: with peak 30 and spread 120 the pressure envelope is positive only on days 0-149 (`wildlife.ts:221-226`), so the `year-round` read is a window label, not a year-round pressure; the all-year `In season` badge is always true (`pest-plan.ts:1130-1134`); `Install`/`Remove` are 28 px with hover-only reasons (`pest-desk.tsx:947-968`, `997-1004`; `button.tsx:21-26`); and the prompt's UX spec is expected-fail in 11 of its 12 cases (`ux_playwright/specs/plan-prompt/wildlife-04-vole.e2e.ts:76-278`).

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
| Vole chip with silhouette and band | partial | partial | no | The aggregate `Wildlife` chip shows pressure, stale and age with no species, silhouette or band (`crop-plan.ts:350-364`; `field-desk.tsx:1531-1562`); it appears whenever the seam exists, not on a damp or cold trigger (`observe-alerts.ts:3933-3970`) |
| Vole card | partial | no | no | Shared species card for Voles with an always-true in-season badge, cap badge, season sentence, threshold, rodent-control row and installed list (`pest-desk.tsx:845-1017`; `wildlife.ts:63-72`) |
| Season wheel with all-year band and early peak | no | no | no | One sentence `Peak day 30, spread 120 days; vulnerable day 0-365` (`pest-plan.ts:1138`); no wheel, no peak marker, no "year-round but prepare for the early peak" reading |
| Habitat note | no | no | no | No habitat copy anywhere; margin/storage pressure is only implied by the species crop list (`wildlife.ts:66`) |
| Observation line with run count, age and `Scout again` | partial | partial | no | Field chip gives pressure/age/confidence/stale (`pest-desk.tsx:1022-1085`); observations store a 0-1 pressure map only, so `9 runs` cannot be produced (`field-state.ts:348-354`); `Scout again` is a stale-only suggestion (`suggestions.ts:268-281`) |
| Threshold card in words and ¢ | yes | no | no | Break-even pressure plus the cheapest-control price per acre (`pest-desk.tsx:872-894`; `pest-plan.ts:1100-1105`); for voles the only control is rodent baiting (`wildlife.ts:122-130`) |
| Control list: cost, efficacy, duration, habituation, Remove | partial | partial | no | Rodent control shows cost/acre, 62%, 60 d and Install (`pest-desk.tsx:895-975`); installed rows have no efficacy or days and Remove is disabled (`976-1013`; `field-state.ts:341-346`) |
| Damage to root crop or storage, estimated and capped | partial | no | no | Only a hidden whole-field yield factor (`wildlife.ts:504-530`) and a cap badge (`pest-desk.tsx:800-804`); no storage-edge pressure or storage loss, though the Storage desk has its own heating flags for structures (`storage-desk.tsx:296-313`) |
| Four-control cap per field | partial | no | no | Counted across all fields per species (`pest-plan.ts:1117-1142`) against the engine's per-field cap (`wildlife.ts:681-683`) |
| Separate field and storage-edge scouting | no | no | no | The field picker lists fields only (`action-catalog.ts:1605-1640`); `scout_wildlife` takes a single `fieldId` (`registry/wildlife.ts:37-44`); no storage-edge target exists in the tool or projection |
| Install dialog with control/field pickers and preview | partial | partial | no | Control picker is name + id (`entity-options.ts:248-254`); field is bound to `wildlifeChips[0]` (`pest-desk.tsx:184`, `190-205`); the deal section has no wildlife economics (`action-summary.ts:445-485`) |
| In-dialog receipt | partial | partial | no | Generic receipt stage with money lines and `Do another` (`action-dialog.tsx:1043-1134`); no scouting receipt and no damage delta |
| Stale observation unusable | partial | partial | no | Stale chip exists; Install is disabled only when every field is stale (`pest-desk.tsx:185-186`, `950-954`); the engine silently uses hidden pressure (`wildlife.ts:691-702`) |
| Warnings | partial | no | no | Pressure >= 0.3 and complaint-risk alerts only (`wildlife.ts:829-880`); no winter/early-peak, cap or habituation warning |
| Refusals with a next action | partial | partial | no | Three codes have copy (`language.ts:57-61`); no stale or out-of-season code; the cap copy says `settle or archive` rather than remove (`language.ts:61`) |
| Journal/inbox | yes | partial | - | Journal lists done/refused with code text and result details (`journal-panel.tsx:403-428`); wildlife notices carry their enabling tool (`wildlife.ts:857-866`) |
| Empty state | partial | partial | - | Generic wildlife empty states (`pest-desk.tsx:807-810`, `1028-1031`); not vole- or storage-specific |
| AI cockpit view | no | no | partial | `scout_wildlife` groups under `pest` (`decision-trace.ts:63`); `install_wildlife_control` and `get_wildlife_status` fall into `other` (`94-103`); counts and error codes only (`decision-trace-panel.tsx:293-346`, `348-419`) |
| Text bands, summary and units | partial | yes | no | Native table with caption (`pest-desk.tsx:895-916`); no wheel summary; pressure has no band word |

## Gaps

Fixed since the previous report: none. Every item below was re-checked against the current code.

- **No vole pressure** - the projection publishes one maximum across species (`wildlife.ts:551-566`, `586-622`; `observe-alerts.ts:3958-3968`), so the Voles card has no vole number even though the engine keeps per-species values (`wildlife.ts:202-229`, `232-269`).
- **The all-year band hides the early peak** - `inSeason` is always true for a 0-365 window (`wildlife.ts:69-70`; `pest-plan.ts:1130-1134`), so the badge says nothing about the day-30 peak or the winter preparation the prompt is about.
- **No stage or season trigger** - the chip appears whenever a field has the wildlife seam (`crop-plan.ts:350-364`; `observe-alerts.ts:3933-3970`); there is no damp/cold spell, no root harvest moment and no post-harvest storage cue.
- **No storage edge** - both tools take one `fieldId` and resolve it against `state.fields` (`registry/wildlife.ts:37-44`, `147-153`); the Storage desk reports heating risk (`storage-desk.tsx:296-313`), not vole pressure or damage.
- **No run count** - observations store a 0-1 pressure map (`field-state.ts:348-354`); the prompt's `9 runs` line has no source and would need a count field or different copy.
- **Damage is one hidden yield multiplier** - `wildlifeFieldFactor` folds every species into a single factor (`wildlife.ts:504-530`); no root-crop or quality read is published, and the cap badge is the only number (`pest-desk.tsx:800-804`).
- **The habitat note is missing** - nothing explains that runs cluster along margins and near root storage, so the player has no reason to scout both places.
- **The threshold is not labelled as rodent-control-specific** - the sentence uses the only targeting control (`wildlife.ts:320-337`, `464-480`; `pest-plan.ts:1100-1105`), which happens to be rodent baiting (`wildlife.ts:122-130`), but the card does not say so.
- **The cap is farm-wide and the field is implicit** (`pest-plan.ts:1117-1142`; `pest-desk.tsx:184`, `190-205`).
- **Installed controls are shells** with no efficacy or days and no Remove (`pest-desk.tsx:976-1008`), so habituation and replacement cannot be played.
- **Stale is contradicted by the engine** (`wildlife.ts:691-702`; `registry/wildlife.ts:204-208`).
- **No vole identity** - no silhouette, no habitat note, no storage section, no empty state, no suggestion except stale scouting (`suggestions.ts:268-281`).
- **The AI trace cannot group a vole decision** (`decision-trace.ts:63`, `94-103`).
- **(new) Voles can never damage a root crop** - the profile's crop list is `alfalfa`, `corn`, `soybean` (`wildlife.ts:66`) while the game's root crops are `potato` and `sugar_beet` (`catalog/schemas.ts:44-62`; `catalog/loader.ts:133`); `wildlifePressure` returns 0 when the crop is not in the list (`wildlife.ts:207-219`), so the root-cellar and stored-feed story has no engine target.
- **(new) The pressure envelope is a half-year, not year-round** - with peak 30 and spread 120 the seeded pressure is positive only on days 0-149 (`wildlife.ts:221-226`), while the card's window says 0-365 (`wildlife.ts:69-70`); after day 149 the chip can read pressure 0 without saying why.
- **(new) The season badge ignores the planted-stand gate** - `inSeason` reads only the day window (`pest-plan.ts:1130-1134`) while damage also requires a planted stand (`wildlife.ts:486-498`).
- **(new) Disabled reasons are hover-only and both buttons miss the 44 px target** - `Install` and `Remove` are `size="sm"` (`pest-desk.tsx:947-950`, `997-1000`), `h-7` = 28 px (`button.tsx:21-26`), with cap/stale reasons in `title` (`955-962`).
- **(new) The prompt's UX spec documents failure rather than success** - 11 of the 12 prompt-specific Playwright cases are `test.fail(true, ...)` (`ux_playwright/specs/plan-prompt/wildlife-04-vole.e2e.ts:76-278`).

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

- Project per-species observation values and a per-location observation (field, storage edge) instead of one field maximum (`wildlife.ts:232-269`; `observe-alerts.ts:3958-3968`).
- Add a storage-edge scouting target and a storage damage estimate (`registry/wildlife.ts:37-44`; `wildlife.ts:504-530`).
- Project `efficacy`, `daysLeft`, `habituated` and a per-field cap count from `controlEfficacy` (`wildlife.ts:272-291`).
- Add a run-count or presence-count field if the `9 runs` copy is kept (`field-state.ts:348-354`).
- Add `remove_wildlife_control` so habituation has a response (`registry/wildlife.ts:27-286`).
- Bind the install location explicitly instead of `wildlifeChips[0]` (`pest-desk.tsx:184`, `190-205`).
- Stop the hidden-pressure fallback on stale observations (`wildlife.ts:691-702`).
- Emit early-peak and winter alerts (`wildlife.ts:829-880`).
- Add wildlife and storage groups to the decision trace (`decision-trace.ts:63`, `94-103`).
- Add `language.ts` copy for stale, out-of-season and the wildlife cap (`language.ts:57-61`).
- Extend the vole crop list to the root crops the prompt names, or change the prompt's crop story (`wildlife.ts:66`; `catalog/schemas.ts:44-62`).

## Accessibility

- Species and band are silhouette + word + number, never colour alone - today there is no band word and no silhouette (`crop-plan.ts:350-364`).
- The year wheel is `role="img"` with a text summary that names the all-year band and the early peak (`work-window-strip.tsx:45-48` shows the pattern).
- Each location row is a list item with its own label, day and pressure; `Not scouted` is text, not an empty cell - no location rows exist yet.
- The control table has a caption, column headers and row headers (`pest-desk.tsx:895-916`, `926-931`).
- Units on every number: `¢`, `acres`, `days`, `%`; tabular figures for pressure and money (`pest-desk.tsx:933-940`).
- Keyboard path: field card -> Vole card -> location -> scout/install -> review -> confirm. The action dialog has Escape with a discard guard (`action-dialog.tsx:262-271`) and focus restore through the trap (`use-focus-trap.ts:7-59`); the shared guided-flow frame has neither (`game-flows.tsx:260-322`).
- Reduced motion: no wildlife animation exists, so updates are already instant.
- At 360 px the wheel, habitat note and control list should stack in one column; not verified this run - the spec's `noOverflow360` and `axeClean` sit inside an expected-fail case (`ux_playwright/specs/plan-prompt/wildlife-04-vole.e2e.ts:231-242`).
- `Scout again` and `Remove` keep 44 px targets - `Remove` is 28 px today (`pest-desk.tsx:997-1000`; `button.tsx:21-26`).

## Player mental model and learnability

- **Prerequisites:** the student knows root crops and stored feed can be damaged and that a storage edge can carry its own pressure.
- **Likely misconception:** voles are a summer field problem. The band runs all year with an early peak, and damage can hit stored roots as well as the field.
- **First success:** scout the margin and the storage edge, read the pressure, and install one control that lowers the damage estimate before winter.
- **Teaching order:** the year-round wheel and early peak, the habitat note, scouting both locations, the threshold, then winter control and replacement.
- **Safe practice:** the first voles appear around the first root harvest and scouting is free on a small field.

## Usability risks

- **Scouting the field but not storage** - prevention: the habitat note names storage and the card offers both locations; recovery: the storage row keeps its own scouting and estimate. Today the tool takes one field id (`registry/wildlife.ts:37-44`).
- **Reading a year-round band as "nothing to do"** - prevention: the early peak marker and a sentence about preparing before it; recovery: the suggestion card fires near the peak. Today there is no peak marker and the suggestion is stale-only (`suggestions.ts:268-281`).
- **Buying below break-even** - prevention: the threshold card and the below-break-even button state with an explicit override; recovery: remove the control. Today the override is not on the curated action (`action-catalog.ts:1086-1096`).
- **Using a stale count in a year-round season** - prevention: the 30-day chip disables install; recovery: `Scout again` refreshes both locations. Today the gate is farm-wide (`pest-desk.tsx:950-954`).
- **Mistaking storage loss for the field's loss** - prevention: the damage card titles its location and crop; recovery: the storage row shows its own estimate. Today there is no storage estimate at all.
- **Missing observation read as zero pressure** - prevention: the meter and location rows say `Not scouted`; recovery: `Scout` sits in the same row. Today an unscouted field is simply absent (`pest-plan.ts:1167-1174`).
- **(new) Believing voles threaten the root crop you planted** - prevention: the species crop list and the pressure read should agree; recovery: show `not a host crop` rather than a silent zero (`wildlife.ts:66`, `207-219`).

## Emotional experience and pacing

- **Before:** low-grade unease in the cold season.
- **During:** careful inspection of margins and the storage edge.
- **After:** quiet satisfaction at a clean root cellar.
- **Peak and ending:** finding the runs before the damage is the peak; the storage check is the ending. Keep it a slow pressure, not a jump scare.

## Juice and feedback moments

- **Control installed** (level 2): the trap line appears at the margin and the pressure number eases; reduced motion: instant chip; sound: none. Not implemented - the installed row is text (`pest-desk.tsx:976-1008`).
- **Storage damage estimate changes** (level 1): the storage card updates its ¢ and share; reduced motion: same; sound: none. Not implemented - there is no storage damage.
- **Early-peak marker crossed** (level 1): the wheel's peak marker passes today and the card changes its sentence; reduced motion: static wheel; sound: none. Not implemented - there is no wheel (`pest-plan.ts:1138`).

## Open questions

- Do students understand that a year-round band still has an early peak worth preparing for?
- Is storage damage visible enough to make winter control feel urgent?
- Should the habitat note link straight to a mowing or margin action?
- Should the vole profile include root crops, or should the prompt stop promising them?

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

- Seasonal pressure, damage per animal-day, the cap and the threshold are engine calibration (`wildlife.ts:32-83`, `148-155`, `318-402`).
- Control values and habituation are engine and catalog data (`wildlife.ts:93-131`).
- Storage loss modelling and the storage-edge pressure target are engine work (`wildlife.ts:504-530`; `registry/wildlife.ts:37-44`).
- The run count, if kept, is an observation field the engine must publish (`field-state.ts:348-354`).
- The prompt's 40% cap is a calibration target; the engine caps at 18% (`wildlife.ts:148-155`).
