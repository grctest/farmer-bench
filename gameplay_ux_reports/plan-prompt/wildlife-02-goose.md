# Goose pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-02-goose.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - goose scouting, deterrent installation and wildlife status tools exist, and wildlife alerts mention pressure, but the dashboard has no goose card, flock badge, season wheel, threshold verdict, control list or damage estimate, so the spring window is invisible until it is over.

## What the prompt asks for

- Make goose pressure seasonal and short-windowed: the player should prepare before the flock, not after.
- Show pressure against the break-even threshold before any control is bought.
- Make damage visible on the crop, capped and honestly estimated.
- Keep controls bounded (four per field), temporary and subject to habituation.
- Teach observation hygiene: an old sighting is not a licence to act.
- Provide a Goose card, observation line, threshold card, control list, damage card, season summary and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wildlife chip with goose silhouette and pressure band | no | no | no | The field card has no wildlife chip (`selected-entity.tsx:13-42`); the Pest desk shows wildlife records only (`pest-desk.tsx:625-670`) |
| Goose detail card in a Wildlife group | no | no | no | `desks.ecology.wildlife` is projected (`protocol.ts:945-948`; `observation.ts:646-651`) and referenced by no frontend file |
| Season wheel with active window, peak and flock badge | no | no | no | The goose window is `peak 120, spread 90, vulnerable 0-150` (`wildlife.ts:45-54`); the only season visual is the four-season ribbon (`season-journey.tsx:12-39`) |
| Season summary when peak and window disagree | no | no | no | The profile keeps `peakDay` and `vulnerableToDay` separately (`wildlife.ts:45-54, 488-499`), but nothing renders either or explains the mismatch |
| Scout with fresh count, age chip and `Scout again` | partial | partial | no | `scout_wildlife` buys a noisy observation (`registry/wildlife.ts:27-110`); `wildlifeObservation` is in the field observation (`observe.ts:1087-1102`) and is never shown; staleness after 30 days (`wildlife.ts:144-148`) |
| Threshold card in plain words and ¢ | partial | partial | no | `ThresholdMeter` reads pressure/limit from the selected record (`pest-desk.tsx:759-812`); control records carry no pressure, so no goose threshold appears |
| Install control with cost, efficacy, duration and verdict | partial | partial | no | `install_wildlife_control` enforces payback by default (`registry/wildlife.ts:112-160`; `wildlife.ts:669-773`); the form is a generic `control_id` text input with no catalogue, so `bird_netting · 3,400¢/ac · 70% · 120 d` is never shown |
| Control list with days left, habituation, Remove | partial | partial | no | The desk lists control, efficacy, days, habituated and damage (`pest-desk.tsx:636-666`; `pest-plan.ts:503-581`), but installed records persist only id and install day (`wildlife.ts:717-722`), and there is no Remove |
| Damage card in ¢ and share with cap | partial | partial | no | Rows may carry `damageCents`/`damageShare` (`pest-desk.tsx:655-664`); the engine cap is 18% (`wildlife.ts:150-157`), not the prompt's 40%, and the UI never states it; bird-exposure damage on sunflowers is capped separately at 30% (`wildlife.ts:437-462`) |
| Below-threshold purchase discouraged | partial | partial | no | The engine refuses (`wildlife.ts:711-713`); no override checkbox exists and `advisoryOnly` is expert JSON (`registry/wildlife.ts:121-127`) |
| Stale observation cannot be used | partial | partial | no | Staleness and confidence are computed (`wildlife.ts:579-630`) and never shown; install falls back to hidden pressure without a fresh sighting (`wildlife.ts:699-703`) |
| Warnings: flock season opening, rising pressure, cap, habituated | partial | partial | no | Alerts cover pressure >= 0.3 and complaint risk (`wildlife.ts:835-885`); no opening, cap or habituation alert exists |
| Journal/inbox result | yes | yes | no | Tool results and refusals land in the inbox (`journal-panel.tsx:281-343`); the AI cockpit only streams logs (`AIScreen.tsx:806-850`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The spring window is not shown.** Geese are vulnerable days 0-150 with a peak at 120 (`wildlife.ts:45-54, 488-499`); a player sees nothing before or during the flock, so a deterrent is bought late or not at all.
- **No flock state.** `wildlifeVulnerableOnDay` knows whether the flock can be present (`wildlife.ts:488-499`), but neither the chip nor the Pest desk carries a `flock` badge.
- **No threshold or economics.** `economicThresholdForSpecies` and `wildlifeTreatmentDecision` (`wildlife.ts:322-339, 345-404`) are only reachable through `get_wildlife_status` output, which no desk renders (`registry/wildlife.ts:162-267`).
- **No damage readout.** The field observation carries `wildlifeObservation` including `birdDamagePct` (`observe.ts:1087-1102`), and no component shows it; the sunflower bird-damage model (`wildlife.ts:437-462`) has no player-facing line.
- **Controls are opaque.** Netting and repellent differ in cost, efficacy, duration and habituation by an order of magnitude (`wildlife.ts:96-133`), yet the purchase form shows none of that and the list cannot remove a wasted control.
- **Habituation never steps visibly.** Efficacy decays daily (`wildlife.ts:274-293`), but the UI has no `fresh/familiar/ignored` ladder.
- **Stale counts are not guarded.** The 30-day expiry (`wildlife.ts:144-148`) is invisible, and the install tool proceeds on a hidden pressure fallback.
- **No goose suggestion or glossary term.** `suggestions.ts` has no wildlife branch; `glossary.ts` has no wildlife, threshold or habituation entry.

## Proposed UX

- **`Wildlife` chip** with a goose glyph and `flock` badge during the window; the band word and a `stale` dot when the count has expired.
- **Goose card** (Wildlife group):
  - **Season wheel:** a year ring with the active band shaded, the peak marker, and a summary sentence. When the profile's peak and window disagree: `Geese are around for the early season; the peak comes later than the active window in this profile.`
  - **Flock badge** during the window and `Pre-window` before it, so the card teaches preparation.
  - **Pressure meter** with the threshold marker and `Controls pay while pressure is above 0.38`.
  - **Observation line:** `Scouted day 22 - 14 birds, pressure 0.71` with `fresh`, `aging`, `stale` and `Scout again` (fee shown).
  - **Threshold card** in words and `¢` (per acre and whole field).
  - **Control list:** Type | Cost | Efficacy | Days left | Habituation | Remove, with `1 of 4` in the header.
  - **Damage card:** `Estimated loss 6,200¢ (1.6% of crop value)` and `Capped at 18% of this field's crop value`.
- **Install flow:** `Install netting · 3,400¢/ac · 70% · 120 d`; below break-even the button reads `Below break-even - controls cost more than they save` plus an `Install anyway` checkbox whose override is journaled.
- **Primary flow:** read the wheel before the window -> scout near water -> compare with the marker -> install -> watch days and habituation -> after the flock, review the damage estimate and next season's start.
- **Empty state:** `No geese recorded. Scout near water to start a log.`

## Data and server needs

- Render `field.wildlifeObservation` with age, staleness, confidence and `birdDamagePct` (`observe.ts:1087-1102`; `wildlife.ts:579-630`).
- Project the goose profile (`crops`, `peakDay`, `spreadDays`, `vulnerableFrom/To`, `damagePerAnimalDay`) and the control catalogue (`wildlife.ts:34-54, 96-133`).
- Derive and project per-control `efficacy`, `daysLeft` and `habituation` instead of storing only `controlId` and install day (`wildlife.ts:274-293, 717-722`).
- Expose `get_wildlife_status`'s `recommendations` (threshold, preventable loss, net benefit) as a typed desk slice (`registry/wildlife.ts:207-232`).
- Project the per-species damage estimate and share from `wildlifeFieldFactor` with the cap (`wildlife.ts:506-532`).
- Add `remove_wildlife_control` or a removal branch to the existing tool.
- Add plain refusal sentences for wildlife codes in `language.ts`.
- Emit window-opening, cap and habituation alerts (`wildlife.ts:835-885`).

## Accessibility

- The flock badge, pressure band and habituation use text and an icon, never colour alone.
- The season wheel has a text summary and an adjacent table of window, peak and current day.
- Units: `¢`, `¢/ac`, `acres`, `days`, `birds`; the pressure index has two decimals.
- The control list is a table with headers; Remove is a labelled button per row.
- Keyboard path: field card -> Goose card -> scout/install -> confirm; focus returns to the card.
- Reduced motion: static wheel and instant updates; sound is opt-in and never carries meaning.

## Player mental model and learnability

- **Prerequisites:** the student can scout and read a pressure band, and knows a flock is seasonal.
- **Likely misconception:** geese are a fall problem. The flock window hits seedling fields in spring, and a deterrent bought after the flock has moved on is wasted.
- **First success:** read the season wheel, scout near the pond, and install one deterrent above break-even before the flock peaks.
- **Teaching order:** the season wheel and flock badge, scouting, the threshold card, control duration and habituation, then the damage cap.
- **Safe practice:** the first geese appear on one seedling field with a small flock, and the guided scouting shows the count before any spend.

## Usability risks

- **Buying a deterrent out of season** - prevention: the season summary and flock badge state whether geese are active; recovery: the control list shows remaining days so a useless purchase is visible.
- **Using a stale count** - prevention: the 30-day expiry disables install and says `Scout again`; recovery: scout from the card.
- **Hitting the four-control cap** - prevention: the cap is shown before the install button; recovery: `Remove one`.
- **Trusting the wheel alone when the peak disagrees with the window** - prevention: the summary sentence explains the mismatch; recovery: both markers stay on the wheel.

## Emotional experience and pacing

- **Before:** anticipation as the flock season opens.
- **During:** urgency while the flock is on the seedling field.
- **After:** relief when the field comes back after they move on.
- **Peak and ending:** the flock badge appearing is the peak; the post-season damage review is the ending. Remove panic from the short window.

## Juice and feedback moments

- **Flock badge appears** (level 2): the goose chip gains the flock marker and the season band lights, skippable; reduced motion: static badge; sound: distant honks, opt-in.
- **Deterrent installed** (level 2): the control appears beside the field and the pressure needle settles; reduced motion: instant chip; sound: none.
- **Damage estimate updates** (level 1): the damage card number changes with a plain share of crop value; reduced motion: same; sound: none.

## Open questions

- Is the spring window short enough to feel urgent and long enough to act in?
- Does the mismatch between peak and active window confuse students, or does the summary sentence resolve it?
- Do noisy deterrents deserve a distinct sound identity, or is that noise for a farming game?

## Acceptance criteria

- [ ] A student can scout and decide on a control without reading JSON or a tool name.
- [ ] The goose season and pressure are visible before the window.
- [ ] Damage is a crop effect, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation.
- [ ] Below-threshold purchases are discouraged.
- [ ] The cap and stale-observation rules are enforced with reasons.
- [ ] The result appears in the journal/inbox and a rejection changes nothing.

## Core dependencies (out of scope)

- Seasonal pressure, damage per animal-day, the cap and threshold are engine calibration (`wildlife.ts:45-54, 150-157, 322-339`).
- Control catalog values, habituation and duration are engine and catalog data (`wildlife.ts:96-133, 274-293`).
- The active-days window and peak are profile values; the UI renders both (`wildlife.ts:34-54`).
- Crop damage reaching the lot is engine settlement (`wildlife.ts:506-532`; `birdDamagePctForExposure` at `:449-462`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - pond/wildlife/beneficial cards
- **Still open** (this report's own Gaps):
  - **The spring window is not shown.** Geese are vulnerable days 0-150 with a peak at 120 (`wildlife.ts:45-54, 488-499`); a player sees nothing before or during the flock, so a deterrent is bought late or not at all. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No flock state.** `wildlifeVulnerableOnDay` knows whether the flock can be present (`wildlife.ts:488-499`), but neither the chip nor the Pest desk carries a `flock` badge. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No threshold or economics.** `economicThresholdForSpecies` and `wildlifeTreatmentDecision` (`wildlife.ts:322-339, 345-404`) are only reachable through `get_wildlife_status` output, which no desk renders (`registry/wildlife.ts:162-267`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No damage readout.** The field observation carries `wildlifeObservation` including `birdDamagePct` (`observe.ts:1087-1102`), and no component shows it; the sunflower bird-damage model (`wildlife.ts:437-462`) has no player-facing line. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **Controls are opaque.** Netting and repellent differ in cost, efficacy, duration and habituation by an order of magnitude (`wildlife.ts:96-133`), yet the purchase form shows none of that and the list cannot remove a wasted control. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **Habituation never steps visibly.** Efficacy decays daily (`wildlife.ts:274-293`), but the UI has no `fresh/familiar/ignored` ladder. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **Stale counts are not guarded.** The 30-day expiry (`wildlife.ts:144-148`) is invisible, and the install tool proceeds on a hidden pressure fallback. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No goose suggestion or glossary term.** `suggestions.ts` has no wildlife branch; `glossary.ts` has no wildlife, threshold or habituation entry. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
