# Deer pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-01-deer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - deer scouting, control installation and status tools exist and wildlife alerts surface pressure, but there is no deer card, season wheel, threshold card, damage card or stale-observation chip, and the control purchase shows none of its economics before commitment.

## What the prompt asks for

- Make deer a seasonal pressure the player can read: a profile card, an observation, a pressure number against a break-even threshold.
- Show the damage reaching the crop: a yield or lot-quality effect, never just a scouting note.
- Teach that control is an economic decision: below the threshold, controls cost more than they save.
- Keep controls bounded, honest and temporary: a cap per field, habituation, duration.
- Make observations expire: stale data is labelled, not trusted.
- Provide a Deer card, observation line, threshold card, control list, damage card and season wheel, with an empty state.
- Enforce the four-control cap and refuse below-threshold purchases with an explicit override.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wildlife chip on the field card with silhouette and pressure band | no | no | no | The field card shows crop, stage and acres only (`selected-entity.tsx:13-42`); wildlife appears only in the Pest desk (`pest-desk.tsx:625-670`) |
| Deer detail card in a Wildlife group | no | no | no | `desks.ecology.wildlife` is projected (`protocol.ts:945-948`; `observation.ts:646-651`) but no `src/_astro` file references `ecology` |
| Scout with a fresh observation and age chip | partial | partial | no | `scout_wildlife` charges a scouting fee and records a noisy observation (`farmbench/tools/registry/wildlife.ts:27-110`); `wildlifeObservation` is projected per field (`observe.ts:1087-1102`) but not rendered; expiry is 30 days (`wildlife.ts:144-148, 594-630`) |
| Pressure against a break-even threshold card | partial | partial | no | `ThresholdMeter` compares any pressure/limit fields on the selected record (`pest-desk.tsx:759-812`; `pest-plan.ts:130-190`), but installed control records carry no pressure, so the deer read never appears |
| Season wheel with peak and active window | no | no | no | The only season graphic is the four-season ribbon (`season-journey.tsx:12-39`); `DateWindow` exists (`game-ui.tsx:246-303`) but no wildlife window uses it; the profile is `peakDay 210, spread 150, days 0-365` (`wildlife.ts:34-44`) |
| Install control with cost, efficacy, duration and threshold verdict before purchase | partial | partial | no | `install_wildlife_control` enforces payback by default (`registry/wildlife.ts:112-160`; `wildlife.ts:669-773`); the generic form offers only a `control_id` text input and the catalogue is buried in tool output (`observe.ts:2537-2548`) |
| Control list with efficacy, days left, habituation and Remove | partial | partial | no | `wildlifeControls` reads records (`pest-plan.ts:503-581`) and the desk lists control, efficacy, days, habituated and damage (`pest-desk.tsx:636-666`); installed records persist only id and install day (`wildlife.ts:717-722`), so most columns are empty, and there is no Remove verb |
| Damage card in ¢ and share with the cap stated | partial | partial | no | Rows may carry `damageCents`/`damageShare` (`pest-desk.tsx:655-664`); the cap is 18% of crop value in the engine (`wildlife.ts:150-157`), not 40% as the prompt assumes, and it is never stated in the UI |
| Four-control cap shown and enforced | partial | partial | no | The engine caps at four (`wildlife.ts:139, 689-691`); the desk badge shows `used of cap` only when a record reports a cap (`pest-desk.tsx:627-630`; `pest-plan.ts:533-580`), and installed records do not |
| Below-threshold purchase discouraged with an override | partial | partial | no | The engine refuses with `BELOW_ECONOMIC_THRESHOLD` (`wildlife.ts:711-713`); there is no override checkbox in the UI and `advisoryOnly` is expert JSON (`registry/wildlife.ts:121-127`) |
| Stale observation labelled and unusable | partial | partial | no | Age, staleness and confidence are computed (`wildlife.ts:579-630`), but the UI shows none of them; the install tool silently falls back to hidden pressure when no fresh observation exists (`wildlife.ts:699-703`) |
| Warnings: rising pressure, cap, habituated, out-of-season | partial | partial | no | Alerts cover pressure >= 0.3 and complaint risk >= 0.55 only (`wildlife.ts:835-885`); no out-of-season, cap or habituation alert exists |
| Refusal is specific, non-destructive and journaled | partial | partial | no | Refusals return codes (`DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`) with no plain sentence in `CODE_TEXT` (`language.ts:3-30`); the outcome banner explains generically (`outcome-banner.tsx:179-238`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The species card does not exist.** `desks.ecology.wildlife` ships the control catalogue, but the dashboard has no Wildlife group, and the Pest desk is the only place a deer record can be seen (`observation.ts:646-651`; `pest-desk.tsx:673-715`).
- **The pressure read is invisible.** Scouting records a noisy per-species estimate (`wildlife.ts:234-271`), yet `field.wildlifeObservation` (`observe.ts:1087-1102`) is never rendered and the field card has no wildlife chip.
- **No threshold card.** The economic threshold is computed per species and control (`wildlife.ts:322-339, 345-404`), but the UI only compares raw record fields, and control records have none.
- **No season framing.** Peak day 210, the 150-day spread and the vulnerability window are engine constants (`wildlife.ts:34-44, 488-499`) with no wheel, band or text summary.
- **No damage card.** Damage reaches the yield factor (`wildlife.ts:506-532`) and the harvest attribution (`harvest-attribution.ts:8`; `crop-desk.tsx:569-733`), but the deer screen never shows the ¢ estimate, the share or the cap, and the prompt's 40% cap disagrees with the engine's 18%.
- **Controls cannot be understood or removed.** No catalogue table, no cost/efficacy/duration before purchase, no habituation ladder and no Remove button (`pest-desk.tsx:636-666`).
- **Staleness is not protected.** A stale observation is labelled in the data but not in the UI, and installation can proceed on hidden pressure.
- **No deer suggestion or glossary anchor.** `suggestions.ts` has no wildlife branch and `glossary.ts` has no wildlife, threshold or habituation term.

## Proposed UX

- **`Wildlife` chip** on the field card: a deer silhouette, the pressure band word (`low`, `watch`, `high`) and a `stale` dot when the observation has expired. It opens the Deer card.
- **Deer card** (Wildlife group in the Office):
  - Header: silhouette, `Present` band, season name, and `Peak day 210` text.
  - **Pressure meter** with a number and a threshold marker; the caption `Controls pay while pressure is above 0.45`.
  - **Season wheel**: a year ring with the active window shaded, the peak marker, and a text summary line (`Active most of the year; peak in late summer`).
  - **Observation line**: `Scouted day 142 - 3 sightings, pressure 0.62` plus an age chip (`fresh`, `aging`, `stale`) and `Scout again` (fee shown).
  - **Threshold card**: `Below 0.45 the damage avoided is less than the control cost.`
  - **Control list**: Type | Cost | Efficacy | Days left | Habituation (`fresh`, `familiar`, `ignored`) | Remove, with `2 of 4` in the header.
  - **Damage card**: `Estimated loss 8,400¢ (2.1% of this field's crop value)` with `Wildlife damage is capped at 18% of this field's crop value` - the engine's number, not the prompt's.
- **Install flow:** the button reads `Install fence · 12,000¢ · 78% · 365 d`; below break-even it becomes `Below break-even - controls cost more than they save` with an explicit `Install anyway` checkbox that records the override in the journal.
- **Primary flow:** chip -> card -> scout -> compare pressure and marker -> install or close -> next day the pressure and damage estimate update -> habituation steps down the control.
- **Empty state:** `No deer recorded on this field. Scout to start a season log.`

## Data and server needs

- Render `field.wildlifeObservation` with age and confidence (`observe.ts:1087-1102`; `wildlife.ts:579-630`).
- Add per-installed-control derived fields (`efficacy`, `daysLeft`, `habituation`) to the observation or record, not just the persisted `controlId` and install day (`wildlife.ts:717-722`).
- Project the species profile (`crops`, `peakDay`, `spreadDays`, `vulnerableFrom/To`, `damagePerAnimalDay`) and the control catalogue to the desk (`wildlife.ts:34-85, 96-133`).
- Project the damage estimate and share per species with the cap, from `wildlifeFieldFactor` (`wildlife.ts:506-532`).
- Return `economicThreshold`, `netBenefitCents` and `treat` from `get_wildlife_status` in a typed desk slice (`registry/wildlife.ts:162-267`).
- Add a `remove_wildlife_control` path or expose removal in the existing tool.
- Add plain sentences for `BELOW_ECONOMIC_THRESHOLD`, `RECORD_CAP_EXCEEDED`, `DUPLICATE_CONTROL` and `UNKNOWN_PRODUCT` to `language.ts`.
- Emit stale, cap and habituated alerts beside the existing pressure alert (`wildlife.ts:835-885`).

## Accessibility

- Species and bands use a silhouette plus a word plus the number, never colour alone.
- The season wheel has a textual season summary and an accessible table of window and peak days.
- The control list is a real table with headers; the habituation label is text, not a colour step.
- Units: `¢`, `acres`, `days`, `%`; the threshold and pressure share one decimal scale.
- Keyboard path: field card -> Deer card -> scout/install -> confirm, with focus returned to the control list.
- Reduced motion: the wheel is static and the pressure needle jumps to its value.

## Player mental model and learnability

- **Prerequisites:** the student knows wildlife can damage a crop and that a scouting observation ages.
- **Likely misconception:** any control is worth buying. Controls only pay while pressure is above the break-even threshold, and deer habituate to a device that stays in one place.
- **First success:** scout a field, read the pressure against the threshold marker, and install one control that pays - then watch the damage estimate fall.
- **Teaching order:** the wildlife chip, scouting and the age chip, the threshold card, one control and its habituation, then the damage cap.
- **Safe practice:** the first deer sighting is on a small corn stand; scouting charges only the standard visit fee (`registry/wildlife.ts:48-49`), so the student can study the numbers before spending on a fence.

## Usability risks

- **Buying a control below break-even** - prevention: the install button states the verdict and requires an explicit override; recovery: remove the control from the list.
- **Acting on a stale observation** - prevention: the age chip marks it stale at 30 days and disables install; recovery: `Scout again` from the card.
- **Stacking a fifth control** - prevention: the cap reads `3 of 4` and the install button explains the limit; recovery: `Remove one` or `Strengthen another`.
- **Trusting the damage estimate as exact** - prevention: the damage card labels it an estimate and states the cap; recovery: the harvest attribution shows the actual loss after harvest.

## Emotional experience and pacing

- **Before:** curiosity at the dusk browse line.
- **During:** an economic weighing of pressure against cost.
- **After:** satisfaction when damage falls; annoyance when deer ignore a control.
- **Peak and ending:** installing the first control that pays is the peak; the season wheel peaking and the herd returning next year is the ending. Remove the feeling that scouting was pointless.

## Juice and feedback moments

- **Control installed** (level 2): the control chip appears on the field and the pressure needle nudges down, skippable; reduced motion: instant chip; sound: fence creak, opt-in.
- **Pressure crosses the threshold** (level 1): the threshold marker and the pressure number change label; reduced motion: same; sound: none.
- **Habituation rises** (level 1): the control's habituation label steps fresh -> familiar -> ignored; reduced motion: same; sound: none.

## Open questions

- Does the threshold concept land in the first season without a worked example?
- Is the season wheel readable, or do students rely on the text summary more than the ring?
- Should a habituated control decay automatically or only when replaced?

## Acceptance criteria

- [ ] A student can scout, read the threshold and install a control without reading JSON or a tool name.
- [ ] The deer pressure and its season are visible.
- [ ] Damage is shown as a crop effect, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation before purchase.
- [ ] Below-threshold purchases are discouraged and require an explicit override.
- [ ] The four-control cap is enforced with a clear reason.
- [ ] Stale observations are labelled and cannot be silently used.
- [ ] The result appears in the journal/inbox and a rejected action changes nothing.

## Core dependencies (out of scope)

- Seasonal pressure curves, damage per animal-day, the damage cap and the economic threshold are engine calibration (`wildlife.ts:34-85, 150-157, 322-339`).
- Control catalog entries, efficacy, cost, duration and habituation are engine and catalog values (`wildlife.ts:96-133`).
- Observation noise and expiry are engine rules; the UI shows age and confidence (`wildlife.ts:234-271, 579-630`).
- Crop loss reaching yield or lot quality is engine settlement (`wildlife.ts:506-532`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - pond/wildlife/beneficial cards
- **Still open** (this report's own Gaps):
  - **The species card does not exist.** `desks.ecology.wildlife` ships the control catalogue, but the dashboard has no Wildlife group, and the Pest desk is the only place a deer record can be seen (`observation.ts:646-651`; `pest-desk.tsx:673-715`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **The pressure read is invisible.** Scouting records a noisy per-species estimate (`wildlife.ts:234-271`), yet `field.wildlifeObservation` (`observe.ts:1087-1102`) is never rendered and the field card has no wildlife chip. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No threshold card.** The economic threshold is computed per species and control (`wildlife.ts:322-339, 345-404`), but the UI only compares raw record fields, and control records have none. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No season framing.** Peak day 210, the 150-day spread and the vulnerability window are engine constants (`wildlife.ts:34-44, 488-499`) with no wheel, band or text summary. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No damage card.** Damage reaches the yield factor (`wildlife.ts:506-532`) and the harvest attribution (`harvest-attribution.ts:8`; `crop-desk.tsx:569-733`), but the deer screen never shows the ¢ estimate, the share or the cap, and the prompt's 40% cap disagrees with the engine's 18%. - still open
  - **Controls cannot be understood or removed.** No catalogue table, no cost/efficacy/duration before purchase, no habituation ladder and no Remove button (`pest-desk.tsx:636-666`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **Staleness is not protected.** A stale observation is labelled in the data but not in the UI, and installation can proceed on hidden pressure. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No deer suggestion or glossary anchor.** `suggestions.ts` has no wildlife branch and `glossary.ts` has no wildlife, threshold or habituation term. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
- **Verification:** 2026-12-13 wave audit; spot-checked in source: the Pest desk now has a Wildlife group with per-species cards from the published catalogue - season summary, economic-threshold line, control catalogue with cost/acre, efficacy and persistence, installed controls with habituation and a (disabled) Remove button, stale-field badges and field wildlife chips (`pest-desk.tsx:175-185,841-1070`; `pest-plan.ts:1005-1160`). A wildlife scouting suggestion exists (`suggestions.ts:264-270`) and the glossary has wildlife/threshold entries (`glossary.ts:304-315`). The damage-share card, removability and a pre-install pressure gate were not found fully addressed.
