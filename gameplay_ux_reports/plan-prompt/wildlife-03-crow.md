# Crow pressure - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/wildlife-03-crow.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - crows still appear as one of five species on a shared Wildlife card with the netting catalogue, a break-even sentence and one honest sunflower bird-exposure read, but no gap from the previous report is closed: the card has no crow pressure of its own, no season wheel or vulnerable-stage banner, no scare device or habituation story, no stand or lot damage estimate for corn and soybean, and the cap is counted per species across all fields. This run adds a precise season disagreement: the seeded pressure envelope is positive only on days 101-299 (peak 200, spread 100) while the damage window is day 40-260, so days 40-100 show `In season` with zero pressure and days 261-299 carry pressure after the window closes (`wildlife.ts:53-62`, `221-226`, `486-498`; `pest-plan.ts:1130-1134`). Also verified: the crow crop list omits `corn_early` (`wildlife.ts:56`; `catalog/schemas.ts:44-62`), the season badge ignores the planted-stand gate, `Install`/`Remove` are 28 px with hover-only reasons (`pest-desk.tsx:947-968`, `997-1004`; `button.tsx:21-26`), and the prompt's UX spec is expected-fail in 12 of its 13 cases (`ux_playwright/specs/plan-prompt/wildlife-03-crow.e2e.ts:75-298`).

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
| Crow chip with silhouette and band | partial | partial | no | One aggregate `Wildlife` chip per field with raw pressure, stale flag and age; no species, silhouette or band (`crop-plan.ts:350-364`; `field-desk.tsx:1531-1562`; tiles via `view-model.ts:171-186`) |
| Crow card identity | partial | no | no | Shared species cards list all five species at once with in/off-season badge, cap badge, season sentence, threshold, control table and installed rows (`pest-desk.tsx:845-1017`); no per-species page or crow copy |
| Vulnerable-stage banner with days left | no | no | no | Vulnerability is run-day window plus a planted stand only (`wildlife.ts:486-498`); no stage, days-left or banner projection |
| Season wheel with band, peak and mismatch note | no | no | no | One sentence `Peak day 200, spread 100 days; vulnerable day 40-260` (`pest-plan.ts:1138`; values from `wildlife.ts:53-62`); the only year strip renders perennial windows (`perennial-desk.tsx:480`) |
| Pressure meter with threshold marker | partial | no | no | Threshold is prose (`pest-desk.tsx:872-879`); the field chip is the only meter and it is max-across-species (`wildlife.ts:551-566`) |
| Observation line with age chip and `Scout again` | partial | partial | no | Field chips carry pressure/age/confidence/stale (`pest-desk.tsx:1022-1085`); `Scout again` appears only as a stale suggestion (`suggestions.ts:268-281`); no per-species line or scout day |
| Threshold card in words and ¢ | yes | no | no | Break-even pressure text plus the cheapest-control price per acre (`pest-desk.tsx:872-894`; `pest-plan.ts:1100-1105`) |
| Control list: cost, efficacy, duration, habituation, Remove | partial | partial | no | Netting row shows cost/efficacy/lasts/Install (`pest-desk.tsx:895-975`); installed rows print no efficacy and a disabled Remove (`976-1013`) because records keep only id and day (`field-state.ts:341-346`); no removal tool (`registry/wildlife.ts:27-286`) |
| Damage on the stand or lot, with cap | partial | no | no | Sunflower bird exposure is computed and published as `birdDamagePct` (`wildlife.ts:436-461`; `observe-alerts.ts:3940-3964`) and shown in the Field desk (`field-desk.tsx:1556-1560`); corn/soybean crows only move a hidden yield factor (`wildlife.ts:504-530`); the 18% cap is a badge (`pest-desk.tsx:800-804`) |
| Four-control cap per field | partial | no | no | The species card counts installed rows across every field per species (`pest-plan.ts:1117-1142`) while the engine caps per field (`wildlife.ts:681-683`) |
| Install dialog: pickers, preview, defaults | partial | partial | no | Control picker lists name + id only (`entity-options.ts:248-254`); field targets list fields by id with crop/acres detail (`action-catalog.ts:1605-1640`); the field is hard-bound to `wildlifeChips[0]` (`pest-desk.tsx:184`, `190-205`); the deal section has no wildlife economics (`action-summary.ts:445-485`) |
| In-dialog receipt | partial | partial | no | A receipt stage keeps money lines from details and offers `Do another` (`action-dialog.tsx:1043-1134`); it has no control count, days left or stand change |
| Stale observation unusable | partial | partial | no | The stale chip exists; Install is disabled only when every scouted field is stale (`pest-desk.tsx:185-186`, `950-954`); the engine silently uses hidden pressure on a stale field (`wildlife.ts:691-702`) |
| Warnings | partial | no | no | Pressure >= 0.3 and complaint-risk alerts (`wildlife.ts:829-880`); no seedling, cap or habituation alert |
| Refusals with a next action | partial | partial | no | `DUPLICATE_CONTROL`, `BELOW_ECONOMIC_THRESHOLD` and `RECORD_CAP_EXCEEDED` have copy (`language.ts:57-61`); the outcome banner links `enablingTool` when supplied (`outcome-banner.tsx:552-562`); no stale or out-of-season code |
| Journal/inbox | yes | partial | - | Journal lists done/refused with code text and result details (`journal-panel.tsx:403-428`; `language.ts:1064-1079`); wildlife notices carry their enabling tool (`wildlife.ts:857-866`) |
| Empty state | partial | partial | - | Generic `No wildlife control records reported` and `No wildlife observation on any field` (`pest-desk.tsx:807-810`, `1028-1031`); never crow-specific |
| AI cockpit view | no | no | partial | `scout_wildlife` groups under `pest` by the `scout_` prefix (`decision-trace.ts:63`); `install_wildlife_control` and `get_wildlife_status` fall into `other` (`94-103`); the panel shows counts and error codes only (`decision-trace-panel.tsx:293-346`, `348-419`) |
| Text bands, summary and units | partial | yes | no | The table has a caption and headers (`pest-desk.tsx:895-916`); chips are text badges (`1046-1063`); there is no wheel summary and pressure has no band word |

## Gaps

Fixed since the previous report: none. Every item below was re-checked against the current code.

- **No crow pressure** - the field projection publishes one maximum across species (`wildlife.ts:551-566`, `586-622`; `observe-alerts.ts:3958-3968`) although the engine stores per-species values (`wildlife.ts:202-229`, `232-269`), so the Crows card cannot print a crow number, band or crow-specific break-even.
- **`In season` is the only season state** - peak day 200 and window 40-260 live in the profile (`wildlife.ts:53-62`) and are printed as prose (`pest-plan.ts:1138`); there is no marker, band, days-left or mismatch note.
- **No vulnerable-stage read** - `wildlifeVulnerableOnDay` gates on run day and `a stand is planted` (`wildlife.ts:486-498`); a seedling and a mature stand read the same, so the banner's days of risk has no data behind it.
- **Stand loss is a hidden multiplier** - `wildlifeFieldFactor` folds every species into one yield factor (`wildlife.ts:504-530`); no stand count, no lot-quality path and no per-species damage estimate reaches the UI. The only crow-specific number is sunflower bird exposure (`wildlife.ts:436-461`), which reads crop, days past maturity and netting remaining (`crop-completion-harvest.ts:1241`; `crop-zone-commit.ts:438`), never crow pressure.
- **The scare loop cannot be played** - `bird_netting` is the only crow control (`wildlife.ts:104-112`); there is no scare device or guardian animal, and habituation exists only as `habituationPerDay` in the catalogue.
- **The threshold is printed as if it covered every device** - for crow there is only netting, so the single line does cover the only control; for the other species the cheapest targeting control prices the line (`wildlife.ts:320-337`, `464-480`), which the card does not say.
- **The cap is farm-wide and the field is implicit** - the species card counts rows across all fields (`pest-plan.ts:1117-1142`) and install binds `wildlifeChips[0]` (`pest-desk.tsx:184`, `190-205`).
- **Installed controls are shells** - rows read no efficacy, days left or habituation with Remove disabled (`pest-desk.tsx:976-1008`), and the card admits it in a footnote (`1009-1013`).
- **The stale gate contradicts the engine** - the desk blocks Install only when all fields are stale, yet `installWildlifeControl` and `get_wildlife_status` fall back to hidden pressure (`wildlife.ts:691-702`; `registry/wildlife.ts:204-208`).
- **The `RECORD_CAP_EXCEEDED` copy is wrong for the wildlife cap** - `settle or archive first` (`language.ts:61`) instead of `remove a control`.
- **`DUPLICATE_CONTROL` promises actions that do not exist** - `strengthen or remove the existing one` (`language.ts:57-58`), with no strengthen or remove tool (`registry/wildlife.ts:27-286`).
- **No crow-specific identity anywhere** - no silhouette, crow card, crow empty state or post-planting suggestion (the only wildlife suggestion is stale scouting, `suggestions.ts:268-281`).
- **The AI trace cannot tell a crow decision** - `scout_wildlife` groups under `pest` and `install_wildlife_control` under `other` (`decision-trace.ts:63`, `94-103`), and the panel shows call and error counts only (`decision-trace-panel.tsx:293-346`, `348-419`).
- **(new) The pressure band and the damage window disagree by up to 61 days at the start and 39 at the end** - the seeded envelope is positive on days 101-299 (`wildlife.ts:221-226`; peak 200, spread 100) while damage is gated to days 40-260 (`wildlife.ts:486-498`): days 40-100 show `In season` with zero pressure, and days 261-299 carry pressure after the window.
- **(new) The season badge ignores the planted-stand gate** - `inSeason` reads only the day window (`pest-plan.ts:1130-1134`) while damage also requires a planted stand (`wildlife.ts:486-498`).
- **(new) The crow crop list omits `corn_early`** - it names `corn` (`wildlife.ts:56`) while the game also has `corn_early` (`catalog/schemas.ts:44-62`), so an early-corn field reads zero crow pressure.
- **(new) Disabled reasons are hover-only and both buttons miss the 44 px target** - `Install` and `Remove` are `size="sm"` (`pest-desk.tsx:947-950`, `997-1000`), `h-7` = 28 px (`button.tsx:21-26`), with cap/stale reasons in `title` (`955-962`).
- **(new) An unscouted field has no `Not scouted` meter at all** - the scouting card lists only fields that already have an observation (`pest-plan.ts:1167-1174`; `pest-desk.tsx:1028-1031`), so it is absent rather than labelled.
- **(new) The prompt's UX spec documents failure rather than success** - 12 of the 13 prompt-specific Playwright cases are `test.fail(true, ...)` (`ux_playwright/specs/plan-prompt/wildlife-03-crow.e2e.ts:75-298`).

## Proposed UX

- **Wildlife chip** on the field tile and Field desk: a crow silhouette, a band word (`quiet`, `watching`, `heavy`) and a stale dot. After planting it reads `Crows · seedlings at risk · 18 d`; opening it goes to the Crow card for that field.
- **Crow card** at Pest desk > Wildlife, one species at a time (Crows | Geese | Deer | Voles | Rabbits as tabs with silhouette and count): header `Crows · pressure watching (0.44) · peak day 200 · risk day 40-260`.
  - **Pressure meter** with the threshold notch and one sentence: `Netting pays above the notch; at 0.44 you are above it.`
  - **Season wheel**: a year ring with the active band, the peak marker and today, reusing the `WorkWindowStrip` band geometry (`work-window-strip.tsx:15-70`); a note prints when the pressure envelope extends past the band.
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

- Project per-species observation values (or a per-species pressure map) instead of one maximum (`wildlife.ts:232-269`; `observe-alerts.ts:3958-3968`; `pest-plan.ts:1167-1194`).
- Project derived control fields - `efficacy`, `daysLeft`, `habituated` - from `controlEfficacy` (`wildlife.ts:272-291`), plus a per-field cap count.
- Project a per-field, per-species damage estimate and share against the cap (`wildlife.ts:504-530`) beside the existing bird exposure (`observe-alerts.ts:3940-3964`).
- Add `remove_wildlife_control` and a strengthen path, or stop promising them in copy (`language.ts:57-58`).
- Bind the install field explicitly and pass the selected field (`pest-desk.tsx:184`, `190-205`).
- Publish the season disagreement as a labelled field rather than prose only (`pest-plan.ts:1138`).
- Stop the hidden-pressure fallback on a stale field, or label it in the preview (`wildlife.ts:691-702`).
- Add crow window, cap and habituation alerts (`wildlife.ts:829-880`).
- Add wildlife groups to the decision trace (`decision-trace.ts:63`, `94-103`).
- Add `language.ts` copy for stale, out-of-season and the wildlife cap (`language.ts:57-61`).
- Align the crow crop list with canonical crop ids (`wildlife.ts:56`; `catalog/schemas.ts:44-62`).

## Accessibility

- Species and band are silhouette + word + number; the pressure band never relies on colour - today there is no band word and no silhouette (`crop-plan.ts:350-364`).
- The season wheel is `role="img"` with a text summary that includes the peak/window note, mirroring `WorkWindowStrip` (`work-window-strip.tsx:45-48`).
- The control list is a real table with a caption and row headers (`pest-desk.tsx:895-916`, `926-931`).
- Every ¢ figure carries its unit and repeats the cap; pressure prints two decimals with a band word - the unit is present (`pest-desk.tsx:933-940`), the band word is not.
- Keyboard path: field card -> Crow card -> scout/install -> review -> confirm. The action dialog has Escape with a discard guard (`action-dialog.tsx:262-271`) and focus restore through the trap (`use-focus-trap.ts:7-59`); the shared guided-flow frame has neither (`game-flows.tsx:260-322`).
- Reduced motion: no wildlife animation exists, so changes are already instant.
- At 360 px the wheel, threshold card and control list should stack in one column; not verified this run - the spec's `noOverflow360` and `axeClean` calls sit inside an expected-fail case (`ux_playwright/specs/plan-prompt/wildlife-03-crow.e2e.ts:250-263`).
- `Scout again` and each `Remove` keep 44 px targets - `Remove` is 28 px today (`pest-desk.tsx:997-1000`; `button.tsx:21-26`).

## Player mental model and learnability

- **Prerequisites:** the student knows fresh seed is vulnerable, can read a stand count, and knows a scouted number ages.
- **Likely misconception:** crows eat the harvest. They pull seed and seedlings, so the loss is a stand and quality effect that surfaces later in the lot.
- **First success:** after the first corn planting, scout, read crow pressure above the notch and see one control cut the bird-exposure estimate.
- **Teaching order:** the post-planting chip, the seedling banner, scouting and the age chip, the threshold, netting coverage against the risk window, then habituation and replacement.
- **Safe practice:** the first crows arrive on a small corn field, the damage cap bounds the loss, and scouting a small field is cheap.

## Usability risks

- **Scaring after the vulnerable stage has passed** - prevention: the banner shows the days of risk left; recovery: the control can be removed to stop its cost. Today there is no banner and no removal (`wildlife.ts:486-498`; `pest-desk.tsx:997-1004`).
- **Reading the aggregate chip as crow pressure** - prevention: the chip names the species and the Crow card owns the number; recovery: the observation line names the scout day. Today the chip is species-blind (`crop-plan.ts:350-364`).
- **Ignoring a peak/window mismatch** - prevention: both markers on the wheel with an explicit note; recovery: the text summary repeats it (`pest-plan.ts:1138` prints numbers only).
- **Using a stale observation** - prevention: the 30-day chip disables Install with `Scout again` beside it; recovery: re-scouting refreshes the count. Today the gate is farm-wide and the reason is a title (`pest-desk.tsx:950-962`).
- **Treating bird exposure as a settled loss** - prevention: the damage card says `estimate`, names the crop and the cap; recovery: the harvest journal shows the realized lot result (`observe-alerts.ts:3964`; `wildlife.ts:436-461`).
- **Install disabled by the cap with no reason on the face** - prevention: `2 of 4` on the card and in the dialog; recovery: `Remove one` once removal exists (`pest-desk.tsx:950-962`).
- **(new) Reading `In season` as `crows active`** - prevention: the card should state that the window is the season and a planted stand is also required, and that the pressure envelope is narrower than the window; recovery: the observation day.

## Emotional experience and pacing

- **Before:** hope right after planting.
- **During:** irritation at the first black shapes, then a quick economic decision.
- **After:** satisfaction when the stand holds; honesty when the netting came too late.
- **Peak and ending:** the stand surviving the window is the peak; the harvest lot is the ending. Remove the feeling of a silent loss in a log by showing the bird-exposure number move.

## Juice and feedback moments

- **Netting installed** (level 2): the row appears on the field and the bird-exposure estimate drops; reduced motion: instant chip; sound: none. Not implemented - the installed row is plain text (`pest-desk.tsx:976-1008`).
- **Crows arrive after planting** (level 1): the crow chip and seedling banner appear; reduced motion: same; sound: caw, opt-in. Not implemented - no crow chip, no banner.
- **Observation goes stale** (level 1): the age chip turns `stale` with `Scout again` beside it; reduced motion: same; sound: none. Partially implemented - the chip turns stale (`pest-desk.tsx:1046-1063`) but `Scout again` is not beside it.

## Open questions

- Is the stand count a number students can interpret, or does it need a plants-per-acre label?
- Does the mismatch note build trust or look like a bug to a student?
- Should a scare have a visible field presence, or is a chip enough?
- Should the season badge be suppressed when no stand is planted or when the pressure envelope says zero?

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

- Seasonal pressure curves, damage per animal-day, the cap and the economic threshold are engine calibration (`wildlife.ts:32-83`, `148-155`, `318-402`).
- Control values, habituation and duration are engine and catalog data (`wildlife.ts:93-131`).
- The active window and peak day are profile values; the UI only displays them (`wildlife.ts:53-62`).
- Stand loss and lot-quality settlement are engine rules (`wildlife.ts:504-530`); the prompt's 40% cap is a calibration target and the engine caps at 18%.
- A scare device, guardian animal or strengthen/remove verbs are catalog and engine additions.
