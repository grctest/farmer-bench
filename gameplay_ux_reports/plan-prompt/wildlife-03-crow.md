# Crow pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-03-crow.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - crows exist as one of five species on a shared Wildlife card with the netting catalogue, a break-even sentence and one honest sunflower bird-exposure read, but the card has no crow pressure of its own, no season wheel or vulnerable-stage banner, no scare device or habituation story, no stand or lot damage estimate for corn and soybean, and the cap is counted farm-wide.

## What the prompt asks for

- Crow pressure visible in its real window: fresh seed and seedlings are the vulnerable stage, with days of risk left; the season is shown honestly - active band and peak day - with any disagreement explained rather than hidden.
- Damage written on the stand (plant count) or the lot quality, never a scouting note; control stays economic (threshold first, purchase second, habituation later) and observations are bounded, dated and expired after 30 days.
- Guided Farm: a crow-silhouette `Wildlife` chip after planting, a Crow card, suggestion cards, journal and inbox; Manual: `More Tools` -> `Crops`/`Wildlife`, a field species list and explicit controls; AI cockpit: a `Wildlife` job view with observation, threshold, control and stand outcome.
- Card contents: pressure meter with threshold marker, season wheel with band + peak, observation line with age chip and `Scout again`, threshold card in words and ¢, control list with cost/efficacy/days left/habituation/Remove, damage card in ¢ and share with the cap, empty state. Install dialog: field preselected from the opened card, control as a picker with cost/efficacy/days, pressure bounded 0-1 with a band word, cap `2 of 4` inline, cheapest clearing break-even preselected.
- Before install: the deal (control, cost, cash before -> after, efficacy, duration, verdict); after: an in-dialog receipt with `Do another` and `Done`; failure recovery for out-of-season, stale, capped, unaffordable, habituated and duplicate installs, with refusals costing nothing and staying in the journal.
- Warnings: seedlings at risk, rising pressure, stale observation, cap reached, habituated control; never hide the stand loss or the cap.
- Workers: a scare install as a small work order and a guardian dog as a living control.
- Accessibility: keyboard path, text + icons for season and pressure, a text summary including the mismatch note, units, tabular figures, static wheel under reduced motion, 44 px targets, no 360 px overflow.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crow chip with silhouette and band | partial | partial | no | One aggregate `Wildlife` chip per field with raw pressure, stale flag and age; no species, silhouette or band (`crop-plan.ts:324-340`; `field-desk.tsx:1530-1560`; tiles via `view-model.ts:176`) |
| Crow card identity | partial | no | no | Shared species cards list all five species at once with in/off-season badge, cap badge, season sentence, threshold, control table and installed rows (`pest-desk.tsx:841-1008`); no per-species page or crow copy |
| Vulnerable-stage banner with days left | no | no | no | Vulnerability is run-day window plus a planted stand only (`wildlife.ts:488-500`); no stage, days-left or banner projection |
| Season wheel with band, peak and mismatch note | no | no | no | One sentence `Peak day 200, spread 100 days; vulnerable day 40-260` (`pest-plan.ts:1135` from `wildlife.ts:55-64`); the only year strip renders crop windows (`work-window-strip.tsx:14-70`) |
| Pressure meter with threshold marker | partial | no | no | Threshold is prose (`pest-desk.tsx:868-875`); the field chip is the only meter and it is max-across-species (`wildlife.ts:553-568`) |
| Observation line with age chip and `Scout again` | partial | partial | no | Field chips carry pressure/age/confidence/stale (`pest-desk.tsx:1025-1066`); `Scout again` appears only as a stale suggestion (`suggestions.ts:265-274`); no per-species line or scout day |
| Threshold card in words and ¢ | yes | no | no | Break-even pressure text plus the cheapest-control price per acre (`pest-desk.tsx:868-890`; `pest-plan.ts:1097-1102`) |
| Control list: cost, efficacy, duration, habituation, Remove | partial | partial | no | Netting row shows cost/efficacy/lasts/Install (`pest-desk.tsx:891-966`); installed rows print `not reported` and a disabled Remove (`967-1004`) because records keep only id and day (`wildlife.ts:717-722`); no removal tool (`registry/wildlife.ts:27-286`) |
| Damage on the stand or lot, with cap | partial | no | no | Sunflower bird exposure is computed and published as `birdDamagePct` (`wildlife.ts:437-462`; `observe-alerts.ts:3944-3972`) and shown in the Field desk (`field-desk.tsx:1555-1557`); corn/soybean crows only move a hidden yield factor (`wildlife.ts:506-532`); the 18% cap is a badge (`pest-desk.tsx:796-801`) |
| Four-control cap per field | partial | no | no | The species card counts installed rows across every field (`pest-plan.ts:1119-1139`) while the engine caps per field (`wildlife.ts:689-691`) |
| Install dialog: pickers, preview, defaults | partial | partial | no | Control picker lists name + id only (`entity-options.ts:248-254`); field picker lists fields (`action-catalog.ts:1889-1912`); the field is hard-bound to `wildlifeChips[0]` (`pest-desk.tsx:183-198`); generic dry run (`action-dialog.tsx:457-510`); economics only in success details (`wildlife.ts:756-771`) |
| In-dialog receipt | partial | partial | no | A receipt stage keeps money lines from `details` and `Do another` (`action-dialog.tsx:443-455, 902-920`); it has no control count, days left or stand change |
| Stale observation unusable | partial | partial | no | The stale chip exists; Install is disabled only when every scouted field is stale (`pest-desk.tsx:184-185, 941-953`); the engine silently uses hidden pressure on a stale field (`wildlife.ts:699-703`) |
| Warnings | partial | no | no | Pressure >= 0.3 and complaint-risk alerts (`wildlife.ts:837-888`); no seedling, cap or habituation alert |
| Refusals with a next action | partial | partial | no | `DUPLICATE_CONTROL`, `BELOW_ECONOMIC_THRESHOLD` and `RECORD_CAP_EXCEEDED` have copy (`language.ts:52-58`); the outcome banner links `enablingTool` when supplied (`outcome-banner.tsx:535-556`); no stale or out-of-season code |
| Journal/inbox | yes | partial | - | Journal lists done/refused with code text (`journal-panel.tsx:412-417`; `language.ts:377-391`); wildlife notices carry their enabling tool (`wildlife.ts:868-874`) |
| Empty state | partial | partial | - | Generic `No wildlife control records reported` and `No wildlife observation on any field` (`pest-desk.tsx:803-806, 1019-1022`); never crow-specific |
| AI cockpit view | no | no | no | `scout_wildlife` groups under `pest` by the `scout_` prefix (`decision-trace.ts:61`); `install_wildlife_control` and `get_wildlife_status` fall into `other` (`decision-trace.ts:91-100`); the panel shows counts and errors only (`decision-trace-panel.tsx:295-380`) |
| Text bands, summary and units | partial | yes | no | The table has a caption and headers (`pest-desk.tsx:891-913`); chips are text badges (`1025-1066`); there is no wheel summary and pressure has no band word |

## Gaps

- **No crow pressure.** The field projection publishes one maximum across species (`observe.ts:1223-1234`; `wildlife.ts:594-630`) although the engine stores per-species values (`wildlife.ts:233-271`), so the Crows card cannot print a crow number, band or crow-specific break-even.
- **`In season` is the only season state.** Peak day 200 and window 40-260 live in the profile (`wildlife.ts:55-64`) and are printed as prose (`pest-plan.ts:1135`); there is no marker, band, days-left or mismatch note if a profile ever disagrees with itself.
- **No vulnerable-stage read.** `wildlifeVulnerableOnDay` gates on run day and "a stand is planted" (`wildlife.ts:488-500`); a seedling and a mature stand read the same, so the banner's days of risk has no data behind it.
- **Stand loss is a hidden multiplier.** `wildlifeFieldFactor` folds every species into one yield factor (`wildlife.ts:506-532`); no stand count, no lot-quality path and no per-species damage estimate reaches the UI. The only crow-specific number is sunflower bird exposure (`wildlife.ts:437-462`), which is tied to netting rather than to crow pressure.
- **The scare loop cannot be played.** `bird_netting` is the only crow control (`wildlife.ts:106-114`); there is no scare device or guardian animal, and habituation exists only as `habituationPerDay` in the catalogue.
- **The threshold prices netting only.** `economicThresholdForSpecies` resolves the cheapest targeting control (`wildlife.ts:322-339, 464-481`), yet the card prints one break-even as if it covered every device.
- **The cap is farm-wide and the field is implicit.** The species card counts rows across all fields (`pest-plan.ts:1119-1139`) and install binds `wildlifeChips[0]` (`pest-desk.tsx:183-198`).
- **Installed controls are shells.** Rows read `not reported` for efficacy, days left and habituation with Remove disabled (`pest-desk.tsx:967-1004`), and the card admits it in a footnote (`1000-1004`).
- **The stale gate contradicts the engine.** The desk blocks Install when all fields are stale, yet `installWildlifeControl` falls back to hidden pressure (`wildlife.ts:699-703`).
- **The `RECORD_CAP_EXCEEDED` copy is wrong for the wildlife cap** - "settle or archive first" (`language.ts:56`) instead of "remove a control".
- **`DUPLICATE_CONTROL` promises actions that do not exist** - "strengthen or remove the existing one" (`language.ts:52-53`), with no strengthen or remove tool.
- **No crow-specific identity anywhere** - no silhouette, crow card, crow empty state or post-planting suggestion (the only wildlife suggestion is stale scouting, `suggestions.ts:265-274`).
- **The AI trace cannot tell a crow decision.** `scout_wildlife` groups under `pest` and `install_wildlife_control` under `other` (`decision-trace.ts:61, 91-100`), and the panel shows call and error counts only (`decision-trace-panel.tsx:295-380`).

## Proposed UX

- **Wildlife chip** on the field tile and Field desk: a crow silhouette, a band word (`quiet`, `watching`, `heavy`) and a stale dot. After planting it reads `Crows · seedlings at risk · 18 d`; opening it goes to the Crow card for that field.
- **Crow card** at Pest desk > Wildlife, one species at a time (Crows | Geese | Deer | Voles | Rabbits as tabs with silhouette and count): header `Crows · pressure watching (0.44) · peak day 200 · risk day 40-260`.
  - **Pressure meter** with the threshold notch and one sentence: `Netting pays above the notch; at 0.44 you are above it.`
  - **Season wheel**: a year ring with the active band, the peak marker and today, reusing the `WorkWindowStrip` band geometry (`work-window-strip.tsx:14-70`); a mismatch note prints when the peak sits outside the band.
  - **Vulnerable-stage banner**: `Seedlings - crows can pull the stand · 18 days of risk left` from crop stage plus window.
  - **Observation line**: `Scouted day 61 · pressure 0.44 · confidence 87%` with a fresh/aging/stale chip and `Scout again - $15 + 25¢/ac`.
  - **Threshold card**: `Netting starts paying around pressure 0.31 · $34/ac`.
  - **Control list**: Control | Cost | Efficacy | Lasts | Habituation | Remove, each with a plain reading, and `1 of 4 on Field 4`.
  - **Damage card**: `Sunflower bird exposure 12% · estimate · capped at 18% · $480 on 4.0 ac`, and for corn/soybean `Stand/quality loss: not published yet` rather than a fake zero.
- **Install flow**: the field picker defaults to the card's field; control rows read `Bird netting · $34/ac · 70% · 120 d · fades 0.05%/day`; the cap reads `2 of 4` inline; the footer shows `Cash $12,400 -> $12,060 · estimate`. Below break-even the primary button becomes `Below break-even - install anyway` with a checkbox that journals the override.
- **Receipt**: control added, ¢ charged, cash after, days left, with `Do another` and `Done`.
- **Empty state**: `No crows recorded on Field 4. Scout after planting to start a log.`
- **Primary flow**: plant -> chip + seedling banner -> scout -> read pressure against the notch -> compare netting coverage with the risk window -> install or accept the loss -> watch bird exposure or the harvest journal -> recheck when stale.

## Data and server needs

- Project per-species observation values (or a per-species pressure map) instead of one maximum (`observe.ts:1223-1234`; `wildlife.ts:233-271`).
- Project derived control fields - `efficacy`, `daysLeft`, `habituated` - from `controlEfficacy` (`wildlife.ts:273-293`), plus a per-field cap count.
- Project a per-field, per-species damage estimate and share against the cap (`wildlife.ts:506-532`) beside the existing bird exposure (`observe-alerts.ts:3944-3972`).
- Add `remove_wildlife_control` and a strengthen path, or stop promising them in copy (`language.ts:52-53`).
- Bind the install field explicitly and pass the selected field (`pest-desk.tsx:183-198`).
- Publish the season mismatch as a labelled field rather than prose only (`pest-plan.ts:1135`).
- Stop the hidden-pressure fallback on a stale field, or label it in the preview (`wildlife.ts:699-703`).
- Add crow window, cap and habituation alerts (`wildlife.ts:837-888`).
- Add wildlife groups to the decision trace (`decision-trace.ts:61, 91-100`).
- Add `language.ts` copy for stale, out-of-season and the wildlife cap.

## Accessibility

- Species and band are silhouette + word + number; the pressure band never relies on colour.
- The season wheel is `role="img"` with a text summary that includes the peak-outside-window note, mirroring `WorkWindowStrip` (`work-window-strip.tsx:42-47`).
- The control list is a real table with a caption and row headers (`pest-desk.tsx:891-913`).
- Every ¢ figure carries its unit and repeats the cap; pressure prints two decimals with a band word.
- Keyboard path: field card -> Crow card -> scout/install -> review -> confirm, with focus returning to the card and Escape keeping the discard guard (`action-dialog.tsx:215-235`).
- Reduced motion: a static wheel and instant number changes; no count-up.
- At 360 px the wheel, threshold card and control list stack in one column; `Scout again` and each `Remove` keep 44 px targets.
- Axe serious/critical clean on the card and the install dialog; the wheel's accessible name is its visible summary.

## Player mental model and learnability

- **Prerequisites:** the student knows fresh seed is vulnerable, can read a stand count, and knows a scouted number ages.
- **Likely misconception:** crows eat the harvest. They pull seed and seedlings, so the loss is a stand and quality effect that surfaces later in the lot.
- **First success:** after the first corn planting, scout, read crow pressure above the notch and see one control cut the bird-exposure estimate.
- **Teaching order:** the post-planting chip, the seedling banner, scouting and the age chip, the threshold, netting coverage against the risk window, then habituation and replacement.
- **Safe practice:** the first crows arrive on a small corn field, the damage cap bounds the loss, and scouting a small field is cheap.

## Usability risks

- **Scaring after the vulnerable stage has passed** - prevention: the banner shows the days of risk left; recovery: the control can be removed to stop its cost.
- **Reading the aggregate chip as crow pressure** - prevention: the chip names the species and the Crow card owns the number; recovery: the observation line names the scout day.
- **Ignoring a peak/window mismatch** - prevention: both markers on the wheel with an explicit note; recovery: the text summary repeats it.
- **Using a stale observation** - prevention: the 30-day chip disables Install with `Scout again` beside it; recovery: re-scouting refreshes the count.
- **Treating bird exposure as a settled loss** - prevention: the damage card says `estimate`, names the crop and the cap; recovery: the harvest journal shows the realized lot result.
- **Install disabled by the cap with no reason on the face** - prevention: `2 of 4` on the card and in the dialog; recovery: `Remove one` once removal exists.

## Emotional experience and pacing

- **Before:** hope right after planting.
- **During:** irritation at the first black shapes, then a quick economic decision.
- **After:** satisfaction when the stand holds; honesty when the netting came too late.
- **Peak and ending:** the stand surviving the window is the peak; the harvest lot is the ending. Remove the feeling of a silent loss in a log by showing the bird-exposure number move.

## Juice and feedback moments

- **Netting installed** (level 2): the row appears on the field and the bird-exposure estimate drops; reduced motion: instant chip; sound: none.
- **Crows arrive after planting** (level 1): the crow chip and seedling banner appear; reduced motion: same; sound: caw, opt-in.
- **Observation goes stale** (level 1): the age chip turns `stale` with `Scout again` beside it; reduced motion: same; sound: none.

## Open questions

- Is `1.0 - remaining damage` the right way to explain a control's effect, or does it imply a settled number?
- Does the peak/window sentence build trust or look like a bug to a first-time player?
- Should a scare device be a new catalogue control, or is netting enough for the crow lesson?

## Acceptance criteria

- [ ] A student can scout and protect a stand from crows without reading JSON or a tool name.
- [ ] Crow pressure, the season band and the peak marker are visible per species.
- [ ] A peak/active-window mismatch is shown, not hidden.
- [ ] Damage is a stand or lot effect with the cap stated, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation before purchase.
- [ ] Below-threshold purchases are discouraged and require an explicit override.
- [ ] The four-control cap is per field and is shown as `n of 4` before purchase.
- [ ] A stale observation cannot be used silently, and cap/stale/cash refusals each show a next action.
- [ ] The install dialog shows control, cost, cash before -> after, efficacy, duration and verdict, and ends in a receipt with `Do another`.
- [ ] The result appears in the journal/inbox and a refusal changes nothing.
- [ ] The pressure meter says `Not scouted` (never 0) before the first observation.
- [ ] The card and dialog are axe clean, keyboard-complete, and overflow-free at 360 px.
- [ ] A test names the behaviour: a stale observation blocks install, a peak/window mismatch is rendered, and a refusal moves no cash and no control count.

## Core dependencies (out of scope)

- Seasonal pressure curves, damage per animal-day, the cap and the economic threshold are engine calibration (`wildlife.ts:34-85, 150-157, 320-404`).
- Control values, habituation and duration are engine and catalog data (`wildlife.ts:96-133`).
- The active window and peak day are profile values; the UI only displays them (`wildlife.ts:55-64`).
- Stand loss and lot-quality settlement are engine rules (`wildlife.ts:506-532`); the prompt's 40% cap is a calibration target and the engine caps at 18%.
- A scare device, guardian animal or strengthen/remove verbs are catalog and engine additions.
