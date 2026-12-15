# Deer pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-01-deer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a deer species card with break-even text, a control catalogue with costs, a stale-aware wildlife chip and an economic-refusal gate already exist, but there is no pressure meter or threshold marker, no season wheel, no damage estimate in money, no below-break-even override, and installed controls never show efficacy, days or habituation.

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
| Wildlife chip with silhouette and pressure band | partial | partial | no | `Wildlife` chip shows pressure or `not published` plus `stale`, no band word and no icon (`crop-plan.ts:324-340`); the chip is a non-interactive span (`crop-desk.tsx:190-230`) |
| Deer profile card | partial | partial | no | Species cards include deer with season summary, crops, threshold and control table (`pest-desk.tsx:841-1008`; `pest-plan.ts:1104-1148`) |
| Pressure meter with a number and threshold marker | no | no | no | Threshold is a sentence only (`pest-desk.tsx:869-875`); no meter and no marker |
| Season wheel with peak and active window | no | no | no | A text summary replaces the wheel: "Peak day 210, spread 150 days; vulnerable day 0-365" (`pest-plan.ts:1135`); no ring, no peak marker |
| Observation line with age chip and `Scout again` | partial | partial | no | Field, pressure, fresh/aging/stale chip, age and confidence (`pest-desk.tsx:1016-1074`); no sightings count and no scout button on the line (scout is a quick action, `1137-1160`) |
| Threshold card in words and money | partial | partial | no | One paragraph with the threshold and a break-even money line (`pest-desk.tsx:868-890`; helper `pest-plan.ts:1092-1102`) |
| Control list: cost, efficacy, days left, habituation, remove | partial | partial | no | Catalogue rows show cost/acre, efficacy, lasts (`pest-desk.tsx:891-966`); installed rows show only id, name and a two-state habituation (`967-999`); `Remove` is disabled with "removal is not available yet" (`988-995`) |
| Cap shown as `3 of 4` and enforced with a reason | partial | partial | no | Per-species badge counts installed rows of that species against the field cap (`854-860`); the engine cap is per field across all species (`wildlife.ts:139`, `687-691`), so the badge can read `0 of 4` while install is refused; the refusal sentence is generic `RECORD_CAP_EXCEEDED` (`language.ts:56`) |
| Damage card: estimate in ¢ and share, cap stated | partial | partial | no | The cap is a badge (`pest-desk.tsx:796-801`) and damage cents/share render only if a record carries them (`827-836`); no estimated loss for the field, no share of crop value from pressure |
| Below-threshold purchase discouraged with an override | partial | partial | no | The engine refuses by default (`wildlife.ts:710-713`) and the sentence explains it (`language.ts:54-55`); `advisoryOnly` exists in the schema (`registry/wildlife.ts:139-147`) but the curated action exposes only the control id (`action-catalog.ts:1083-1092`), so no labelled override is offered |
| Stale observation labelled and blocked | partial | partial | no | Stale chip and `allWildlifeStale` disable install (`pest-desk.tsx:184-186`, `938-959`); the 30-day rule is engine-side (`wildlife.ts:144-150`) and the criterion is farm-wide, not per field |
| Suggestion card above break-even | partial | partial | no | A stale-scout suggestion exists (`suggestions.ts:265-278`); none for pressure above break-even |
| Result in journal/inbox and refusals change nothing | partial | partial | no | Refusals return the unchanged state (`wildlife.ts:669-713`); the receipt is the generic money-line stage (`action-dialog.tsx:883-981`) |
| Empty state | partial | partial | no | "No wildlife control records reported" (`pest-desk.tsx:803-806`) and "No wildlife observation on any field" (`1019-1022`); not the deer-specific copy |
| AI view of observation, threshold, decision and damage | no | no | partial | `scout_wildlife` maps to the pest domain by prefix (`decision-trace.ts:61`); `install_wildlife_control` has no mapping and lands in `other` (`92-102`); the trace shows counts and errors only (`173-248`) |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- The chip is species-blind: `wildlifeFieldChips` collapses the per-species observation to one pressure (the maximum) and never says deer, goose or crow (`pest-plan.ts:1150-1192`; engine status `wildlife.ts:594-640`). There is no band word and no silhouette.
- Deer is vulnerable every day of the year (`vulnerableFromDay: 0`, `vulnerableToDay: 365`, `wildlife.ts:35-44`), so the "active window" is the whole year. A season wheel for deer is mostly a peak ring; the prompt's out-of-season refusal cannot happen for deer and the UI must not pretend it can.
- No pressure meter, no threshold marker and no pressure scale; the break-even value is a sentence and the threshold card is not distinct from the profile paragraph (`pest-desk.tsx:868-875`).
- The damage effect is not shown as money. `get_wildlife_status` already returns `fieldDamageFactor` and per-control recommendations with preventable loss and net benefit (`registry/wildlife.ts:219-250`), and yield is affected at harvest (`agronomy.ts:1750`), but the desk reads neither.
- The cap badge counts one species against the field cap (`pest-desk.tsx:854-860`) while the engine counts all controls on the field (`wildlife.ts:687-691`); the badge and the refusal can disagree.
- Installed controls persist only an id and install day, so efficacy, days left and habituation print `not reported` (`pest-desk.tsx:1000-1004`); `get_wildlife_status` returns real efficacy per control (`registry/wildlife.ts:252-275`) but the desk ignores it. Habituation has only `fresh` / `ignored`, not `familiar`.
- The override is not a player affordance: the curated action exposes `control_id` only (`action-catalog.ts:1083-1092`), so a below-threshold install can only be done from the full tool form.
- `Remove` is disabled (`pest-desk.tsx:988-995`) and no remove tool exists, so a habituated or wasted control cannot be cleared.
- The install button is enabled whenever any field has a fresh observation, and it prefills the field of the first chip, not the species card you are reading (`pest-desk.tsx:183-200`).
- The damage cap the UI can show is the engine's `maxDamageShare` of 18% (`wildlife.ts:154`), not the 40% named in the prompt; the number must come from the engine, and the discrepancy is a calibration question.
- No deer-specific empty state, no inbox card and no suggestion card for a herd above break-even; the only wildlife suggestion is for stale observations (`suggestions.ts:265-278`).

## Proposed UX

- **Wildlife chip (field card):** `Deer 0.62 · above break-even` with a small deer glyph, the band word and an age dot; clicking opens the Deer card for that field.
- **Deer card (Pest desk, one per species, collapsed by default):**
  - Header: glyph, `Deer`, `Present`, and a pressure meter with the number and a threshold marker labelled `X`.
  - Observation line: `Scouted day 142 - 3 sightings, pressure 0.62` with a `fresh` / `aging` / `stale` chip and `Scout again`.
  - Season ring: peak day 210 marked, the vulnerable window drawn as a nearly full ring with a note "deer can damage any day; the peak is the herd's season".
  - Threshold card: "Controls pay while pressure is above 0.31. Below it, the damage avoided is less than the control cost." with the break-even money line.
  - Control list: type, cost, efficacy, days left, habituation (`fresh` / `familiar` / `ignored`) and `Remove`.
  - Damage card: estimated loss in ¢ and as a share of crop value, with the engine's cap stated.
- **Install row:** control picker with cost, efficacy and duration per row, the running field count (`3 of 4`), and the deal line on the button (`Deer fence on Field 3 - 5,200¢/ac - about 78% efficacy - 365 days`). Below break-even the button reads `Below break-even - controls cost more than they save` and reveals an explicit `Install anyway` checkbox in the same line.
- **Receipt:** control, field, cost, efficacy and days, with `Install another` or `Done`.
- **Empty state:** "No deer recorded on this field. Scout to start a season log."
- **Primary flow:** field chip -> Deer card -> scouted observation -> threshold -> control -> install -> receipt -> watch the damage estimate fall.

## Data and server needs

- Project per-species wildlife observations (species id, sightings, pressure per species) instead of one collapsed pressure (`wildlife.ts:594-640`; `pest-plan.ts:1150-1192`).
- Publish `fieldDamageFactor`, the per-control recommendations and the preventable/net benefit from `get_wildlife_status` (`registry/wildlife.ts:219-250`) into the field observation or `DeskViews` (`protocol.ts:2385`).
- Publish the engine cap (`maxDamageShare`) and crop value with the field's computed estimate, so the card shows a money figure rather than a badge alone (`wildlife.ts:154-161`).
- Publish installed control efficacy, expiry and habituation from the engine (`wildlife.ts:274-293`), not just the record id and day.
- Expose `advisoryOnly` as a labelled override on the curated install action (`action-catalog.ts:1083-1092`; `registry/wildlife.ts:139-147`).
- Add a control-removal tool or make `Remove` truthful (`pest-desk.tsx:988-995`).
- Make the per-field cap refusal name the cap and the installed controls (`wildlife.ts:687-691`; `language.ts:56`).
- Map `install_wildlife_control` to a wildlife domain in the decision trace (`decision-trace.ts:92-102`).

## Accessibility

- Keyboard path: field chip -> species card -> scout -> control row -> install -> confirm; the generic wizard has no Escape handler or focus return (`game-flows.tsx:252-330`).
- Species and pressure bands use text and icons, never colour alone.
- The season ring has a textual summary.
- Units: ¢, acres, days; tabular figures throughout.
- Reduced motion: the ring is static.
- At 360 px the card and control list stack in one column with no horizontal overflow; control rows and Install keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows wildlife can damage a crop and that a scouting observation ages.
- **Likely misconception:** any control is worth buying. Controls only pay above the break-even threshold, and deer habituate to a device that stays in one place.
- **First success:** scout a field, read pressure against the threshold marker, install one control that pays, and watch the damage estimate fall.
- **Teaching order:** the wildlife chip, scouting and the age chip, the threshold card, one control and its habituation, then the damage cap.
- **Safe practice:** the first deer sighting is on a small corn stand and scouting is the only cost before a control.

## Usability risks

- **Buying a control below break-even** - prevention: the button states the verdict and needs an explicit override; recovery: remove the control.
- **Acting on a stale observation** - prevention: the stale chip and a disabled install with a visible reason; recovery: `Scout again` from the card.
- **Stacking a fifth control** - prevention: the field-level `3 of 4` on the button, not a per-species badge; recovery: `Remove one` or `Strengthen another`.
- **Treating the damage estimate as exact** - prevention: the card labels it an estimate and states the cap; recovery: the journal shows the actual loss after harvest.
- **Reading an installed control as permanent** - prevention: every row shows days left and habituation; recovery: `Replace it` when it reads ignored.

## Emotional experience and pacing

- **Before:** curiosity at the dusk browse line.
- **During:** an economic weighing of pressure against cost.
- **After:** satisfaction when damage falls; annoyance when deer ignore a control.
- **Peak and ending:** the season peak at day 210 and the herd returning next year is the ending. Remove the feeling that scouting was pointless.

## Juice and feedback moments

- **Control installed** (level 2): the control chip appears on the field and the pressure needle nudges down; reduced motion: instant chip; sound: fence creak, opt-in.
- **Pressure crosses the threshold** (level 1): the marker and the pressure number change label; reduced motion: same; sound: none.
- **Habituation rises** (level 1): the control's label steps fresh -> familiar -> ignored; reduced motion: same; sound: none.

## Open questions

- Does the threshold concept land in the first season without a worked example?
- Is the season ring readable for a species that is vulnerable all year, or is it noise for deer?
- Should a habituated control decay automatically or only when replaced?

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

- Seasonal pressure curves, damage per animal-day, the damage cap and the economic threshold are engine calibration (`wildlife.ts:35-44`, `152-161`, `322-408`).
- Control catalogue entries, efficacy, cost, duration and habituation are engine and catalog values (`wildlife.ts:96-135`).
- Observation noise and expiry are engine rules (`wildlife.ts:144-150`, `594-640`).
- Crop loss reaching yield or lot quality is engine settlement (`wildlife.ts:506-532`; `agronomy.ts:1750`).
