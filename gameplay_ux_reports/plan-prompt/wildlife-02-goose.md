# Goose pressure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/wildlife-02-goose.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the goose species card exists with its season window, break-even line and a control catalogue, and stale observations already disable install, but there is no flock badge, no season wheel, no pressure meter against the threshold, no damage estimate in money, no out-of-season flag on the install button, and no way to remove or inspect an installed deterrent.

## What the prompt asks for

- Goose pressure as seasonal and short-windowed, so the player prepares before the flock rather than after.
- Pressure against the break-even threshold before any control is bought.
- Damage visible on the crop, capped and honestly estimated.
- Controls bounded to four per field, temporary and subject to habituation.
- Observation hygiene: an old sighting is not a licence to act.
- A `Wildlife` chip with a goose silhouette and pressure band, a Goose detail card, suggestion cards, journal and inbox.
- A goose card with meter, threshold marker, season wheel and `flock` badge, observation line, threshold card, control list, damage card, season summary and empty state.
- An install button that states the deal, shows `2 of 4`, and flags out-of-season installs in words before the press.
- Accessibility: keyboard path, text plus icons, a textual season summary, units, reduced motion.
- An AI cockpit view of the observation, threshold, control and damage outcome.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wildlife chip with goose silhouette and band | partial | partial | no | One `Wildlife` chip with a maximum pressure across species, `stale` marker and no band word (`crop-plan.ts:324-340`; collapse `pest-plan.ts:1150-1192`); no icon |
| Goose card with season and pressure | partial | partial | no | Species card for all five species with name, In season/Off season badge, cap badge and a season summary sentence (`pest-desk.tsx:841-1008`; `pest-plan.ts:1104-1148`) |
| `flock` badge during the window | no | no | no | Only the generic `In season` badge (`pest-desk.tsx:851-853`); no flock marker |
| Season wheel with active window and peak | no | no | no | Text only: "Peak day 120, spread 90 days; vulnerable day 0-150" (`pest-plan.ts:1135`); the numbers are engine profile values (`wildlife.ts:45-53`) |
| Season summary explaining a peak/window mismatch | partial | partial | no | The summary sentence always prints both values (`pest-plan.ts:1135`); for geese the peak (120) sits inside the window (0-150), so there is no mismatch to explain and none should be invented |
| Pressure meter with threshold marker | no | no | no | Threshold is a sentence (`pest-desk.tsx:869-875`); no meter, no marker |
| Observation line with age chip and `Scout again` | partial | partial | no | Field, pressure, fresh/aging/stale, age, confidence (`pest-desk.tsx:1016-1074`); no bird count and no scout button on the line |
| Threshold card in words and ¢ | partial | partial | no | One paragraph plus a break-even money line (`pest-desk.tsx:868-890`; `pest-plan.ts:1092-1102`) |
| Control list with days left and habituation | partial | partial | no | Installed rows show two-state habituation and nothing else (`pest-desk.tsx:967-999`); the engine tracks efficacy decay per day (`wildlife.ts:274-293`) and the status tool returns it (`registry/wildlife.ts:252-275`) |
| Cap shown before install | partial | partial | no | Per-species badge (`pest-desk.tsx:854-860`) against a field cap (`wildlife.ts:139`, `687-691`); the install button itself shows no count |
| Out-of-season install flagged in words | partial | partial | no | The species card says `Off season` (`pest-desk.tsx:851-853`); the install button says nothing, and the engine does not refuse an out-of-season install (`wildlife.ts:669-713`) |
| Damage card in ¢ and share with the cap | partial | partial | no | Cap badge only (`pest-desk.tsx:796-801`); damage fields render only if a record publishes them (`827-836`); `fieldDamageFactor` from the status tool is unused (`registry/wildlife.ts:219`) |
| Below-threshold discouraged with override | partial | partial | no | Engine refusal by default (`wildlife.ts:710-713`) and a plain sentence (`language.ts:54-55`); the curated action has no override input (`action-catalog.ts:1083-1092`) |
| Stale observation blocks install | partial | partial | no | `allWildlifeStale` disables every install globally (`pest-desk.tsx:184-186`, `938-959`); the rule is 30 days (`wildlife.ts:144-150`) |
| Empty state | partial | partial | no | "No wildlife observation on any field" (`pest-desk.tsx:1019-1022`); no "scout near water" copy |
| Result in journal/inbox, rejections change nothing | partial | partial | no | Engine returns the unchanged state on refusal (`wildlife.ts:669-713`); receipt is generic (`action-dialog.tsx:883-981`) |
| AI view of season and threshold decision | no | no | partial | `scout_wildlife` maps to pest by prefix (`decision-trace.ts:61`); `install_wildlife_control` maps to `other` (`92-102`); counts and errors only (`173-248`) |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- The short window is invisible as a deadline. Geese are vulnerable from day 0 to 150 with a peak at 120 (`wildlife.ts:45-53`), and the session day is available (`pest-desk.tsx:177-180`), yet nothing says `38 days left in the flock window` and nothing marks the flock.
- There is no `flock` badge and no season wheel; the card reduces the whole season to one sentence (`pest-plan.ts:1135`).
- The out-of-season risk is a badge on the card, not on the button. The engine does not refuse an out-of-season install (`wildlife.ts:669-713`), so this must be an honest warning in words, not a fake gate.
- The prompt's example control `Air cannon` does not exist. The goose-targeting catalogue is bird netting (3,400¢/ac, 70%, 120 days) and repellent (900¢/ac, 38%, 30 days, habituation 0.009/day) (`wildlife.ts:96-135`), so the picker must show those names and never invent one.
- No pressure meter or threshold marker; the break-even value never becomes a visual line, so "above the line" is a reading exercise (`pest-desk.tsx:869-875`).
- The damage estimate is not shown. The engine caps damage at 18% (`wildlife.ts:154`) and computes a field factor (`506-532`), and the status tool returns it (`registry/wildlife.ts:219`), but the desk shows only a cap badge (`pest-desk.tsx:796-801`).
- Installed deterrents report no efficacy, days left or habituation (`pest-desk.tsx:1000-1004`) although the engine decays efficacy with habituation per day (`wildlife.ts:274-293`).
- `Remove` is disabled (`pest-desk.tsx:988-995`), so a deterrent bought after the flock moved on cannot be recovered.
- The install button is enabled by any fresh field observation and prefills the first scouted field, not the goose card's field (`pest-desk.tsx:183-200`).
- The cap badge is per species while the engine cap is per field (`pest-desk.tsx:854-860`; `wildlife.ts:687-691`), so it can understate the count.
- The override for a below-threshold purchase is not exposed on the curated action (`action-catalog.ts:1083-1092`), although `advisoryOnly` exists in the tool schema (`registry/wildlife.ts:139-147`).
- The only wildlife suggestion is for stale scouting (`suggestions.ts:265-278`); nothing warns that the flock season is opening or that an install would be out of season.

## Proposed UX

- **Flock strip (Pest desk header during the window):** `Geese in season · peak day 120 · 38 days left` with a small goose glyph, so the short window is felt as a clock.
- **Goose card (collapsed to one line per field):**
  - Header: glyph, `Geese`, `flock` badge during the window, `Off season` otherwise.
  - Pressure meter with the number and a threshold marker; the marker is labelled with the break-even pressure and the money it represents.
  - Season ring: the active band 0-150, the peak marker at 120, and a text summary under it; no invented mismatch.
  - Observation line: `Scouted day 22 - 14 birds, pressure 0.71` with an age chip and `Scout again`.
  - Threshold card: "Controls pay while pressure is above 0.28. Below it, the damage avoided is less than the control cost."
  - Control list: type, cost, efficacy, days left, habituation (`fresh` / `familiar` / `ignored`), `Remove`.
  - Damage card: estimated loss in ¢ and share of crop value, with the engine cap stated.
- **Install row:** control picker with cost, efficacy and duration per row, the running field count (`2 of 4`), and the deal on the button (`Bird netting on the seedling field - 3,400¢/ac - about 70% efficacy - 120 days`). Out of season the same line adds `geese are not active` before the press; below break-even the button states the verdict and reveals `Install anyway`.
- **Receipt:** control, field, cost, efficacy and days, with `Install another` or `Done`.
- **Empty state:** "No geese recorded. Scout near water to start a log."
- **Primary flow:** flock strip -> scout -> threshold marker -> control -> install -> receipt -> watch the damage estimate update next day.

## Data and server needs

- Project per-species observations and the goose window into the field observation; today the chip collapses to one pressure (`pest-plan.ts:1150-1192`; `wildlife.ts:594-640`).
- Publish the days left in the window from `vulnerableToDay` and the session day (`wildlife.ts:45-53`) so the strip is engine-derived, not UI arithmetic.
- Publish `fieldDamageFactor`, per-control recommendations and net benefit from `get_wildlife_status` (`registry/wildlife.ts:219-250`) and the cap (`wildlife.ts:154-161`).
- Publish installed control efficacy, expiry and habituation from `controlEfficacy` (`wildlife.ts:274-293`).
- Expose `advisoryOnly` as the labelled override (`registry/wildlife.ts:139-147`), and keep the out-of-season case a warning unless the engine adds a gate.
- Add a control-removal tool so `Remove` can be truthful (`pest-desk.tsx:988-995`).
- Return the install's economic verdict, efficacy and days in completion details so the receipt is settled (`wildlife.ts:753-776`).
- Map `install_wildlife_control` to a wildlife domain in the decision trace (`decision-trace.ts:92-102`).

## Accessibility

- Keyboard path: flock strip -> goose card -> scout -> control row -> install -> confirm; the generic wizard has no Escape handler or focus return (`game-flows.tsx:252-330`).
- Season and pressure use text plus icons; the ring has a text summary.
- Units on amounts (¢, acres, days); tabular figures.
- Reduced motion: static ring and instant updates.
- At 360 px the card and ring stack in one column with no horizontal overflow; control rows and Install keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student can scout and read a pressure band, and knows a flock is seasonal.
- **Likely misconception:** geese are a fall problem. The window hits young crops in the early season, and a deterrent bought after the flock moves on is wasted.
- **First success:** read the season ring, scout near the pond, and install one deterrent above break-even before the peak.
- **Teaching order:** the flock strip and ring, scouting, the threshold marker, control duration and habituation, then the damage cap.
- **Safe practice:** the first geese appear on one seedling field with a small flock, and scouting is the only cost before any spend.

## Usability risks

- **Buying a deterrent out of season** - prevention: the `flock` badge and the `geese are not active` line above the button; recovery: the control list shows days left so a wasted buy is visible and removable.
- **Using a stale count** - prevention: the 30-day expiry disables install per field; recovery: `Scout again`.
- **Hitting the four-control cap** - prevention: the field-level count on the install row; recovery: `Remove one`.
- **Trusting the ring alone** - prevention: the text summary states the same numbers; recovery: both markers stay on the ring.
- **Reading a missing pressure as zero** - prevention: `not published` is printed and the chip stays amber; recovery: scout again.

## Emotional experience and pacing

- **Before:** anticipation as the flock season opens.
- **During:** urgency while the flock is on the seedling field.
- **After:** relief when the field comes back after they move on.
- **Peak and ending:** the flock badge appearing is the peak; the post-season damage review is the ending. Remove panic from the short window.

## Juice and feedback moments

- **Flock badge appears** (level 2): the goose chip gains the flock marker and the season band lights; reduced motion: static badge; sound: distant honks, opt-in.
- **Deterrent installed** (level 2): the control appears beside the field and the pressure needle settles; reduced motion: instant chip; sound: none.
- **Damage estimate updates** (level 1): the damage card number changes with a plain share of crop value; reduced motion: same; sound: none.

## Open questions

- Is the window short enough to feel urgent and long enough to act in?
- Does the mismatch between peak and active window ever confuse students, or does the summary sentence resolve it?
- Do noisy deterrents deserve a distinct sound identity, or is that noise for a farming game?

## Acceptance criteria

- [ ] A student can scout and decide on a control without reading JSON or a tool name.
- [ ] The goose season and pressure are visible before the window.
- [ ] Damage is a crop effect in money and share, not only a note.
- [ ] Controls show cost, efficacy, duration and habituation before purchase.
- [ ] Below-threshold purchases are discouraged with a labelled override.
- [ ] The cap and stale-observation rules are enforced with field-level reasons.
- [ ] The result appears in the journal/inbox and a rejection changes nothing.
- [ ] Species, field and control are labelled by name, never a bare id or silhouette.
- [ ] The install ends on a receipt with cost, efficacy and days; the deal line and break-even verdict sit on the button.
- [ ] An out-of-season install is flagged in words before the press; a test names the flag.
- [ ] The damage estimate is labelled an estimate with its cap; a test names the label.
- [ ] At 360 px the goose card has no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Seasonal pressure, damage per animal-day, the cap and threshold are engine calibration (`wildlife.ts:45-53`, `152-161`, `322-408`).
- Control catalogue values, habituation and duration are engine and catalog data (`wildlife.ts:96-135`).
- The active-days window and peak are profile values; the UI renders both (`wildlife.ts:45-53`).
- Crop damage reaching the lot is engine settlement (`wildlife.ts:506-532`).
