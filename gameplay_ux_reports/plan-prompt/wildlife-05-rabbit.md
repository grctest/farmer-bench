# Rabbit pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-05-rabbit.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - rabbits appear on the shared Wildlife card with a meaningful spring in-season badge, the repellent row in the catalogue and a threshold sentence, but there is no rabbit pressure, no spring wheel or days-left, no edge model or browse note, no rabbit fence, no damage estimate, and installed repellent cannot show its unusually fast habituation or be replaced.

## What the prompt asks for

- Rabbit pressure as a short spring window the player can prepare for; damage on the crop or lot quality, capped and estimated; control stays economic (threshold first, then cost, then habituation); controls are bounded to four per field and observations expire after 30 days; habitat edges are taught so mowing and fencing decisions matter.
- Guided Farm: a rabbit-silhouette `Wildlife` chip, a Rabbit card, suggestion cards, journal and inbox; Manual: `More Tools` -> `Crops`/`Wildlife`, field detail with species and controls; AI cockpit: a `Wildlife` job view with observation, threshold, control and damage.
- Card contents: pressure meter with threshold marker, season wheel with the spring band and peak, browse note, observation line (`Scouted day 58 - 6 sightings, pressure 0.48`) with age chip and `Scout again`, threshold card, control list with cost/efficacy/days left/habituation/Remove, damage card with the 40% cap, empty state. Scout and install forms: field picker with edge and last scouting date, control picker listing fencing, traps and habitat work with cost/efficacy/days, pressure bounded 0-1 with a band word, cheapest break-even control preselected, cap `2 of 4` inline.
- Before install: control, cost, cash before -> after, efficacy, duration and verdict together, with `Late for this window` when the spring window is already open; in-dialog receipt after install: fence line added, ¢ charged, cash after, browse estimate change, `Do another` and `Done`.
- Warnings: spring window open, rising pressure, stale observation, cap reached, habituated; failure recovery for out-of-season, stale, capped, unaffordable, habituated and duplicate cases, with nothing spent on a refusal.
- Workers: fence and trap work as crew work orders; a guardian dog as a living control. Accessibility: keyboard path, text + icon bands, textual wheel summary, units, tabular figures, static wheel, 44 px targets, no 360 px overflow, axe clean.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rabbit chip with silhouette and band | partial | partial | no | The aggregate `Wildlife` chip shows pressure, stale and age with no species, silhouette or band (`crop-plan.ts:324-340`; `field-desk.tsx:1530-1560`) |
| Rabbit card | partial | no | no | Shared species card for Rabbits with in/off-season badge, cap badge, season sentence, threshold, repellent row and installed list (`pest-desk.tsx:841-1008`; `wildlife.ts:75-84`) |
| Spring wheel with band, peak and days left | no | no | no | One sentence `Peak day 60, spread 110 days; vulnerable day 0-90` (`pest-plan.ts:1135`); no wheel, marker or days-left note |
| Browse note and edge highlight | no | no | no | No edge term in pressure (`wildlife.ts:204-231`) and no browse copy; the field chip is the only wildlife mark (`field-desk.tsx:1530-1560`) |
| Observation line with sightings, age and `Scout again` | partial | partial | no | Field chips carry pressure/age/confidence/stale (`pest-desk.tsx:1025-1066`); observations store only 0-1 pressure values, so `6 sightings` and sighting locations cannot be produced (`wildlife.ts:815-820`); `Scout again` is a stale-only suggestion (`suggestions.ts:265-274`) |
| Threshold card in words and ¢ | yes | no | no | Break-even pressure plus the cheapest-control price per acre (`pest-desk.tsx:868-890`; `pest-plan.ts:1097-1102`) |
| Control list: cost, efficacy, duration, habituation, Remove | partial | partial | no | Repellent shows $9/ac, 38%, 30 d and Install (`pest-desk.tsx:891-966`); installed rows say `not reported` and Remove is disabled (`967-1004`; `wildlife.ts:717-722`) |
| Rabbit fencing and habitat work | no | no | no | `deer_fence` targets deer only and `repellent` is the only rabbit control (`wildlife.ts:97-123`); no mowing or habitat control exists |
| Damage card, crop or lot, estimated and capped | partial | no | no | A hidden whole-field yield factor (`wildlife.ts:506-532`) plus the cap badge (`pest-desk.tsx:796-801`); no per-field estimate and no lot-quality path |
| Four-control cap per field | partial | no | no | Counted across all fields (`pest-plan.ts:1119-1139`) against the engine's per-field cap (`wildlife.ts:689-691`) |
| Install dialog with field/control pickers and preview | partial | partial | no | Control picker is name + id (`entity-options.ts:248-254`); field is bound to `wildlifeChips[0]` (`pest-desk.tsx:183-198`); generic dry run without economics (`action-dialog.tsx:457-510`) |
| Late-window warning before fencing | no | no | no | The window is a sentence and the dialog has no late state (`pest-plan.ts:1135`; `action-dialog.tsx:457-510`) |
| In-dialog receipt | partial | partial | no | Generic receipt with money lines and `Do another` (`action-dialog.tsx:443-455, 902-920`); no fence line or browse delta |
| Stale observation unusable | partial | partial | no | Stale chip exists; Install is disabled only when every field is stale (`pest-desk.tsx:184-185, 941-953`); the engine uses hidden pressure (`wildlife.ts:699-703`) |
| Habituation visible | partial | no | no | `habituationPerDay` is in the catalogue (`wildlife.ts:122`) but installed rows cannot report efficacy or the habituated flag (`pest-desk.tsx:967-1004`) |
| Warnings | partial | no | no | Pressure >= 0.3 and complaint risk (`wildlife.ts:837-888`); no spring-window, cap or habituation alert |
| Refusals with a next action | partial | partial | no | Three codes have copy (`language.ts:52-58`); no stale or out-of-season code; no `Late for this window` |
| Journal/inbox | yes | partial | - | Journal lists done/refused with code text (`journal-panel.tsx:412-417`); wildlife notices carry their enabling tool (`wildlife.ts:868-874`) |
| Empty state | partial | partial | - | Generic wildlife empty states (`pest-desk.tsx:803-806, 1019-1022`); not rabbit- or hedgerow-specific |
| AI cockpit view | no | no | no | `scout_wildlife` groups under `pest` (`decision-trace.ts:61`); `install_wildlife_control` and `get_wildlife_status` fall into `other` (`decision-trace.ts:91-100`); counts and errors only (`decision-trace-panel.tsx:295-380`) |
| Text bands, summary and units | partial | yes | no | Native table with caption (`pest-desk.tsx:891-913`); no wheel summary; no band word |

## Gaps

- **No rabbit pressure.** The projection publishes one maximum across species (`observe.ts:1223-1234`; `wildlife.ts:594-630`), so the Rabbits card cannot show a rabbit number despite per-species values in the engine (`wildlife.ts:233-271`).
- **The spring window has no shape.** The badge is honest for the 0-90 window (`wildlife.ts:75-84`; `pest-plan.ts:1127-1131`), but there is no wheel, no days-left, no "prepare before it opens" and no late label.
- **Edge clustering is not modelled.** `wildlifePressure` depends on crop, day and a seeded draw only (`wildlife.ts:204-231`); there is no hedgerow or edge term, so the browse note and edge highlight cannot be truthful yet.
- **No rabbit fence.** `deer_fence` targets deer only (`wildlife.ts:97-105`), and `repellent` is the sole rabbit control (`wildlife.ts:115-123`); the prompt's fencing decision is unplayable.
- **Habituation cannot be seen.** Repellent habituates fastest of all controls (0.009/day, `wildlife.ts:122`) but installed rows cannot report efficacy or the habituated flag (`pest-desk.tsx:967-1004`), and there is no removal or replacement tool (`registry/wildlife.ts:27-286`).
- **No sighting detail.** Observations store a pressure map only (`wildlife.ts:815-820`); `6 sightings` and "where the sightings were" have no field.
- **Damage is one hidden yield factor** (`wildlife.ts:506-532`); no edge share, crop name or lot-quality read, and the cap is a badge only (`pest-desk.tsx:796-801`).
- **The cap is farm-wide and the field is implicit** (`pest-plan.ts:1119-1139`; `pest-desk.tsx:183-198`).
- **The threshold prices repellent only** (`wildlife.ts:322-339, 464-481`; `pest-plan.ts:1097-1102`), yet it is printed as a general break-even.
- **Stale is contradicted by the engine** (`wildlife.ts:699-703`).
- **No rabbit identity** - no silhouette, browse note, edge mark, empty state or spring suggestion (the only wildlife suggestion is stale scouting, `suggestions.ts:265-274`).
- **The AI trace cannot group a rabbit decision** (`decision-trace.ts:61, 91-100`).

## Proposed UX

- **Wildlife chip** on the field tile and Field desk: a rabbit silhouette, a band word and a stale dot. In the spring window it reads `Rabbits · window open · 34 d left`; before it, `Rabbits · window opens in 12 d`.
- **Rabbit card** at Pest desk > Wildlife (species tab): header `Rabbits · pressure watching (0.48) · peak day 60 · window day 0-90`.
  - **Season wheel**: a year ring with the spring band, the peak marker and today, reusing the `WorkWindowStrip` band geometry (`work-window-strip.tsx:14-70`); the text summary reads `Spring window, day 0-90; peak around day 60; 34 days left`.
  - **Browse note**: `Damage clusters at field edges and hedgerows - the edge is worth more protection than the middle.`
  - **Observation line**: `Scouted day 58 · pressure 0.48 · confidence 71%` with a fresh/aging/stale chip and `Scout again - $15 + 25¢/ac`.
  - **Pressure meter** with the threshold notch and `Repellent pays above the notch; at 0.48 you are above it.`
  - **Threshold card**: `Repellent starts paying around pressure 0.22 · $9/ac`.
  - **Control list**: Control | Cost | Efficacy | Lasts | Habituation | Remove; repellent reads `fades 0.9%/day - plan to replace it in ~30 d`, and the cap reads `1 of 4 on Field 2`.
  - **Damage card**: `Browse estimate $180 · 1.2% of crop value · capped at 18% · Field 2 (soybean)`.
- **Install flow**: field picker defaults to the field in view and shows its edge and last scouting date; control rows read `Olfactory repellent · $9/ac · 38% · 30 d · fades 0.9%/day`; when the window is open the dialog prints `Late for this window - the repellent still cuts browse, but the stand has already been exposed`. Cap `1 of 4` inline; cash before -> after as `estimate`.
- **Receipt**: control added, ¢ charged, cash after, browse estimate change, `Do another` and `Done`.
- **Empty state**: `No rabbits recorded. Scout the hedgerow to start a log.`
- **Primary flow**: notice chewed rows -> chip -> scout the edge -> read the spring wheel and the notch -> compare fencing/habitat (when catalogued) with repellent -> install or accept the loss -> watch the browse estimate -> recheck after two weeks and replace the habituated control.

## Data and server needs

- Project per-species observation values instead of one maximum (`observe.ts:1223-1234`; `wildlife.ts:233-271`).
- Add an edge/hedgerow term to the pressure or at least an edge-scoped observation (`wildlife.ts:204-231`).
- Project `efficacy`, `daysLeft`, `habituated` and a per-field cap count (`wildlife.ts:273-293`).
- Add a sighting count and location field if the observation copy keeps them (`wildlife.ts:815-820`).
- Add rabbit-targeting fencing and a habitat/mowing control, or cut those rows from the card (`wildlife.ts:96-133`).
- Add `remove_wildlife_control` (`registry/wildlife.ts:27-286`).
- Project a per-field damage estimate with crop and edge share against the cap (`wildlife.ts:506-532`).
- Bind the install field explicitly (`pest-desk.tsx:183-198`) and stop the stale hidden-pressure fallback (`wildlife.ts:699-703`).
- Emit spring-window, cap and habituation alerts (`wildlife.ts:837-888`).
- Add wildlife groups to the decision trace (`decision-trace.ts:61, 91-100`).
- Add `language.ts` copy for stale, out-of-season, late-window and the wildlife cap (`language.ts:52-58`).

## Accessibility

- Species and band are silhouette + word + number, never colour alone.
- The spring wheel is `role="img"` with a text summary that includes band, peak and days left (`work-window-strip.tsx:42-47` shows the pattern).
- The browse note is visible text, not a hover-only tip on the field.
- The control table has a caption, column headers and row headers (`pest-desk.tsx:891-913`).
- Units on every amount (`¢`, `acres`, `days`, `%`); tabular figures on pressure and money.
- Keyboard path: field card -> Rabbit card -> scout/install -> review -> confirm, focus returning to the card, Escape with the discard guard (`action-dialog.tsx:215-235`).
- Reduced motion: static wheel and instant meter changes.
- At 360 px the wheel, browse note and control list stack in one column; `Scout again` and `Remove` keep 44 px targets.
- Axe serious/critical clean on the card and the install dialog; the wheel's accessible name is its visible summary.

## Player mental model and learnability

- **Prerequisites:** the student can scout a field edge and read a pressure band.
- **Likely misconception:** rabbits damage the whole field evenly. Browse clusters at edges and hedgerows, so protecting the edge protects most of the value.
- **First success:** scout the hedgerow, see the spring pressure, and put one control on the edge before the first browse.
- **Teaching order:** the spring window on the wheel, edge scouting, the threshold, the control choice, then rechecking for habituation.
- **Safe practice:** the first rabbits appear after the first seedling planting, the damage cap keeps the lesson affordable and scouting a small field is cheap.

## Usability risks

- **Fencing after the window opens** - prevention: the spring band, days-left note and `Late for this window` in the dialog; recovery: the control still cuts browse and the summary says it is late.
- **Browsing in the wrong area** - prevention: the browse note and the edge highlight; recovery: the observation names where the sightings were (once the field exists).
- **Using a stale count** - prevention: the 30-day chip disables Install; recovery: `Scout again`.
- **Buying below the threshold** - prevention: the button states `Below break-even`; recovery: an explicit override or removal.
- **Edge damage shown as a whole-field average** - prevention: the damage card names the edge share and the field marks the sighting area; recovery: the observation lists locations.
- **A disabled `Install` with the reason on hover only** - prevention: cap, cash gap and stale count each print their reason and next action beside the button; recovery: `Remove one`, `Scout again` or the ¢ gap.

## Emotional experience and pacing

- **Before:** noticing chewed rows early.
- **During:** a quick, low-cost decision about the edge.
- **After:** satisfaction when the rows recover; mild annoyance when the rabbits move along the hedge.
- **Peak and ending:** the first browse-free week is the peak; the season summary is the ending. Remove the feeling that the hedgerow is a lost cause.

## Juice and feedback moments

- **Fence or repellent installed** (level 2): the line draws along the edge and the browse estimate drops; reduced motion: instant line; sound: none.
- **Browse found** (level 1): the field edge highlights with the browse note; reduced motion: same; sound: none.
- **Habituation step** (level 1): the control label changes and the efficacy number falls; reduced motion: same; sound: none.

## Open questions

- Does the edge model teach habitat thinking, or does it just look like a random damage multiplier?
- Is rabbit fencing visually distinct enough from the deer fence to avoid confusion?
- Should mowing the hedgerow be offered as a habitat control here?

## Acceptance criteria

- [ ] A student can scout and control rabbits without reading JSON or a tool name.
- [ ] The spring season and peak are visible.
- [ ] Damage is a crop or lot effect, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation.
- [ ] Below-threshold purchases are discouraged.
- [ ] The cap and stale observations are enforced.
- [ ] The result appears in the journal/inbox and a refusal changes nothing.
- [ ] The spring window and days left are visible before fencing, and a fence set after it opens is labelled late rather than hidden.
- [ ] Browse damage is an estimate that names the crop, the edge share and the 18% engine cap, never a settled loss.
- [ ] `Install` is never disabled without a written reason (cap, cash gap, stale count) and a next action.
- [ ] Card and install dialog pass axe, keyboard (Escape, focus return) and 360 px overflow checks.
- [ ] A test names the behaviour: the observation names where the sightings were, habituation lowers efficacy visibly, and a refusal changes nothing.

## Core dependencies (out of scope)

- Seasonal pressure, damage per animal-day, the cap and the threshold are engine calibration (`wildlife.ts:34-85, 150-157, 320-404`).
- Control values, habituation and duration are engine and catalog data (`wildlife.ts:96-133`).
- Crop and lot damage settlement are engine rules (`wildlife.ts:506-532`), and the prompt's 40% cap is a calibration target against the engine's 18%.
- Edge-scoped pressure and sighting locations are engine observation work (`wildlife.ts:204-231, 815-820`).
- Rabbit fencing and habitat controls are catalogue additions (`wildlife.ts:96-133`).
