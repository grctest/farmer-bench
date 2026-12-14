# Rabbit pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-05-rabbit.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - rabbit pressure can be scouted and repellent bought through generic tools, but there is no rabbit card, no spring-window framing, no edge model, no rabbit fence and no damage read, so most of the prompt's flow has no surface.

## What the prompt asks for

- Make rabbit pressure a short spring window the player can prepare for.
- Show damage on the crop or lot quality, capped and estimated.
- Keep control economic: threshold first, then cost, then habituation.
- Bound controls to four per field and expire observations after 30 days.
- Teach that habitat edges drive pressure, so mowing and fencing decisions matter.
- Provide a Rabbit card, browse note, observation line, threshold card, control list, damage card and empty state.
- Show cost, efficacy, duration and verdict before an install; never hide the cap, the edge effect or the crop affected.
- Refuse out-of-season, stale, capped, unaffordable, habituated and duplicate installs with nothing spent.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rabbit chip and silhouette on the field card | no | no | no | No wildlife chip exists (`src/_astro/src/components/game/selected-entity.tsx:13-30`); the `RBT` glyph in `farm-board.tsx:48-77` is a herd species badge, not wildlife |
| Rabbit detail card | partial | partial | no | Rabbit records can only appear in the Pest desk's generic Wildlife controls card (`src/_astro/src/components/game/pest-desk.tsx:625-670`) |
| Spring active band and peak on a season wheel | no | no | no | The profile is data only (`src/farmbench/engine/wildlife.ts:75-84`); no wheel, band or text summary exists in the UI |
| Browse note with edge highlight | no | no | no | Pressure is seeded per field (`wildlife.ts:203-231`); no edge or hedgerow concept exists on the map or in the model |
| Observation line with age chip and `Scout again` | partial | partial | no | Age, stale and confidence are computed (`wildlife.ts:588-630`) and projected per field (`src/farmbench/engine/observe.ts:3478-3513`) but never rendered; scouting is a generic tool (`src/farmbench/tools/registry/wildlife.ts:27-110`) |
| Threshold card in words and cents | partial | partial | no | `get_wildlife_status` returns threshold and net benefit (`registry/wildlife.ts:207-232`); the desk prints raw scalar fields |
| Control list with cost, efficacy, days left, habituation, `Remove` | partial | partial | no | Fields display when records carry them (`pest-desk.tsx:636-666`); persisted controls store id and day only (`wildlife.ts:717-722`); no remove tool is registered |
| Damage card in cents and share with the cap | partial | partial | no | Only record-reported damage displays (`pest-desk.tsx:655-664`); the cap is 18% of a flat provisional crop value (`wildlife.ts:150-157`), not the prompt's 40% |
| Four-control cap shown and enforced | partial | partial | no | Engine caps at four (`wildlife.ts:139, 689-691`); the badge needs a reported cap (`src/_astro/src/game/pest-plan.ts:533-539, 574-580`) that installed records do not carry |
| Install preview and below-threshold override | partial | partial | no | Payback is enforced by default (`registry/wildlife.ts:112-160`; `wildlife.ts:699-713`); the form is a text `control_id` (`src/_astro/src/game/action-catalog.ts:1136-1150`) and the override is expert JSON (`registry/wildlife.ts:121-127`) |
| Stale observation labelled and unusable | partial | partial | no | Staleness is computed (`wildlife.ts:588-630`); install silently uses hidden pressure when the sighting is stale (`wildlife.ts:699-703`) |
| Warnings: window open, rising pressure, cap, habituated | partial | partial | no | Alerts cover pressure >= 0.3 and complaint risk (`wildlife.ts:834-886`); no window, cap or habituation alert exists |
| Refusals explained with a next action | partial | partial | no | Wildlife codes have no `CODE_TEXT` sentence (`src/_astro/src/game/language.ts:3-30`); the outcome banner explains generically (`outcome-banner.tsx:173-238`) |
| AI cockpit view of scouting and threshold respect | no | no | partial | The AI screen is a job log and timeline (`src/_astro/src/islands/AIScreen.tsx`), with no wildlife decision summary |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No rabbit control exists beyond repellent.** `repellent` is the only profile whose targets include rabbit (`wildlife.ts:115-123`); the deer fence targets deer alone (`wildlife.ts:97-105`), and no rabbit fence, trap line or edge mowing is in the catalog. The prompt's central "fence the edge" decision cannot be made.
- **The edge model is absent.** Rabbit pressure is a seeded per-field value (`wildlife.ts:203-231`), so a browse note saying damage clusters at hedgerows would be invented copy. The map has no hedgerow, margin or edge layer.
- **The window is shown nowhere.** The damage window is day 1-90 in run-day terms, roughly March to May, while the pressure curve runs to about day 170 (`wildlife.ts:223-228, 488-499`); a June sighting shows pressure with no damage left, and nothing explains that.
- **No damage read.** The yield factor (`src/farmbench/engine/agronomy.ts:1693`) and the cap are not surfaced, and the affected crop is not named on any rabbit surface.
- **Repellent habituates fast and invisibly.** Efficacy is 0.38 with 0.009/day habituation (`wildlife.ts:122-123`), so it is nearly gone after a month; the UI shows only a `habituated` badge if a record happens to carry it (`pest-desk.tsx:652-654`).
- **No removal path.** Only `install_wildlife_control` exists (`registry/wildlife.ts:27-266`).
- **Staleness is unprotected.** The install payback check falls back to hidden pressure (`wildlife.ts:699-703`).
- **No rabbit suggestion or glossary anchor.** `suggestions.ts` has no wildlife branch (`src/_astro/src/game/suggestions.ts:291-305`); `glossary.ts` has no habituation or break-even term.

## Proposed UX

- **`Wildlife` chip** on the field tile and card: a rabbit silhouette, the band word (`quiet`, `watching`, `heavy`) and a `stale` dot. It opens the Rabbit card.
- **Rabbit card** in the Office Wildlife group:
  - Header: silhouette, `Rabbits`, `Pressure band: watching`, and `Peak day 60 · damage window day 1-90`.
  - **Pressure meter** with the threshold notch and `Repellent pays while rabbit pressure is above 0.19`.
  - **Season wheel**: a year ring with the March-May damage band shaded, the pressure arc extending into summer, the peak marker, and `Pressure can outlast the damage window - later sightings mean less loss`.
  - **Browse note**, labelled as a tip until an edge model exists: `Tip: rabbits browse row edges first; walk the margin when you scout.`
  - **Observation line**: `Scouted day 58 - rabbit pressure 0.48` with `fresh`, `aging`, `stale (31 days)` and `Scout again - 80¢`.
  - **Threshold card**: `Below 0.19 the saved loss is less than the repellent cost.`
  - **Control list**: Type | Cost | Efficacy | Days left | Habituation | Remove, with `1 of 4`.
  - **Damage card**: `Estimated loss 4,300¢ (1.0% of crop value) · estimate, capped at 18%`.
- **Install flow:** `Repellent · $9/ac · 38% · 30 d · fading`; below break-even, `Below break-even - install anyway` with an explicit checkbox that journals the override.
- **Primary flow:** chip -> card -> scout -> compare pressure and notch -> install or close -> efficacy steps down as habituation accrues -> recheck in two weeks.
- **Empty state:** `No rabbits recorded. Scout a field to start a log.`

## Data and server needs

- Render `field.wildlifeObservation` with age, confidence and stale state (`observe.ts:3478-3513`; `wildlife.ts:588-630`).
- Add derived control fields (`efficacy`, `daysLeft`, `habituationPct`) to the record projection (`wildlife.ts:717-722`).
- Project the species profile and control catalogue to the UI (`wildlife.ts:34-85, 96-133`); the catalogue is already in `desks.ecology.wildlife` but unread by the client (`src/_elysia/app/src/sessions/observation.ts:646-651`).
- Project a per-species damage estimate and share with the cap (`wildlife.ts:502-532`) and name the affected crop.
- Expose observation `values` as scalars in `collectEntityRecords` or a typed wildlife desk slice (`src/_elysia/app/src/sessions/records.ts:151-171, 178-226`).
- Add a `remove_wildlife_control` path and `CODE_TEXT` sentences for the wildlife refusal codes (`language.ts:3-30`).
- Emit window-closed, stale, cap and habituated alerts (`wildlife.ts:834-886`).

## Accessibility

- Species and bands use silhouette + word + number, never colour alone.
- The wheel has a text summary and a table of band, peak and pressure days.
- The control list is a real table with headers; the habituation label is text.
- Units on every amount: `¢`, `acres`, `days`, `%`; tabular figures.
- Keyboard path: field card -> Rabbit card -> scout/install -> confirm, with focus returned.
- Reduced motion: static wheel, instant meter.
- The stale chip announces `Observation stale, 31 days old` politely.

## Player mental model and learnability

- **Prerequisites:** the student can scout a field and read a pressure band.
- **Likely misconception:** rabbits damage the whole field evenly. The engine is field-level, so the honest lesson today is that the estimate is whole-field and the edge story waits for an edge model.
- **First success:** scout the field in the spring band, see pressure above the notch, and install repellent that lowers the damage estimate.
- **Teaching order:** the spring window on the wheel, scouting and the age chip, the threshold, repellent and its fast habituation, then rechecks.
- **Safe practice:** the first rabbits appear after the first seedling planting; scouting charges only the standard fee (`registry/wildlife.ts:48`) and the damage cap bounds the lesson.

## Usability risks

- **Fencing after the window opens** - prevention: the wheel shows the band and days left, and the summary says `late` when install happens after day 90; recovery: the control still cuts what damage remains.
- **Browsing the wrong area** - prevention: the tip says edges first and the observation names the field; recovery: the field-level estimate is the same wherever the sighting was, so the UI must not imply otherwise.
- **Using a stale count** - prevention: the age chip marks 30 days and the install warning names it; recovery: `Scout again`.
- **Trusting repellent as durable** - prevention: the control row shows efficacy falling with habituation; recovery: replace or remove it.

## Emotional experience and pacing

- **Before:** noticing chewed rows early and a chip on the field.
- **During:** a quick, low-cost edge decision with a short window.
- **After:** satisfaction when the rows recover; mild annoyance when habituation eats the repellent.
- **Peak and ending:** the first browse-free week is the peak; the season summary is the ending. Remove the feeling that the hedgerow is a lost cause.

## Juice and feedback moments

- **Repellent applied** (level 2): the control chip appears on the field and the damage estimate drops; reduced motion: instant chip; sound: none.
- **Browse found** (level 1): the field chip shows the pressure word with the observation note; reduced motion: same; sound: none.
- **Habituation step** (level 1): the efficacy number falls and the label reads `fading`; reduced motion: same; sound: none.

## Open questions

- Is the edge story worth teaching before the engine has an edge model, or does it erode trust when the estimate is uniform?
- Is rabbit pressure distinct enough from deer pressure for a player to tell the two cards apart?
- Should mowing a margin be offered as habitat control when no mowing effect exists in the wildlife model?

## Acceptance criteria

- [ ] A student can scout and control rabbits without reading JSON or a tool name.
- [ ] The spring band and peak are visible, and the pressure beyond the band is explained.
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
- Crop and lot damage settlement are engine rules; today the effect is a yield factor with an 18% cap.
- A rabbit fence, trap line and edge/habitat pressure model are catalog and engine additions; only repellent targets rabbits today.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - pond/wildlife/beneficial cards
- **Still open** (this report's own Gaps):
  - **No rabbit control exists beyond repellent.** `repellent` is the only profile whose targets include rabbit (`wildlife.ts:115-123`); the deer fence targets deer alone (`wildlife.ts:97-105`), and no rabbit fence, trap line or edge mowing is in the catalog. The prompt's central "fence the edge" decision cannot be made. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **The edge model is absent.** Rabbit pressure is a seeded per-field value (`wildlife.ts:203-231`), so a browse note saying damage clusters at hedgerows would be invented copy. The map has no hedgerow, margin or edge layer. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **The window is shown nowhere.** The damage window is day 1-90 in run-day terms, roughly March to May, while the pressure curve runs to about day 170 (`wildlife.ts:223-228, 488-499`); a June sighting shows pressure with no damage left, and nothing explains that. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No damage read.** The yield factor (`src/farmbench/engine/agronomy.ts:1693`) and the cap are not surfaced, and the affected crop is not named on any rabbit surface. - still open
  - **Repellent habituates fast and invisibly.** Efficacy is 0.38 with 0.009/day habituation (`wildlife.ts:122-123`), so it is nearly gone after a month; the UI shows only a `habituated` badge if a record happens to carry it (`pest-desk.tsx:652-654`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No removal path.** Only `install_wildlife_control` exists (`registry/wildlife.ts:27-266`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **Staleness is unprotected.** The install payback check falls back to hidden pressure (`wildlife.ts:699-703`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - **No rabbit suggestion or glossary anchor.** `suggestions.ts` has no wildlife branch (`src/_astro/src/game/suggestions.ts:291-305`); `glossary.ts` has no habituation or break-even term. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
