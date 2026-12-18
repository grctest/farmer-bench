# Goose pressure - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/wildlife-02-goose.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the Goose species card still exists with its season sentence, `In season` badge, break-even pressure, cheapest-control money line and bird-netting/repellent rows, and stale observations still disable install, but no gap from the previous report is closed: there is no flock badge, no season wheel or days-left clock, no pressure meter against the threshold, no damage estimate in money, no out-of-season flag on the Install button, and no way to inspect or remove an installed deterrent. This run adds: the goose pressure band is positive on days 31-209 while the vulnerable window ends at day 150, so pressure can exist for 59 days when the card says `Off season` (`wildlife.ts:43-52`, `202-229`, `486-498`; `pest-plan.ts:1130-1134`); the goose crop list names `wheat`, not the game's `winter_wheat` (`wildlife.ts:46`; `catalog/schemas.ts:44-62`); the season badge ignores the planted-stand gate (`pest-plan.ts:1130-1134`; `wildlife.ts:486-498`); `Install`/`Remove` are 28 px with hover-only reasons (`pest-desk.tsx:947-968`, `997-1004`; `button.tsx:21-26`); and the prompt's UX spec is expected-fail in 11 of its 12 cases (`ux_playwright/specs/plan-prompt/wildlife-02-goose.e2e.ts:76-263`).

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
| Wildlife chip with goose silhouette and band | partial | partial | no | One `Wildlife` chip with the farm-max pressure, `stale` marker and no band word (`crop-plan.ts:350-364`; collapse `wildlife.ts:551-566`, `586-622`); no icon and no interaction (`crop-desk.tsx:192-218`) |
| Goose card with season and pressure | partial | partial | no | Species card for all five species with name, `In season`/`Off season` badge, cap badge and season sentence (`pest-desk.tsx:845-1017`; `pest-plan.ts:1112-1151`) |
| `flock` badge during the window | no | no | no | Only the generic `In season` badge (`pest-desk.tsx:855-857`); no flock marker |
| Season wheel with active window and peak | no | no | no | Text only: `Peak day 120, spread 90 days; vulnerable day 0-150` (`pest-plan.ts:1138`); the only year strip is the perennial desk's (`perennial-desk.tsx:480`) |
| Season summary explaining a peak/window disagreement | partial | partial | no | The sentence always prints peak, spread and window (`pest-plan.ts:1138`), but it never explains that the pressure band and the damage window can disagree; for geese the peak sits inside the window, so no `peak outside window` note should be invented |
| Pressure meter with threshold marker | no | no | no | Threshold is a sentence (`pest-desk.tsx:872-879`); no meter, no marker |
| Observation line with age chip and `Scout again` | partial | partial | no | Field, pressure, fresh/aging/stale, age and confidence (`pest-desk.tsx:1022-1085`); no bird count and no scout button on the line (stale suggestion only, `suggestions.ts:268-281`) |
| Threshold card in words and ¢ | partial | partial | no | One paragraph plus a cheapest-control money line (`pest-desk.tsx:872-894`; `pest-plan.ts:1100-1105`) |
| Control list with days left and habituation | partial | partial | no | Installed rows show two-state habituation only (`pest-desk.tsx:976-1008`); the engine tracks efficacy decay per day (`wildlife.ts:272-291`) and the status tool returns it (`registry/wildlife.ts:269`), but the record carries no expiry (`field-state.ts:341-346`) |
| Cap shown before install | partial | partial | no | Per-species badge (`pest-desk.tsx:858-864`; `pest-plan.ts:1117-1142`) against a field cap (`wildlife.ts:681-683`); the install button shows no count |
| Out-of-season install flagged in words | partial | partial | no | The species card says `Off season` (`pest-desk.tsx:855-857`); the install button says nothing (`941-970`), and the engine does not refuse an out-of-season install (`wildlife.ts:661-765`) |
| Damage card in ¢ and share with the cap | partial | partial | no | Cap badge only (`pest-desk.tsx:800-804`); damage fields render only if a record publishes them (`831-840`); `fieldDamageFactor` is unused (`registry/wildlife.ts:219`) |
| Below-threshold discouraged with override | partial | partial | no | Engine refusal by default (`wildlife.ts:703-705`; `registry/wildlife.ts:160`) and a sentence that now names the override (`language.ts:59-60`); the curated action has no override input (`action-catalog.ts:1086-1096`) |
| Stale observation blocks install | partial | partial | no | `allWildlifeStale` disables every install globally (`pest-desk.tsx:185-186`, `950-954`); the 30-day rule is engine-side (`wildlife.ts:142-146`) and stale fields still read hidden pressure (`wildlife.ts:691-702`) |
| Empty state | partial | partial | no | `No wildlife observation on any field. Scout to start a season log.` (`pest-desk.tsx:1028-1031`); no `scout near water` copy |
| Result in journal/inbox, rejections change nothing | partial | partial | no | Engine returns the unchanged state on refusal (`wildlife.ts:669-673`, `678-683`, `703-705`); the receipt is the shared money-line stage (`action-dialog.tsx:1043-1134`); journal details are generic (`journal-panel.tsx:403-428`) |
| AI view of season and threshold decision | no | no | partial | `scout_wildlife` maps to `pest` by the `scout_` prefix (`decision-trace.ts:63`); `install_wildlife_control` and `get_wildlife_status` map to `other` (`94-103`); only counts and error codes render (`decision-trace-panel.tsx:293-346`, `348-419`) |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

Fixed since the previous report: none. Every item below was re-checked against the current code.

- **The short window is invisible as a deadline** - geese are vulnerable day 0-150 with peak 120 (`wildlife.ts:43-52`), the session day is available (`pest-desk.tsx:181`), yet nothing says `38 days left in the flock window` and nothing marks the flock.
- **No `flock` badge and no season wheel** - the card reduces the season to one sentence (`pest-plan.ts:1138`).
- **The out-of-season risk is a card badge, not a button line** - the engine does not refuse an out-of-season install (`wildlife.ts:661-765`), so this must be an honest warning in words, not a fake gate.
- **The prompt's example control `Air cannon` does not exist** - the goose-targeting catalogue is bird netting (`3,400¢/ac`, 70%, 120 days) and repellent (`900¢/ac`, 38%, 30 days, habituation 0.009/day) (`wildlife.ts:104-121`); the picker must show those names and never invent one.
- **No pressure meter or threshold marker** - `above the line` is a reading exercise (`pest-desk.tsx:872-879`).
- **The damage estimate is not shown** - the engine caps damage at 18% (`wildlife.ts:152`) and computes a field factor (`504-530`), and the status tool returns it (`registry/wildlife.ts:219`), but the desk shows only a cap badge (`pest-desk.tsx:800-804`).
- **Installed deterrents report no efficacy, days left or habituation** (`pest-desk.tsx:976-1013`) although `controlEfficacy` decays them with habituation per day (`wildlife.ts:272-291`).
- **`Remove` is disabled** (`pest-desk.tsx:997-1004`), so a deterrent bought after the flock moved on cannot be recovered.
- **The install button is enabled by any fresh field observation and prefills the first scouted field**, not the goose card's field (`pest-desk.tsx:184`, `190-205`); with no chips at all it is also enabled because `allWildlifeStale` is false (`185-186`, `950-954`).
- **The cap badge is per species while the engine cap is per field** (`pest-plan.ts:1117-1142`; `wildlife.ts:681-683`), so it can understate the count; the disabled title attributes the farm-wide count to `this field` (`pest-desk.tsx:958-959`).
- **The override is not exposed on the curated action** (`action-catalog.ts:1086-1096`), although `advisoryOnly` exists in the tool schema (`registry/wildlife.ts:140-146`) and the refusal copy promises it (`language.ts:59-60`).
- **The only wildlife suggestion is stale scouting** (`suggestions.ts:268-281`); nothing warns that the flock season is opening or that an install would be out of season.
- **(new) The pressure band outlives the damage window by 59 days** - with peak 120 and spread 90 the seeded pressure is positive on days 31-209 (`wildlife.ts:221-226`) while damage is gated to day 0-150 (`wildlife.ts:486-498`); the card's `Off season` (day 151-209) can therefore sit beside a non-zero scouted pressure.
- **(new) The season badge ignores the planted-stand gate** - `inSeason` reads only the day window (`pest-plan.ts:1130-1134`, `1138`) while damage also needs a planted stand (`wildlife.ts:486-498`).
- **(new) The goose crop list uses a non-existent crop id** - `'wheat'` (`wildlife.ts:46`) versus the canonical `winter_wheat` (`catalog/schemas.ts:44-62`); the card prints it as a goose crop (`pest-desk.tsx:878`).
- **(new) Disabled reasons are hover-only and both buttons miss the 44 px target** - `Install` and `Remove` are `size="sm"` (`pest-desk.tsx:947-950`, `997-1000`), which is `h-7` = 28 px (`button.tsx:21-26`), with cap/stale reasons in `title` (`pest-desk.tsx:955-962`).
- **(new) The prompt's UX spec documents failure rather than success** - 11 of the 12 prompt-specific Playwright cases are `test.fail(true, ...)` (`ux_playwright/specs/plan-prompt/wildlife-02-goose.e2e.ts:76-263`).

## Proposed UX

- **Flock strip (Pest desk header during the window):** `Geese in season · peak day 120 · 38 days left` with a small goose glyph, so the short window is felt as a clock.
- **Goose card (collapsed to one line per field):**
  - Header: glyph, `Geese`, `flock` badge during the window, `Off season` otherwise.
  - Pressure meter with the number and a threshold marker; the marker is labelled with the break-even pressure and the money it represents.
  - Season ring: the active band 0-150, the peak marker at 120, and a text summary under it; if the pressure envelope runs past the band, say so rather than hiding it.
  - Observation line: `Scouted day 22 - 14 birds, pressure 0.71` with an age chip and `Scout again`.
  - Threshold card: `Controls pay while pressure is above 0.28. Below it, the damage avoided is less than the control cost.` and name the control the line is priced on.
  - Control list: type, cost, efficacy, days left, habituation (`fresh` / `familiar` / `ignored`), `Remove`.
  - Damage card: estimated loss in ¢ and share of crop value, with the engine cap stated.
- **Install row:** control picker with cost, efficacy and duration per row, the running field count (`2 of 4`), and the deal on the button (`Bird netting on the seedling field - 3,400¢/ac - about 70% efficacy - 120 days`). Out of season the same line adds `geese are not active` before the press; below break-even the button states the verdict and reveals `Install anyway`.
- **Receipt:** control, field, cost, efficacy and days, with `Install another` or `Done`.
- **Empty state:** `No geese recorded. Scout near water to start a log.`
- **Primary flow:** flock strip -> scout -> threshold marker -> control -> install -> receipt -> watch the damage estimate update next day.

## Data and server needs

- Project per-species observations and the goose window into the field observation; today the chip collapses to one pressure (`observe-alerts.ts:3958-3968`; `pest-plan.ts:1167-1194`; `wildlife.ts:232-269`).
- Publish the days left in the window from `vulnerableToDay` and the session day (`wildlife.ts:43-52`) so the strip is engine-derived, not UI arithmetic.
- Publish `fieldDamageFactor`, per-control recommendations and net benefit from `get_wildlife_status` (`registry/wildlife.ts:219`, `226-251`) and the cap (`wildlife.ts:152`; `observe.ts:652-654`).
- Publish installed control efficacy, expiry and habituation from `controlEfficacy` (`wildlife.ts:272-291`).
- Expose `advisoryOnly` as the labelled override (`registry/wildlife.ts:140-146`), and keep the out-of-season case a warning unless the engine adds a gate.
- Add a control-removal tool so `Remove` can be truthful (`pest-desk.tsx:997-1004`).
- Return the install's economic verdict, efficacy and days in completion details so the receipt is settled (`wildlife.ts:748-763`).
- Map `install_wildlife_control` to a wildlife domain in the decision trace (`decision-trace.ts:63`, `94-103`).
- Align the goose crop list with canonical crop ids (`wildlife.ts:46`; `catalog/schemas.ts:44-62`).

## Accessibility

- Keyboard path: flock strip -> goose card -> scout -> control row -> install -> confirm. The action dialog has Escape with a discard guard (`action-dialog.tsx:262-271`) and focus restore through the trap (`use-focus-trap.ts:7-59`); the shared guided-flow frame has neither (`game-flows.tsx:260-322`).
- Season and pressure use text plus icons; the ring has a text summary - currently there is no ring and no icon (`crop-plan.ts:350-364`; `pest-plan.ts:1138`).
- Units on amounts (¢, acres, days); the control table is a native table with a caption (`pest-desk.tsx:895-916`).
- Reduced motion: no wildlife animation exists, so updates are already instant.
- 44 px targets: `Install` and `Remove` are 28 px (`pest-desk.tsx:947-950`, `997-1000`; `button.tsx:21-26`).
- 360 px and axe: not verified this run; the spec calls `noOverflow360` and `axeClean` inside an expected-fail case (`ux_playwright/specs/plan-prompt/wildlife-02-goose.e2e.ts:250-263`).

## Player mental model and learnability

- **Prerequisites:** the student can scout and read a pressure band, and knows a flock is seasonal.
- **Likely misconception:** geese are a fall problem. The window hits young crops in the early season, and a deterrent bought after the flock moves on is wasted.
- **First success:** read the season ring, scout near the pond, and install one deterrent above break-even before the peak.
- **Teaching order:** the flock strip and ring, scouting, the threshold marker, control duration and habituation, then the damage cap.
- **Safe practice:** the first geese appear on one seedling field with a small flock, and scouting is the only cost before any spend.

## Usability risks

- **Buying a deterrent out of season** - prevention: the `flock` badge and the `geese are not active` line above the button; recovery: the control list shows days left so a wasted buy is visible and removable. Today neither the line nor the days exist (`pest-desk.tsx:941-970`, `976-1008`).
- **Using a stale count** - prevention: the 30-day expiry disables install per field; recovery: `Scout again`. Today the gate is farm-wide and the reason is a title (`pest-desk.tsx:950-962`).
- **Hitting the four-control cap** - prevention: the field-level count on the install row; recovery: `Remove one`. Today the count is per species and Remove is disabled (`pest-plan.ts:1117-1142`; `pest-desk.tsx:997-1004`).
- **Trusting the ring alone** - prevention: the text summary states the same numbers; recovery: both markers stay on the ring. There is no ring yet.
- **Reading a missing pressure as zero** - prevention: `not published` is printed and the chip stays amber; recovery: scout again (`pest-desk.tsx:1041-1045`).
- **(new) Reading `Off season` as `no geese`** - prevention: the pressure envelope is wider than the damage window, so the card should say what the number means outside it; recovery: the observation day and the band.

## Emotional experience and pacing

- **Before:** anticipation as the flock season opens.
- **During:** urgency while the flock is on the seedling field.
- **After:** relief when the field comes back after they move on.
- **Peak and ending:** the flock badge appearing is the peak; the post-season damage review is the ending. Remove panic from the short window.

## Juice and feedback moments

- **Flock badge appears** (level 2): the goose chip gains the flock marker and the season band lights; reduced motion: static badge; sound: distant honks, opt-in. Not implemented.
- **Deterrent installed** (level 2): the control appears beside the field and the pressure needle settles; reduced motion: instant chip; sound: none. Not implemented - the installed row is text (`pest-desk.tsx:976-1008`).
- **Damage estimate updates** (level 1): the damage card number changes with a plain share of crop value; reduced motion: same; sound: none. Not implemented - there is no damage card (`pest-desk.tsx:800-804`).

## Open questions

- Is the window short enough to feel urgent and long enough to act in?
- Does the mismatch between the pressure band and the damage window confuse students, or does a summary sentence resolve it?
- Do noisy deterrents deserve a distinct sound identity, or is that noise for a farming game?
- Should `In season` be shown when no stand is planted?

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

- Seasonal pressure, damage per animal-day, the cap and threshold are engine calibration (`wildlife.ts:32-83`, `148-155`, `318-402`).
- Control catalogue values, habituation and duration are engine and catalog data (`wildlife.ts:93-131`).
- The active-days window and peak are profile values; the UI renders both (`wildlife.ts:43-52`).
- Crop damage reaching the lot is engine settlement (`wildlife.ts:504-530`).
