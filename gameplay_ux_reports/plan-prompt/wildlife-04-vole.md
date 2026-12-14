# Vole pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-04-vole.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - vole scouting, rodent control and a Wildlife controls card exist, but there is no vole card, no year-round wheel, no storage-edge location and no damage estimate, and the engine's pressure curve is not actually year-round.

## What the prompt asks for

- Make vole pressure a year-round background threat with an early peak, visible in damp or cold spells and after a root harvest.
- Show that damage can hit root crops and storage quality, not only field yield.
- Keep decisions economic: threshold before purchase.
- Enforce the four-control cap and habituation so the answer is not "buy everything".
- Make observations expire and be clearly dated.
- Provide a Vole card, habitat note, observation line, threshold card, control list, damage card and empty state.
- Show cost, efficacy, duration and break-even before an install; never hide the cap or which crop is affected.
- Refuse out-of-season, stale, capped, unaffordable, habituated and duplicate installs without spending cash.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Vole chip in cold spells or after a root harvest | no | no | no | No wildlife chip exists on the field tile or card (`src/_astro/src/components/game/farm-board.tsx`, `selected-entity.tsx:13-30`); the Pest desk is the only wildlife surface (`pest-desk.tsx:625-670`) |
| Vole card with pressure meter and threshold marker | partial | partial | no | `ThresholdMeter` works on scalar fields (`pest-desk.tsx:759-812`; `src/_astro/src/game/pest-plan.ts:130-190`), but observation values are nested and dropped from records (`src/_elysia/app/src/sessions/records.ts:151-171, 178-226`) |
| Year-round season wheel with early peak | no | no | no | The profile is data only (`src/farmbench/engine/wildlife.ts:65-74`); no wheel or band exists, and the seeded pressure only spans day 1-150 (`wildlife.ts:223-228`) |
| Habitat note about margins and storage | no | no | no | No edge or storage concept exists in the wildlife model; storage quality is a separate desk (`src/_astro/src/components/game/storage-desk.tsx:259-376`) |
| Observation line with age chip and `Scout again` | partial | partial | no | Age, stale and confidence are computed (`wildlife.ts:588-630`) and projected per field (`src/farmbench/engine/observe.ts:3478-3513`) but unrendered; scouting is a generic tool (`src/farmbench/tools/registry/wildlife.ts:27-110`) |
| Threshold card in words and cents | partial | partial | no | `get_wildlife_status` returns threshold and net benefit per control (`registry/wildlife.ts:207-232`); the desk prints raw fields only |
| Control list with cost, efficacy, days left, habituation, `Remove` | partial | partial | no | The Wildlife controls card lists what records carry (`pest-desk.tsx:636-666`); persisted controls store only id and install day (`wildlife.ts:717-722`), and no remove tool exists |
| Damage card in cents and share with the cap | partial | partial | no | Only record-reported `damageCents`/`damageShare` display (`pest-desk.tsx:655-664`); the cap is 18% of a flat provisional crop value (`wildlife.ts:150-157`), not the prompt's 40% |
| Four-control cap shown | partial | partial | no | Engine caps at four (`wildlife.ts:139, 689-691`); the badge needs a reported cap field (`pest-plan.ts:533-539, 574-580`) that installed records lack |
| Install preview and below-threshold override | partial | partial | no | Payback is enforced by default (`registry/wildlife.ts:112-160`; `wildlife.ts:699-713`); the form is a text `control_id` (`src/_astro/src/game/action-catalog.ts:1136-1150`) and the override is expert JSON (`registry/wildlife.ts:121-127`) |
| Stale observation labelled and unusable | partial | partial | no | Staleness is computed (`wildlife.ts:588-630`); install falls back to hidden pressure when no fresh sighting exists (`wildlife.ts:699-703`) |
| Warnings: rising pressure, cap, habituated | partial | partial | no | Alerts cover pressure >= 0.3 and complaint risk (`wildlife.ts:834-886`); no cap or habituation alert exists |
| Refusals explained without spending cash | partial | partial | no | Codes have no `CODE_TEXT` sentence (`src/_astro/src/game/language.ts:3-30`); the outcome banner explains generically (`outcome-banner.tsx:173-238`) |
| AI cockpit view of scouting and threshold reasoning | no | no | partial | The AI screen shows job logs and timelines (`src/_astro/src/islands/AIScreen.tsx`), with no wildlife decision summary |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The "year-round" season is not real.** The vulnerable window is day 1-365 (`wildlife.ts:65-74, 488-499`), but pressure decays to zero beyond 120 days from the day-30 peak (`wildlife.ts:223-228`), so the model has no winter pressure to justify winter control. The UI must show the curve honestly or the prompt's winter lesson would be fiction.
- **No storage-edge location.** `scout_wildlife` and `install_wildlife_control` take only a field id (`registry/wildlife.ts:37-48, 128-134`); root storage is not a wildlife target.
- **No damage read.** The yield factor (`src/farmbench/engine/agronomy.ts:1693`) and the 18% cap (`wildlife.ts:150-157`) are never surfaced, and no per-crop share is computed in the UI.
- **No observation content.** `9 runs` is not a modelled quantity: observations are noisy per-species pressure values 0-1 (`wildlife.ts:233-271`), so the line must show pressure, not a run count.
- **Controls are opaque and permanent.** The only vole control is `rodent_control` (`wildlife.ts:124-132`); no raptor perch, trap line, mowing effect or removal exists in the tool set.
- **The habitat note would be unearned.** "Runs cluster along grass margins" is not modelled by the seeded per-field pressure (`wildlife.ts:203-231`), so it can only be labelled teaching copy, not evidence.
- **Staleness is unprotected.** A stale sighting is silently replaced by hidden pressure for the payback decision (`wildlife.ts:699-703`).
- **No vole suggestion or glossary term.** `suggestions.ts` has no wildlife branch (`src/_astro/src/game/suggestions.ts:291-305`); `glossary.ts` has no habituation, break-even or rodent term.

## Proposed UX

- **`Wildlife` chip** on the field tile and card: a vole silhouette, the band word (`quiet`, `watching`, `heavy`), and a `stale` dot. It opens the Vole card.
- **Vole card** in the Office Wildlife group:
  - Header: silhouette, `Voles`, `Pressure band: watching`, and `Peak day 30 · pressure falls by day 150` as text.
  - **Pressure meter** with the threshold notch and `Baiting pays while vole pressure is above 0.27`.
  - **Season wheel**: a year ring with the reported pressure arc and the day-30 peak marker; the summary reads `Peak in early spring; the seeded curve fades by midsummer - winter shows no modelled pressure`.
  - **Habitat note** styled as a tip, not a reading: `Tip: voles work field margins and stored roots`, with a link to the Storage desk.
  - **Observation line**: `Scouted day 12 - vole pressure 0.55` with `fresh`, `aging`, `stale` and `Scout again - 90¢`.
  - **Threshold card**: `Below 0.27 the saved loss is less than the baiting cost.`
  - **Control list**: Type | Cost | Efficacy | Days left | Habituation | Remove, with `1 of 4` in the header.
  - **Damage card**: `Estimated loss 6,100¢ (1.4% of crop value) · estimate, capped at 18%`.
- **Install flow:** `Rodent baiting · $14/ac · 62% · 60 d`; below break-even, `Below break-even - install anyway` with an explicit checkbox that journals the override.
- **Primary flow:** chip -> card -> scout -> compare pressure and notch -> install or close -> next day the estimate updates -> habituation erodes efficacy -> recheck in a few weeks.
- **Empty state:** `No voles recorded. Scout a field to start a log.`

## Data and server needs

- Render `field.wildlifeObservation` with age, confidence and stale state (`observe.ts:3478-3513`; `wildlife.ts:588-630`).
- Add derived control fields (`efficacy`, `daysLeft`, `habituationPct`) to the record projection (`wildlife.ts:717-722`).
- Project the species profile and control catalogue to the UI (`wildlife.ts:34-85, 96-133`); `desks.ecology.wildlife` already ships the catalogue but no client reads it (`src/_elysia/app/src/sessions/observation.ts:646-651`).
- Project a per-species damage estimate and share with the cap, labelled as an estimate (`wildlife.ts:502-532`).
- Expose observation `values` as scalars in `collectEntityRecords` or a typed wildlife desk slice (`records.ts:151-171, 178-226`).
- Add a `remove_wildlife_control` path and `CODE_TEXT` sentences for the wildlife refusal codes (`language.ts:3-30`).
- Emit stale, cap and habituated alerts (`wildlife.ts:834-886`).

## Accessibility

- Species and bands use silhouette + word + number, never colour alone.
- The season wheel has a text summary and a table of peak, pressure and window days.
- The control list is a real table with headers; habituation is a word.
- Units on every amount: `¢`, `acres`, `days`, `%`, with tabular figures.
- Keyboard path: field card -> Vole card -> scout/install -> confirm, focus returned to the card.
- Reduced motion: static wheel and instant meter update.
- The stale chip announces `Observation stale, 33 days old` politely.

## Player mental model and learnability

- **Prerequisites:** the student knows root crops and stored feed can be damaged and that two locations can carry different risk.
- **Likely misconception:** voles are a summer field problem. The peak is early spring and the model's pressure fades by summer, so the honest lesson is *prepare before the peak*, not *winter is the danger*.
- **First success:** scout a field, read the pressure against the notch, install baiting, and see the damage estimate fall.
- **Teaching order:** the year-round label and the actual curve, scouting and the age chip, the threshold, then habituation and rechecks.
- **Safe practice:** the first voles appear around the first root harvest; scouting charges only the standard fee (`registry/wildlife.ts:48`) and the damage cap bounds the lesson.

## Usability risks

- **Planning winter control the model does not reward** - prevention: the wheel and summary show the pressure arc with no winter shoulder; recovery: the storage desk covers stored-root quality separately.
- **Buying below break-even** - prevention: the install button states the verdict and needs an explicit override; recovery: remove the control.
- **Using a stale sighting** - prevention: the age chip and install warning; recovery: `Scout again`.
- **Reading `9 runs` as a count** - prevention: the observation line reports pressure and says `noisy estimate`; recovery: the threshold card compares like with like.

## Emotional experience and pacing

- **Before:** low-grade unease when a root crop comes off and the chip appears.
- **During:** a careful, quiet inspection and a small economic choice.
- **After:** quiet satisfaction when the estimate drops; honesty when the peak had already passed.
- **Peak and ending:** the first install that pays is the peak; the storage check is the ending. Keep it a slow pressure, not a jump scare.

## Juice and feedback moments

- **Control installed** (level 2): the bait station chip appears at the field and the pressure number eases; reduced motion: instant chip; sound: none.
- **Damage estimate changes** (level 1): the card amount updates with tabular figures; reduced motion: same; sound: none.
- **Early peak marker** (level 1): the wheel highlights the peak with a text line; reduced motion: static wheel; sound: none.

## Open questions

- Does a year-round band with a spring peak and a flat winter read as honest, or as a broken model?
- Is storage damage visible enough to make winter control feel urgent without a wildlife storage location?
- Should the habitat note link to mowing or a margin action before those exist in the engine?

## Acceptance criteria

- [ ] A student can scout and act on voles without reading JSON or a tool name.
- [ ] The actual seasonal curve and the early peak are visible, including the flat winter.
- [ ] The observation shows its age and cannot be silently used when stale.
- [ ] Damage is shown as an estimate with a share and the real cap.
- [ ] Controls show cost, efficacy, duration and habituation.
- [ ] Below-threshold purchases are discouraged.
- [ ] The four-control cap is enforced with a reason.
- [ ] A refusal changes nothing and appears in the journal.
- [ ] The result appears in the journal/inbox and is inspectable.

## Core dependencies (out of scope)

- Seasonal pressure, damage per animal-day, cap and threshold are engine calibration (`wildlife.ts:34-85, 150-157, 320-404`).
- Control values, habituation and persistence are engine and catalog data (`wildlife.ts:96-133`).
- Storage loss from wildlife is engine settlement; today stored-root quality is a storage-desk rule, not a wildlife effect.
- Raptor perches, trap lines and mowing as wildlife controls are catalog and engine additions; only rodent baiting targets voles today.
- Edges and habitat as a pressure driver would need a spatial model; the current pressure is seeded per field.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - pond/wildlife/beneficial cards
- **Still open** (this report's own Gaps):
  - **The "year-round" season is not real.** The vulnerable window is day 1-365 (`wildlife.ts:65-74, 488-499`), but pressure decays to zero beyond 120 days from the day-30 peak (`wildlife.ts:223-228`), so the model has no winter pressure to justify winter control. The UI must show the curve honestly or the prompt's winter lesson would be fiction. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No storage-edge location.** `scout_wildlife` and `install_wildlife_control` take only a field id (`registry/wildlife.ts:37-48, 128-134`); root storage is not a wildlife target. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No damage read.** The yield factor (`src/farmbench/engine/agronomy.ts:1693`) and the 18% cap (`wildlife.ts:150-157`) are never surfaced, and no per-crop share is computed in the UI. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No observation content.** `9 runs` is not a modelled quantity: observations are noisy per-species pressure values 0-1 (`wildlife.ts:233-271`), so the line must show pressure, not a run count. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **Controls are opaque and permanent.** The only vole control is `rodent_control` (`wildlife.ts:124-132`); no raptor perch, trap line, mowing effect or removal exists in the tool set. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **The habitat note would be unearned.** "Runs cluster along grass margins" is not modelled by the seeded per-field pressure (`wildlife.ts:203-231`), so it can only be labelled teaching copy, not evidence. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **Staleness is unprotected.** A stale sighting is silently replaced by hidden pressure for the payback decision (`wildlife.ts:699-703`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No vole suggestion or glossary term.** `suggestions.ts` has no wildlife branch (`src/_astro/src/game/suggestions.ts:291-305`); `glossary.ts` has no habituation, break-even or rodent term. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
