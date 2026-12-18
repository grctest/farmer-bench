# Deer pressure - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/wildlife-01-deer.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the Deer species card still exists inside the shared Wildlife section with its season sentence, break-even pressure, cheapest-control money line and control catalogue, the damage cap is still a badge, and a stale-aware aggregate wildlife chip still appears on field surfaces, but no gap from the previous report is closed: there is no deer pressure meter or threshold marker, no season wheel, no per-species observation, no damage estimate in money or share, no labelled below-break-even override, no removal, and installed controls still report no efficacy, days left or habituation. This run adds four verified specifics: the species `In season` badge is computed from the run-day window alone while engine damage also requires a planted stand (`pest-plan.ts:1130-1134` versus `wildlife.ts:486-498`); the deer crop list names `wheat`, which is not a game crop id (`wildlife.ts:36` versus `catalog/schemas.ts:44-62`); the Install and Remove reasons live only in `title` tooltips and both buttons are 28 px tall (`pest-desk.tsx:947-968`, `997-1004`; `button.tsx:21-26`); and the prompt's UX spec exists but 12 of its 13 prompt-specific cases are marked expected-fail (`ux_playwright/specs/plan-prompt/wildlife-01-deer.e2e.ts:77-274`).

## What the prompt asks for

- Deer as a readable seasonal pressure: a profile card, an observation, and a pressure number against a break-even threshold.
- Damage reaching the crop as a yield or lot-quality effect, never just a scouting note.
- Control taught as an economic decision: below the threshold, controls cost more than they save.
- Controls bounded, honest and temporary: a cap per field, habituation, duration.
- Observations that expire and are labelled stale, not trusted.
- A `Wildlife` chip with silhouette and band, a Deer detail card, suggestion cards, journal and inbox.
- A deer card with a meter, threshold marker, season wheel, observation line with age chip, threshold card, control list, damage card and empty state.
- An install button that states the deal and, below break-even, carries an explicit override.
- Accessibility: keyboard path, text plus icons, a textual season summary, units, reduced motion.
- An AI cockpit view of the observation, threshold, decision and damage effect.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wildlife chip with silhouette and pressure band | partial | partial | no | One `Wildlife` chip per field shows the farm-max pressure or `not published` plus `stale`; no species, band word or icon (`crop-plan.ts:350-364`). It renders as a non-interactive span and its age is a `title` only (`crop-desk.tsx:192-218`); the Field desk repeats the same values with visible age (`field-desk.tsx:1531-1562`) |
| Deer profile card | partial | partial | no | Shared species card for Deer with `In season` badge, per-species cap badge, season sentence, break-even pressure, money line and control table (`pest-desk.tsx:845-1017`; `pest-plan.ts:1112-1151`) |
| Pressure meter with a number and threshold marker | no | no | no | The threshold is prose only (`pest-desk.tsx:872-879`); no meter and no marker |
| Season wheel with peak and active window | no | no | no | Only the sentence `Peak day 210, spread 150 days; vulnerable day 0-365` (`pest-plan.ts:1138`); the one year strip component is used only by the perennial desk (`perennial-desk.tsx:480`) |
| Observation line with age chip and `Scout again` | partial | partial | no | Per-field pressure, fresh/aging/stale chip, age and confidence (`pest-desk.tsx:1022-1085`); no sightings count and no scout button on the line - the only wildlife suggestion is the stale one (`suggestions.ts:268-281`) |
| Threshold card in words and money | partial | partial | no | One paragraph plus `At the line the damage avoided is about .../acre - the price of the cheapest control` (`pest-desk.tsx:872-894`; helper `pest-plan.ts:1100-1105`) |
| Control list: cost, efficacy, days left, habituation, remove | partial | partial | no | Catalogue rows show cost/acre, efficacy and lasts (`pest-desk.tsx:895-975`); installed rows show id, name, two-state habituation and a disabled `Remove` (`976-1008`); the footnote admits efficacy, days left and habituation are not projected (`1009-1013`) |
| Cap shown as `3 of 4` and enforced with a reason | partial | partial | no | The badge counts the species' installed rows across every field against the per-field cap (`pest-plan.ts:1117-1128`, `1129-1142`; `pest-desk.tsx:858-864`) while the engine caps all controls on one field (`wildlife.ts:681-683`); the disabled reason is a title (`pest-desk.tsx:950-962`) and the refusal is `RECORD_CAP_EXCEEDED` with `settle or archive first` (`language.ts:61`) |
| Damage card: estimate in ¢ and share, cap stated | partial | partial | no | The cap is a badge (`pest-desk.tsx:800-804`); per-record damage cents/share render only if a record carries them (`831-840`); `fieldDamageFactor` from the status tool is never read (`registry/wildlife.ts:219`) |
| Below-threshold purchase discouraged with an override | partial | partial | no | The install tool refuses by default (`wildlife.ts:703-705`; `registry/wildlife.ts:160`) and the copy says `install with the override` (`language.ts:59-60`), but `advisoryOnly` exists only in the tool schema (`registry/wildlife.ts:140-146`) and the curated action exposes `control_id`/`controlId` only (`action-catalog.ts:1086-1096`) |
| Stale observation labelled and blocked | partial | partial | no | `allWildlifeStale` disables install (`pest-desk.tsx:185-186`, `950-954`), judged farm-wide; a stale field still drives install and status from hidden un-noised pressure (`wildlife.ts:691-702`; `registry/wildlife.ts:204-208`) |
| Suggestion card above break-even | partial | partial | no | The only wildlife suggestion is stale scouting (`suggestions.ts:268-281`); nothing suggests a deer control above the threshold |
| Result in journal/inbox and refusals change nothing | partial | partial | no | Refusals return the unchanged state (`wildlife.ts:669-673`, `678-683`, `703-705`); the journal shows generic result details (`journal-panel.tsx:403-428`); the receipt is the shared money-line stage (`action-dialog.tsx:1043-1134`) |
| Empty state | partial | partial | no | `No wildlife control records reported.` (`pest-desk.tsx:807-810`) and `No wildlife observation on any field. Scout to start a season log.` (`1028-1031`); never deer-specific |
| AI view of observation, threshold, decision and damage | no | no | partial | The trace groups by tool name: `scout_wildlife` lands under `pest` through the `scout_` prefix (`decision-trace.ts:63`), `install_wildlife_control` and `get_wildlife_status` under `other` (`94-103`); the panel renders call counts and error codes only (`decision-trace-panel.tsx:293-346`, `348-419`) |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

Fixed since the previous report: none. Every item below was re-checked against the current code.

- **The chip is species-blind** - one farm-max pressure is published per field (`wildlife.ts:551-566`, `586-622`) and the chip never says deer, goose or crow (`crop-plan.ts:350-364`; `pest-plan.ts:1153-1194`). No band word, no silhouette, no interaction.
- **Deer is vulnerable every day of the year** - `vulnerableFromDay: 0`, `vulnerableToDay: 365` (`wildlife.ts:39-40`), so the prompt's out-of-season refusal cannot happen for deer and a season wheel is mostly a peak ring.
- **No pressure meter, threshold marker or pressure scale** - the break-even value is a sentence (`pest-desk.tsx:872-879`).
- **(new) The pressure envelope is narrower than the year-round window** - with peak 210 and spread 150 the seeded pressure is positive only on days 61-359 (`wildlife.ts:221-226`) while the vulnerable window claims 0-365 (`wildlife.ts:39-40`); outside the envelope the card still says `In season` and the chip can read zero without saying why.
- **Damage is not shown as money or share** - the engine computes `wildlifeFieldFactor` (`wildlife.ts:504-530`) and the status tool returns it (`registry/wildlife.ts:219`), but the desk reads neither; the only number is the cap badge (`pest-desk.tsx:800-804`).
- **The cap badge and the engine disagree** - the badge is per species across all fields (`pest-plan.ts:1117-1142`) while the cap is four controls per field (`wildlife.ts:681-683`); the disabled title says `Control cap reached on this field` even though the count is farm-wide (`pest-desk.tsx:958-959`).
- **Installed controls are shells** - the persisted record keeps only id, control id, install year and day (`field-state.ts:341-346`), so efficacy, days left and habituation print as absent or `not reported` (`pest-desk.tsx:976-1013`), although `controlEfficacy` exists (`wildlife.ts:272-291`) and the status tool returns it (`registry/wildlife.ts:269`).
- **The override is not a player affordance** - `advisoryOnly` is in the tool schema (`registry/wildlife.ts:140-146`) but not on the curated action (`action-catalog.ts:1086-1096`), and the refusal copy now promises an override the dialog does not offer (`language.ts:59-60`).
- **`Remove` is disabled** - `removal is not available yet` (`pest-desk.tsx:997-1004`) and no removal tool exists in the registry (`registry/wildlife.ts:27-286`).
- **Install is not bound to the card's field** - it prefills `wildlifeChips[0].fieldId` (`pest-desk.tsx:184`, `190-205`), and `allWildlifeStale` is false when there are no chips at all, so the button is enabled before any scouting (`pest-desk.tsx:185-186`, `950-954`).
- **The cap in the UI is 18%** - the engine publishes `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (`wildlife.ts:152`; `protocol.ts:3218-3219`), not the prompt's 40%; the prompt's number is a calibration target.
- **No deer identity in empty states, inbox or suggestions** - the wildlife empty states are generic (`pest-desk.tsx:807-810`, `1028-1031`) and the only wildlife suggestion is stale scouting (`suggestions.ts:268-281`).
- **(new) The season badge ignores the planted-stand gate** - the card says `In season` from the day window alone (`pest-plan.ts:1130-1134`, `1138`) while damage requires a planted stand as well (`wildlife.ts:486-498`).
- **(new) The deer crop list uses a non-existent crop id** - `crops: ['corn', 'soybean', 'alfalfa', 'wheat']` (`wildlife.ts:36`) while the canonical id is `winter_wheat` (`catalog/schemas.ts:44-62`); the card prints `wheat` as a deer crop (`pest-desk.tsx:878`) although no field can carry that id.
- **(new) Disabled reasons are hover-only and both buttons miss the 44 px target** - `Install` and `Remove` are `size="sm"` (`pest-desk.tsx:947-950`, `997-1000`) which is `h-7` = 28 px (`button.tsx:21-26`), and the cap/stale reason is a `title` (`pest-desk.tsx:955-962`).
- **(new) The field-chip age is tooltip-only on the Crop desk** - `detail` becomes `title` in `RiskChipView` (`crop-desk.tsx:192-218`) even though the Field desk prints the age (`field-desk.tsx:1546-1550`).
- **(new) The prompt's UX spec documents failure rather than success** - 12 of the 13 prompt-specific Playwright cases call `test.fail(true, ...)` with the gap text (`ux_playwright/specs/plan-prompt/wildlife-01-deer.e2e.ts:77-274`).

## Proposed UX

- **Wildlife chip (field card):** `Deer 0.62 · above break-even` with a small deer glyph, the band word and an age dot; activating it opens the Deer card for that field.
- **Deer card (Pest desk, one per species, collapsed by default):**
  - Header: glyph, `Deer`, `Present`, and a pressure meter with the number and a threshold marker labelled `X`.
  - Observation line: `Scouted day 142 - 3 sightings, pressure 0.62` with a `fresh` / `aging` / `stale` chip and `Scout again`.
  - Season ring: peak day 210 marked, the vulnerable window drawn as a nearly full ring with a note `deer can damage any day; the peak is the herd's season`.
  - Threshold card: `Controls pay while pressure is above 0.31. Below it, the damage avoided is less than the control cost.` with the break-even money line, and a note that the line is priced on the cheapest targeting control.
  - Control list: type, cost, efficacy, days left, habituation (`fresh` / `familiar` / `ignored`) and `Remove`.
  - Damage card: estimated loss in ¢ and as a share of crop value, with the engine's cap stated.
- **Install row:** control picker with cost, efficacy and duration per row, the running field count (`3 of 4`), and the deal line on the button (`Deer exclusion fence on Field 3 - 5,200¢/ac - about 78% efficacy - 365 days`). Below break-even the button reads `Below break-even - controls cost more than they save` and reveals an explicit `Install anyway` checkbox in the same line.
- **Receipt:** control, field, cost, efficacy and days, with `Install another` or `Done`.
- **Empty state:** `No deer recorded on this field. Scout to start a season log.`
- **Primary flow:** field chip -> Deer card -> scouted observation -> threshold -> control -> install -> receipt -> watch the damage estimate fall.

## Data and server needs

- Project per-species observation values and a per-species pressure map instead of one maximum (`wildlife.ts:232-269`; `observe-alerts.ts:3958-3968`; `pest-plan.ts:1167-1194`).
- Publish `fieldDamageFactor`, per-control recommendations and net benefit from `get_wildlife_status` (`registry/wildlife.ts:219`, `226-251`) into the field observation or `DeskViews` (`protocol.ts:2793`).
- Publish the engine cap (`wildlife.ts:152`) and crop value (`wildlife.ts:155`; `observe.ts:652-654`) with a computed money estimate, not a badge alone (`pest-desk.tsx:800-804`).
- Publish installed control efficacy, expiry and habituation from `controlEfficacy` (`wildlife.ts:272-291`), not just id and install day (`field-state.ts:341-346`).
- Expose `advisoryOnly` as a labelled override on the curated install action (`registry/wildlife.ts:140-146`, `160`; `action-catalog.ts:1086-1096`).
- Add a control-removal tool or make `Remove` truthful (`pest-desk.tsx:997-1004`).
- Make the per-field cap refusal name the cap and the installed controls (`wildlife.ts:681-683`; `language.ts:61`).
- Map `install_wildlife_control` to a wildlife domain in the decision trace (`decision-trace.ts:63`, `94-103`).
- Align the deer crop list with canonical crop ids (`wildlife.ts:36`; `catalog/schemas.ts:44-62`).

## Accessibility

- Keyboard path: field chip -> species card -> scout -> control row -> install -> confirm. The action dialog handles Escape with a discard guard (`action-dialog.tsx:262-271`) and the focus trap restores focus on close (`use-focus-trap.ts:7-59`), but the shared guided-flow frame has no Escape handler or focus return (`game-flows.tsx:260-322`).
- Species and pressure bands use text and icons, never colour alone - currently there is no band word and no icon (`crop-plan.ts:350-364`).
- The season ring has a textual summary - currently there is no ring, only the sentence (`pest-plan.ts:1138`).
- Units: ¢, acres, days (`pest-desk.tsx:933-940`, `892`); tabular figures are used in the card and table.
- Reduced motion: no wildlife animation exists, so the ring is trivially static.
- 44 px targets: `Install` and `Remove` are 28 px (`pest-desk.tsx:947-950`, `997-1000`; `button.tsx:21-26`).
- 360 px and axe: not verified this run; the spec calls `noOverflow360` and `axeClean` inside an expected-fail case (`ux_playwright/specs/plan-prompt/wildlife-01-deer.e2e.ts:263-274`).

## Player mental model and learnability

- **Prerequisites:** the student knows wildlife can damage a crop and that a scouting observation ages.
- **Likely misconception:** any control is worth buying. Controls only pay above the break-even threshold, and deer habituate to a device that stays in one place.
- **First success:** scout a field, read pressure against the threshold marker, install one control that pays, and watch the damage estimate fall.
- **Teaching order:** the wildlife chip, scouting and the age chip, the threshold card, one control and its habituation, then the damage cap.
- **Safe practice:** the first deer sighting is on a small corn stand and scouting is the only cost before a control.

## Usability risks

- **Buying a control below break-even** - prevention: the button states the verdict and needs an explicit override; recovery: remove the control. Today neither the verdict nor the override is on the button (`pest-desk.tsx:941-970`; `action-catalog.ts:1086-1096`).
- **Acting on a stale observation** - prevention: the stale chip and a disabled install with a visible reason; recovery: `Scout again` from the card. Today the reason is a title and the gate is farm-wide (`pest-desk.tsx:950-962`).
- **Stacking a fifth control** - prevention: the field-level `3 of 4` on the button, not a per-species badge; recovery: `Remove one` or `Strengthen another`. Today the badge is per species and Remove is disabled (`pest-plan.ts:1117-1142`; `pest-desk.tsx:997-1004`).
- **Treating the damage estimate as exact** - prevention: the card labels it an estimate and states the cap; recovery: the journal shows the actual loss after harvest. Today there is no estimate to label (`pest-desk.tsx:800-804`).
- **Reading an installed control as permanent** - prevention: every row shows days left and habituation; recovery: `Replace it` when it reads ignored. Today the row cannot show them (`pest-desk.tsx:976-1013`).
- **(new) Reading `In season` as "damage possible now"** - prevention: state that the window is the season and that a planted stand is also required; recovery: the field card's crop stage.

## Emotional experience and pacing

- **Before:** curiosity at the dusk browse line.
- **During:** an economic weighing of pressure against cost.
- **After:** satisfaction when damage falls; annoyance when deer ignore a control.
- **Peak and ending:** the season peak at day 210 and the herd returning next year is the ending. Remove the feeling that scouting was pointless.

## Juice and feedback moments

- **Control installed** (level 2): the control chip appears on the field and the pressure needle nudges down; reduced motion: instant chip; sound: fence creak, opt-in. Not implemented - the installed row is a text line (`pest-desk.tsx:976-1008`).
- **Pressure crosses the threshold** (level 1): the marker and the pressure number change label; reduced motion: same; sound: none. Not implemented - there is no marker (`pest-desk.tsx:872-879`).
- **Habituation rises** (level 1): the control's label steps fresh -> familiar -> ignored; reduced motion: same; sound: none. Not implemented - only fresh/ignored exist (`pest-desk.tsx:989-995`).

## Open questions

- Does the threshold concept land in the first season without a worked example?
- Is the season ring readable for a species that is vulnerable all year, or is it noise for deer?
- Should a habituated control decay automatically or only when replaced?
- Should the card say `In season` when no stand is planted, or read `no stand - no damage possible`?

## Acceptance criteria

- [ ] A student can scout, read the threshold and install a control without reading JSON or a tool name.
- [ ] Deer pressure and its season are visible.
- [ ] Damage is shown as a crop effect in money and share, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation before purchase.
- [ ] Below-threshold purchases are discouraged and require an explicit override.
- [ ] The four-control cap is enforced with a clear field-level reason.
- [ ] Stale observations are labelled and cannot be silently used.
- [ ] The result appears in the journal/inbox and a rejected action changes nothing.
- [ ] Species, field and control are labelled by name, never a bare id or silhouette.
- [ ] The install ends on a receipt with cost, efficacy and days; the deal line and break-even verdict sit on the button.
- [ ] A stale observation disables Install with a visible reason and `Scout again`; a test names the stale case.
- [ ] The damage estimate is labelled an estimate with its cap, never a settled loss; a test names the label.
- [ ] At 360 px the deer card has no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Seasonal pressure curves, damage per animal-day, the damage cap and the economic threshold are engine calibration (`wildlife.ts:32-83`, `148-155`, `318-402`).
- Control catalogue entries, efficacy, cost, duration and habituation are engine and catalog values (`wildlife.ts:93-131`).
- Observation noise and expiry are engine rules (`wildlife.ts:142-146`, `232-269`, `586-622`).
- Crop loss reaching yield or lot quality is engine settlement (`wildlife.ts:504-530`; `agronomy.ts:1742`).
