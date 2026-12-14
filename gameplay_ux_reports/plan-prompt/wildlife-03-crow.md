# Crow pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-03-crow.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - crow scouting, bird netting and a status read exist as agent tools and a generic Wildlife controls card, but the player has no crow card, no season or threshold framing, no dated observation and no stand-loss read, and the one crow control is bought from a text form.

## What the prompt asks for

- Make crow pressure visible in its real window: fresh seed and seedlings, with a chip, a silhouette and a detail card.
- Show the season honestly, including a disagreement between the active window and the peak day, rather than hiding one.
- Put damage on the stand or the lot, not only in a scouting note.
- Keep control economic: threshold first, purchase second, habituation later.
- Bound and expire observations so the player acts on fresh information.
- Provide a Crow card, vulnerable-stage banner, observation line, threshold card, control list, damage card, season wheel and empty state.
- Show cost, efficacy, duration and break-even before an install; never hide the cap or the loss.
- Refuse out-of-season, stale, capped, unaffordable, habituated and duplicate installs with a recovery path.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crow chip and silhouette on the field card | no | no | no | The field card shows crop, stage and acres only (`src/_astro/src/components/game/selected-entity.tsx:13-30`); wildlife appears only in the Pest desk (`src/_astro/src/components/game/pest-desk.tsx:625-670`) |
| Crow detail card with pressure meter and threshold marker | partial | partial | no | `ThresholdMeter` compares scalar pressure/limit fields on a selected record (`pest-desk.tsx:759-812`; `src/_astro/src/game/pest-plan.ts:130-190`), but observation `values` are nested and never become record fields (`src/_elysia/app/src/sessions/records.ts:151-171, 178-226`) |
| Season wheel with active band and peak marker | no | no | no | No wildlife season graphic; the profile is data only (`src/farmbench/engine/wildlife.ts:55-64`), and the only season ribbon is crop seasons (`src/_astro/src/components/game/season-journey.tsx`) |
| Vulnerable-stage banner with days of risk left | no | no | no | Vulnerability is a run-day window plus a planted stand (`wildlife.ts:483-500`); no copy, banner or days-left read exists in the UI |
| Observation line with age chip and `Scout again` | no | no | no | Age, staleness and confidence are computed (`wildlife.ts:588-630`) and projected per field (`src/farmbench/engine/observe.ts:3478-3513`) but never rendered; `scout_wildlife` is a generic tool (`src/farmbench/tools/registry/wildlife.ts:27-110`) |
| Threshold card in words and cents | partial | partial | no | `get_wildlife_status` returns per-control threshold and net benefit (`registry/wildlife.ts:207-232`); the desk only prints raw scalar fields |
| Control list with cost, efficacy, days left, habituation and `Remove` | partial | partial | no | The Wildlife controls card lists efficacy, days and a habituated badge when records carry them (`pest-desk.tsx:636-666`); persisted controls carry only `controlId` and install day (`wildlife.ts:717-722`), and no remove tool is registered |
| Damage card in cents and share, with the cap | partial | partial | no | Rows show `damageCents`/`damageShare` if reported (`pest-desk.tsx:655-664`); the real cap is 18% of crop value (`wildlife.ts:150-157`), not the prompt's 40%, and no UI states it |
| Four-control cap shown and enforced | partial | partial | no | The engine caps at four (`wildlife.ts:139, 689-691`); the badge reads `used of cap` only when a record reports a cap (`pest-plan.ts:533-539, 574-580`) and installed records do not |
| Install with preview and below-threshold override | partial | partial | no | Payback is enforced by default (`registry/wildlife.ts:112-160`; `wildlife.ts:699-713`); the form is a free-text `control_id` (`src/_astro/src/game/action-catalog.ts:1136-1150`) and `advisoryOnly` is expert JSON (`registry/wildlife.ts:121-127`) |
| Stale observation labelled and unusable | partial | partial | no | Staleness is computed (`wildlife.ts:588-630`); install silently falls back to hidden pressure when no fresh sighting exists (`wildlife.ts:699-703`) |
| Warnings for seedlings, rising pressure, cap, habituation | partial | partial | no | Alerts cover fresh pressure >= 0.3 and complaint risk >= 0.55 only (`wildlife.ts:834-886`); sunflower bird exposure >= 5% alerts separately (`src/farmbench/engine/observe-alerts.ts:1326-1350`) |
| Refusals explained with a next action | partial | partial | no | Codes `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `BELOW_ECONOMIC_THRESHOLD` have no `CODE_TEXT` sentence (`src/_astro/src/game/language.ts:3-30`); the outcome banner explains generically (`src/_astro/src/components/game/outcome-banner.tsx:173-238`) |
| AI cockpit view of scouting, threshold and the model's decision | no | no | partial | The AI screen is a job log and timeline (`src/_astro/src/islands/AIScreen.tsx`); tool calls appear as log lines, with no wildlife-specific decision summary |
| Guardian dog as a living control | no | no | no | Guardian dogs are livestock working dogs with disposition and bite liability (`src/farmbench/engine/wellbeing-system.ts:183-251`), not crop-wildlife controls |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The crow card does not exist.** `desks.ecology.wildlife` carries the control catalogue (`src/_elysia/app/src/sessions/observation.ts:646-651`; `src/_elysia/app/src/protocol.ts:945-949`), but no file in `src/_astro` reads `ecology`; the Pest desk is the only wildlife surface.
- **The pressure estimate is invisible.** `field.wildlifeObservation` publishes pressure, age, confidence and staleness (`observe.ts:3478-3513`), and no frontend reads it; the field card has no wildlife chip.
- **The season cannot be read.** Peak day 200, a 100-day spread and a 40-260 vulnerability window (`wildlife.ts:55-64`) produce a pressure curve from roughly day 100 to 300 (`wildlife.ts:223-228`) that disagrees with the damage window at both ends, and nothing shows either.
- **The stand-loss story is not modelled.** Wildlife damage is a yield multiplier at harvest (`src/farmbench/engine/agronomy.ts:1693`) plus sunflower bird exposure on the lot (`src/farmbench/engine/crop-completion-harvest.ts:1108-1157`); plant count is never reduced, so a "stand thinning" line would be fabricated.
- **Controls are opaque.** No cost, efficacy, duration or habituation appears before purchase, and the only crow-targeting control is bird netting (`wildlife.ts:106-114`); there is no scare device.
- **No removal path.** `install_wildlife_control` is the only control tool (`registry/wildlife.ts:27-266`), so a habituated net cannot be taken off the field.
- **Staleness is unprotected.** A 31-day-old sighting is labelled stale in data but silently replaced by hidden pressure for the payback check (`wildlife.ts:699-703`).
- **No crow suggestion or glossary anchor.** `suggestions.ts` has no wildlife branch (`src/_astro/src/game/suggestions.ts:291-305`), and `glossary.ts` has no wildlife, threshold or habituation term.
- **Scouting has a hidden consequence.** `scout_wildlife` activates the damage model on the field (`registry/wildlife.ts:36, 102-103`), and the player UI never says so.

## Proposed UX

- **`Wildlife` chip** on the field tile and field card: a crow silhouette, the band word (`quiet`, `watching`, `heavy`), and a `stale` dot when the sighting has expired. It opens the Crow card.
- **Crow card** in the Office under a Wildlife group:
  - Header: silhouette, `Crows`, `Pressure band: watching`, and `Peak day 200 · active day 40-260` as text.
  - **Pressure meter** with the number, the threshold notch and the caption `Netting pays while crow pressure is above 0.31`.
  - **Season wheel**: a year ring with the damage window shaded, the pressure curve as a faint arc, the peak marker, and a summary line `Peak falls outside part of the active window - both are shown as reported`.
  - **Vulnerable banner**: `Seed and seedlings - crows can pull the stand` with `87 days of risk left`, phrased as the damage window, not a plant-count claim.
  - **Observation line**: `Scouted day 61 - pressure 0.44` with `fresh`, `aging` or `stale (33 days)` and `Scout again - 120¢`.
  - **Threshold card**: `Below 0.31 the saved loss is less than the netting cost.` in words and cents.
  - **Control list**: Type | Cost | Efficacy | Days left | Habituation | Remove, with `1 of 4` in the header.
  - **Damage card**: `Estimated loss 8,400¢ (1.9% of crop value)`, `Capped at 18%`, and `Estimate, not a settlement`.
- **Install flow:** the button reads `Bird netting · $34/ac · 70% · 120 d`; below break-even it reads `Below break-even - install anyway` behind an explicit checkbox that journals the override.
- **Primary flow:** chip -> card -> scout -> compare pressure and notch -> install or close -> next day the pressure and estimate update -> habituation steps the efficacy down -> at 30 days the sighting greys out.
- **Empty state:** `No crows recorded on this field. Scout after planting to start a log.`

## Data and server needs

- Render `field.wildlifeObservation` with age, confidence and stale state (`observe.ts:3478-3513`; `wildlife.ts:588-630`).
- Add derived per-control fields (`efficacy`, `daysLeft`, `habituationPct`) to the record projection instead of the persisted id and install day (`wildlife.ts:717-722`).
- Project the species profile (`crops`, `peakDay`, `spreadDays`, `vulnerableFrom/To`, `damagePerAnimalDay`) and control catalogue to the desk (`wildlife.ts:34-85, 96-133`).
- Project a per-species damage estimate and share from `wildlifeFieldFactor`, labelled as an estimate with the 18% cap (`wildlife.ts:502-532`).
- Surface the fresh-observation `values` as scalars in `collectEntityRecords`, or expose a typed wildlife desk slice (`records.ts:151-171, 178-226`).
- Return `economicThreshold`, `netBenefitCents` and `treat` from `get_wildlife_status` as typed UI data (`registry/wildlife.ts:207-232`).
- Add a `remove_wildlife_control` path and plain `CODE_TEXT` sentences for the wildlife refusal codes (`language.ts:3-30`).
- Emit stale, cap and habituated alerts beside the pressure alert (`wildlife.ts:834-886`).

## Accessibility

- Species and bands use silhouette + word + number, never colour alone.
- The season wheel has a text summary and an accessible table of window, peak and pressure days.
- The control list is a real table with headers; habituation is a word, not a colour step.
- Units: `¢`, `acres`, `days`, `%`; the pressure and threshold share one decimal scale.
- Keyboard path: field card -> Crow card -> scout/install -> confirm, with focus returned to the control list.
- Reduced motion: static wheel and an instant pressure needle.
- The stale chip announces `Observation stale, 33 days old` politely.

## Player mental model and learnability

- **Prerequisites:** the student knows freshly planted seed can be lost and can read a field's crop and stage.
- **Likely misconception:** crows eat the harvest. They take seed and seedlings, so the loss is a thinner stand and a lower lot grade, and netting only pays while pressure is high.
- **First success:** after planting, scout the field, see the pressure against the notch, and install netting that lowers the damage estimate.
- **Teaching order:** the wildlife chip, the vulnerable banner, scouting and the age chip, the threshold card, then habituation and replacement.
- **Safe practice:** the first crows arrive on the starter corn field; scouting charges only the standard visit fee (`registry/wildlife.ts:48`), and the damage cap bounds the lesson.

## Usability risks

- **Buying netting after the window has passed** - prevention: the vulnerable banner shows days of risk left; recovery: remove the control to stop its upkeep.
- **Reading a stale sighting as current** - prevention: the age chip reads `stale (33 days)` and the install button explains it; recovery: `Scout again`.
- **Trusting the damage estimate as a settlement** - prevention: the card says estimate, names the cap and links to harvest attribution; recovery: the harvest journal shows the actual lot effect (`crop-completion-harvest.ts:1300-1310`).
- **Misreading the season wheel when the peak and window disagree** - prevention: both markers are drawn and the text summary repeats the mismatch; recovery: the observation line names the scouted day.

## Emotional experience and pacing

- **Before:** hope right after planting, with the chip as a first sign of life on the field.
- **During:** a quick, mildly tense economic decision - is netting worth it now?
- **After:** satisfaction when the estimate falls; honesty when the net went on too late.
- **Peak and ending:** installing the first control that pays is the peak; the harvest lot is the ending. Remove the feeling of a silent loss in a log.

## Juice and feedback moments

- **Netting installed** (level 2): the net chip appears on the field tile and the damage estimate eases down; reduced motion: instant chip; sound: fabric rustle, opt-in.
- **Crows arrive after planting** (level 1): the crow chip appears with the vulnerable banner; reduced motion: same; sound: caw, opt-in.
- **Observation goes stale** (level 1): the age chip turns to `stale` with a plain line; reduced motion: same; sound: none.

## Open questions

- Is a pressure number students can interpret, or does it need an `expected loss ¢/ac` label first?
- Does the peak/window mismatch note build trust, or look like a bug without a picture of the curve?
- Should the first crow visit be forced by the tutorial, or left to chance on the seeded curve?

## Acceptance criteria

- [ ] A student can scout and protect a field without reading JSON or a tool name.
- [ ] The crow damage window and peak are visible together, mismatch included.
- [ ] The observation shows its age and cannot be silently used when stale.
- [ ] The damage estimate is labelled an estimate with the real cap.
- [ ] Controls show cost, efficacy, duration and habituation before purchase.
- [ ] Below-threshold purchases are discouraged and require an explicit override.
- [ ] The four-control cap is enforced with a clear reason.
- [ ] A refusal changes nothing and appears in the journal.
- [ ] The result appears in the journal/inbox and is inspectable.

## Core dependencies (out of scope)

- Seasonal pressure curves, damage per animal-day, cap and threshold are engine calibration (`wildlife.ts:34-85, 150-157, 320-404`).
- Control values, habituation and persistence are engine and catalog data (`wildlife.ts:96-133`).
- Plant-count stand loss and lot-quality settlement are engine rules; today damage is a yield factor and a bird-exposure lot effect.
- A scare device and a guardian animal as crop controls are catalog and engine additions; only bird netting targets crows today.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - pond/wildlife/beneficial cards
- **Still open** (this report's own Gaps):
  - **The crow card does not exist.** `desks.ecology.wildlife` carries the control catalogue (`src/_elysia/app/src/sessions/observation.ts:646-651`; `src/_elysia/app/src/protocol.ts:945-949`), but no file in `src/_astro` reads `ecology`; the Pest desk is the only wildlife surface. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **The pressure estimate is invisible.** `field.wildlifeObservation` publishes pressure, age, confidence and staleness (`observe.ts:3478-3513`), and no frontend reads it; the field card has no wildlife chip. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **The season cannot be read.** Peak day 200, a 100-day spread and a 40-260 vulnerability window (`wildlife.ts:55-64`) produce a pressure curve from roughly day 100 to 300 (`wildlife.ts:223-228`) that disagrees with the damage window at both ends, and nothing shows either. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **The stand-loss story is not modelled.** Wildlife damage is a yield multiplier at harvest (`src/farmbench/engine/agronomy.ts:1693`) plus sunflower bird exposure on the lot (`src/farmbench/engine/crop-completion-harvest.ts:1108-1157`); plant count is never reduced, so a "stand thinning" line would be fabricated. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **Controls are opaque.** No cost, efficacy, duration or habituation appears before purchase, and the only crow-targeting control is bird netting (`wildlife.ts:106-114`); there is no scare device. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No removal path.** `install_wildlife_control` is the only control tool (`registry/wildlife.ts:27-266`), so a habituated net cannot be taken off the field. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **Staleness is unprotected.** A 31-day-old sighting is labelled stale in data but silently replaced by hidden pressure for the payback check (`wildlife.ts:699-703`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No crow suggestion or glossary anchor.** `suggestions.ts` has no wildlife branch (`src/_astro/src/game/suggestions.ts:291-305`), and `glossary.ts` has no wildlife, threshold or habituation term. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **Scouting has a hidden consequence.** `scout_wildlife` activates the damage model on the field (`registry/wildlife.ts:36, 102-103`), and the player UI never says so. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
