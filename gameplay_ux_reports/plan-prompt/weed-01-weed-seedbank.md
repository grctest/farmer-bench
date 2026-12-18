# Weed seedbank - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/weed-01-weed-seedbank.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the Pest desk's Weed screen prints a persisted seedbank and a one-season projection when a weed alert exists, the field card carries a stage/pressure weed chip, and the engine now publishes a cost-ordered weed ladder with cost/acre and labour hours plus a three-season `weedRisk` projection, but the dashboard reads none of the ladder or the three-season view: there is still no seedbank meter or named band, no escaped count, no dominant species, no cover chip, no pass preview with a before -> after range, no forecast panel with a table toggle, no dated history, no Night seedbank line, no seedbank in the receipt, and no AI view of the ladder choice or delta.

## What the prompt asks for

- A visible, bounded seedbank meter (0-100%) that responds to escapes, control passes and cover.
- The control ladder taught with real costs and hours: mechanical weeder, row hoe, herbicide.
- A multi-season projection rendered as an honest forecast, clearly labelled advice.
- Cross-season persistence made visible: this year's choices change next year's starting pressure.
- Scouting tied to action: the field card says what is happening and offers the next tool.
- A weed card, ladder table, pass preview, forecast panel, history list and an empty state.
- Before/after commitment feedback, a Night report line for escapes, warnings and a receipt stage.
- Accessibility: keyboard path, bands as words plus icons, a forecast data-table toggle, units, reduced motion.
- An AI cockpit view of each call, the ladder choice, cost and seedbank delta.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seedbank meter with percentage and band | partial | partial | no | No meter and no named band. The Weed screen prints `0.46 now → 0.52 next-season forecast` only when an alert exists (`pest-desk.tsx:1267-1280`); the band is the stage ladder `small` / `medium` / `large` (`pest-desk.tsx:1176`, `pest-plan.ts:1513-1518`), and the observation deliberately publishes a bounded stage/pressure instead of the raw value (`observe-views.ts:3537-3568`) |
| Escaped weeds and dominant species | no | no | no | Neither an escaped count nor a dominant species exists in the dashboard; the weed chip shows stage and pressure only (`crop-plan.ts:315-336`) |
| Cover chip and suppression note | no | no | no | Cover biomass, service credit and termination window live only in the Crop desk planner (`field-pass-planner.tsx:175-201`, `field-ops-plan.ts:190-218`); cover really lowers the seedbank nightly (`agronomy.ts:1481-1492`) but no field card says so |
| Resistance chip | partial | partial | no | Field-card `Resistance` chip from `sprayResistance`, only above zero (`crop-plan.ts:263-284`); persisted table in the Pest desk (`pest-desk.tsx:1885-1962`) |
| Ladder table with cost/acre, hours and fit note | partial | partial | no | Six `Weeder` / `Row hoe` buttons in the weed window (`field-pass-planner.tsx:118-173`); the engine publishes the full ladder with 800/1,400/2,800¢ per acre and 0.4/0.6/0.1 h (`field-work.ts:996-1009`, `application-constraints.ts:1600-1610`) but no frontend reads it |
| Disabled ladder row keeps cost and reason | partial | partial | no | Row hoe is disabled for a broadcast crop (`field-pass-planner.tsx:164`) and the refusal text now prints in the same row (`141-146`), but the button has no title and the row carries no cost or hours |
| Pass preview: field, acres, cost, hours, seedbank before -> after range | no | no | no | The deal summary has no weed branch (`action-summary.ts:466-482`); no seedbank before/after is returned anywhere (`grep seedbankBefore/After` finds none), and only a post-booking `areaRateAcH` is published (`registry-work-orders.ts:1351`) |
| Forecast panel, 3 seasons, labelled advice, table alternative | partial | partial | no | One-season alert only (`observe-alerts.ts:2527-2553`; rendered `pest-desk.tsx:1275-1278`); the three-season `weedRisk` projection (`observability.ts:428-493`) is never read by the dashboard |
| History list: date, tool, cost, seedbank after | partial | partial | no | `Passes` is a count of linked weed records (`pest-plan.ts:1579-1585`; column `pest-desk.tsx:1291`); the Records dialog is an id browser (`records-dialog.tsx:17-55`, `83-91`) |
| Night report announces escapes | no | no | no | The recap reports clock, cash, messages, alerts and deadlines only (`feedback.ts:77-115`; `day-recap-dialog.tsx:268`, `313-318`) |
| Suggestion card offering the next tool | partial | partial | no | No weed-specific suggestion; a weed alert can fall through the generic enabling-tool pass as `Scout the field` (`suggestions.ts:412-429`), and pest alerts get a generic scout card (`164-201`) |
| Empty state | partial | partial | no | "No weed pressure or carryover reported. Scout a field to start the record." (`pest-desk.tsx:1186-1190`) |
| Receipt with seedbank before -> after and deal line | no | no | no | `ReceiptStage` prints tool-receipt lines from settlement keys (`action-dialog.tsx:1043-1119`; `settlement-preview.ts:37-50`); no seedbank key is published and the deal section has no weed line (`action-dialog.tsx:752-785`) |
| AI view of call, ladder choice, cost and delta | no | no | partial | The trace groups tool calls by domain with counts and errors only (`decision-trace.ts:175-246`; `decision-trace-panel.tsx:227-289`) |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- Still open: the seedbank is a table cell, not a meter, and it only appears inside a weed alert, which is raised only at `medium` or `large` stage (`observe-alerts.ts:2515`, `2527-2553`). A `small` field reads `not published (only inside a weed alert)` (`pest-desk.tsx:1267-1272`) even though the engine holds the value.
- Still open: the printed seedbank is a 0-1 decimal with `toFixed(2)`, no percent sign or unit (`pest-desk.tsx:1274-1277`), so `0.46` can be read as 0.46% or 46%.
- Still open: the three-season `weedRisk` projection with its alerts is computed (`observability.ts:428-493`, registered at `636`) but the dashboard only parses alert payloads (`pest-plan.ts:1526-1578`).
- (partial) The ladder is still two buttons, but the engine now publishes a cost-ordered ladder with cost/acre, labour hours/acre and chemical flag from `scout_field` (`field-work.ts:996-1009`). The UI drops it: record details keep scalars only (`pest-plan.ts:9-21`), so an array of ladder rows can never render, and no component reads `weedLadder`.
- (partly fixed) The row-hoe refusal now appears in the same weed row (`field-pass-planner.tsx:141-146`), but the disabled button carries no reason in its own title and no cost or hours.
- Still open: no pass preview. The seedbank effect settles in `crop-operations.ts` (mechanical at `1795-1831`, herbicide at `1186-1213`) and `mechanicalSeedbankAfter` exists (`application-constraints.ts:1072-1084`), but no preview returns a before/after range; `PreviewResult.details` is the available channel (`protocol.ts:4825-4832`).
- Still open: the forecast panel does not exist. The one-season alert has no advice-only heading, no table alternative, and no assumptions; the Weed screen footnote claims "assumptions named" (`pest-desk.tsx:1297-1302`) while the only assumption values are hard-coded in the unread `weedRiskView` (`escapesPerSeason: 1, controlsPerSeason: 0`, `observability.ts:484-489`).
- Still open: history is a count of records (`pest-plan.ts:1579-1585`), not a dated list of tool, cost and seedbank after.
- Still open: escapes are silent at Night. `describeFarmDelta` has no seedbank line (`feedback.ts:77-115`) and the recap has no weed section (`day-recap-dialog.tsx:268`, `313-318`), though escapes do raise the seedbank in `advanceWeedSeedbank` (`agronomy.ts:1483-1492`).
- Still open: no weed suggestion card. The generic alert path can offer `Scout the field` (`suggestions.ts:412-429`) but never the weeder, hoe or spray.
- Still open: the cover effect is invisible on the card. Cover-mix credit exists in the Crop desk planner (`field-pass-planner.tsx:175-201`) but there is no chip or suppression note on the field card.
- Still open: the AI cockpit shows domain counts only (`decision-trace.ts:175-246`), not the ladder choice, cost or seedbank delta.
- (new) The Weed screen's three weed columns are alert-gated, not read from the field observation: seedbank needs a projection alert, resistance needs `>= 0.5` (`observe-alerts.ts:2556`), carryover needs `>= 0.4` (`2572`). Below those lines the table says `not reported` while the field card chip may already show the value.
- (new) A `weedSeedbank01` spatial layer exists with a `0-1` unit (`grid-telemetry.tsx:224-257`; `spatial/layers.ts:46`, `81`), so the raw seedbank can be drawn as a map layer, but it is not a per-field meter or band.
- (new) The Weed screen table sits in `overflow-auto` (`pest-desk.tsx:1192-1193`) and every ladder button is `size="sm"`, i.e. `h-7` = 28 px (`field-pass-planner.tsx:154-168`; `button.tsx:21-30`), so the 360 px no-overflow and 44 px target criteria are not met.

## Proposed UX

- **Weed card (Pest desk, one per field, above the table):** a seedbank meter `46%` with a band word (`low < 25%`, `moderate < 50%`, `high < 75%`, `severe`), escaped-weed count, dominant species, a cover chip and a resistance chip. The meter is a bar with the number always printed; the band word is never replaced by colour.
- **Ladder table under the card:** tool, cost/acre, hours/acre, best-for, and a disabled row that keeps its numbers and states its reason (`Weeds too large for steel`, `Needs a row crop`, `No label for this crop`). Render the already-published `weedLadder` instead of inventing prices.
- **Pass preview:** field, acres, cost, hours, seedbank `46% -> 31-36%` as a range, and the crew and machine that will do it. The confirm button states the deal: `Hoe on Field 2 - 18 ac - 25,200¢ - 10.8 h - seedbank 46% -> about 31%`.
- **Forecast panel:** `Forecast - advice only, not a commitment`, a three-season line chart with a table toggle, and one assumptions sentence ("one escape and no control per season" until the player's plan changes them). The current persisted value is a dot; projections are dashed.
- **History list:** date, tool, cost, seedbank after, newest first, five rows with `Show all`.
- **Field card:** the `Weed band` chip becomes a button opening the Weed card, and gains the band word and the dominant species in its title.
- **Night report:** one line when the seedbank rose, `Weeds escaped in Field 2: seedbank +6%`, with a link to the Weed card.
- **Receipt:** tool, acres, cost, hours, seedbank before -> after, crew; `Do another tool` or `Done`.
- **Empty state:** "No weeds recorded yet. Scout the field to see the seedbank."
- **Primary flow:** field card chip -> Weed card -> ladder row -> preview -> confirm -> receipt -> forecast or history.

## Data and server needs

- Project `weedRiskView` (`observability.ts:428-493`) into the field observation or `DeskViews` so the desk reads seedbank, stage, resistance, carryover, the three-season projection and its alerts instead of parsing alert text.
- Render the ladder the engine already returns from `scout_field` (`field-work.ts:996-1009`) with its `weedLadderSource` (`catalog` or `constants`, `1004-1007`) and the resistance limit (`988-989`).
- Publish the pass preview: `mechanicalSeedbankAfter` (`application-constraints.ts:1072-1084`) for weeder and hoe, and the herbicide branch (`crop-operations.ts:1186-1213`), through `PreviewResult.details` (`protocol.ts:4825-4832`).
- Publish hours per pass. The planning rate is already on the order result as `areaRateAcH` (`registry-work-orders.ts:1351`), so either print `acres / areaRateAcH` as a labelled estimate or return hours directly.
- Return seedbank before/after and cost in completion details so the receipt is settled, not re-derived (nothing named `seedbankBefore`/`seedbankAfter` exists today).
- Publish a per-field dominant weed species (the pest group records already carry species fields, `pest-plan.ts:114-130`).
- Publish the cover suppression factor (`agronomy.ts:1481-1492`) on the field card.
- Add the seedbank delta to the day-close delta so the recap can print it (`feedback.ts:5-22`, `77-115`).

## Accessibility

- Keyboard path: the field-card chips are non-interactive spans (`crop-desk.tsx:192-219`, rendered `1867-1876`), so there is no chip -> Weed card path; the only keyboard path is the Pest desk record list (`pest-desk.tsx:370-384`) and the two weed buttons (`field-pass-planner.tsx:154-168`).
- The action dialog now has a focus trap that restores focus on close (`action-dialog.tsx:166`; `use-focus-trap.ts:54-57`), but Escape only opens a discard prompt for a dirty form and does nothing on a clean one (`action-dialog.tsx:262-271`); the prompt itself offers `Keep editing` / `Discard` (`446-462`).
- Bands use words and icons beside colour: the stage strip has an `sr-only` stage and a visible stage word (`pest-desk.tsx:1237-1260`), but there is no seedbank band, only a decimal.
- The forecast chart has no data-table toggle because no forecast chart exists.
- Costs and hours carry units where they exist (`money`, `h`); the seedbank does not (no `%`).
- Reduced motion: no meter animation exists, so nothing to reduce.
- At 360 px the table scrolls horizontally (`pest-desk.tsx:1192-1193`) and buttons are 28 px tall (`button.tsx:21-30`).

## Player mental model and learnability

- **Prerequisites:** the student knows weeds compete with the crop and that a field's history carries into next season.
- **Likely misconception:** spraying clears weeds for good. The seedbank is the long-term pressure; a spray kills plants, escapes still add seed, and the forecast only advises.
- **First success:** scout a lightly weedy field, run the guided mechanical pass, and watch the meter drop with the journal line.
- **Teaching order:** scouting and the meter, the three ladder tools with fit notes, the forecast, then cover and rotation.
- **Safe practice:** the first weed pass is guided on a lightly weedy field (`DEFAULT_WEED_SEEDBANK = 0.15`, `application-constraints.ts:876`), so one mistake cannot reach `severe`.

## Usability risks

- **Choosing a tool that does not fit** - prevention: the ladder row states availability and best-for; recovery: the refusal lists the valid tools for the stage (`field-ops-plan.ts:140-150`). The Weeder button is never disabled even when the engine would reject the pass for large weeds (`weedToolDecision`, `application-constraints.ts:912-967`), and a rejected pass actually raises the seedbank and damages the stand (`crop-operations.ts:1795-1812`).
- **Treating the forecast as a promise** - prevention: an advice-only heading, range values and an assumptions sentence; recovery: the history list shows actual values beside past forecasts.
- **Ignoring escapes between passes** - prevention: the Night line and the rising chip; recovery: the suggestion card offers the next tool.
- **Reading the meter colour without the band word** - prevention: bands are named and the percentage is always printed; recovery: the card repeats both.
- **A disabled row with an invisible reason** - prevention: the row keeps cost and hours and prints why; recovery: the row expands to the valid tool.
- **Reading `0.46` as a fraction of a percent** - prevention: print `46%` with the band word; recovery: the forecast panel repeats the unit.

## Emotional experience and pacing

- **Before:** quiet worry as the seedbank creeps up.
- **During:** deliberate trade-offs between cost, hours and the tool that fits.
- **After:** satisfaction when the meter falls; honesty when a spray raised resistance instead.
- **Peak and ending:** the meter dropping after a good pass is the peak; the season-end forecast is the ending. Remove shame for a first-season mistake.

## Juice and feedback moments

- **Weeding pass completes** (level 2): the meter slides down and the escape count ticks to its settled value; reduced motion: the meter jumps; sound: mechanical rasp, opt-in.
- **Escapes at Night** (level 1): the meter rises with an amber flash and the report line; reduced motion: instant value; sound: none.
- **Forecast opens** (level 1): three season lines draw once with the advice label visible; reduced motion: static chart plus the table; sound: none.

## Open questions

- Does the seedbank percentage read as a weed amount or as a soil-health score to a first-year student?
- Is the cost gap between weeder, hoe and spray enough to make the ladder a real choice once the published 800/1,400/2,800¢ figures are shown?
- Should cover crops appear before the first forecast, or after it so the forecast has a lever?

## Acceptance criteria

- [ ] A student can scout and reduce the seedbank without reading JSON or a tool name.
- [ ] The seedbank, escapes and cover state are visible on the field card.
- [ ] Each ladder tool shows cost, hours and when it is a good fit, from the published ladder.
- [ ] The forecast is labelled advice with range values and never rendered as a commitment.
- [ ] A pass shows its cost and expected change before confirmation.
- [ ] Escapes raising the seedbank are reported, not hidden.
- [ ] Cross-season carryover is visible at the start of the next season.
- [ ] A rejected tool explains why and offers a valid alternative.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] No raw tool name, JSON or field id appears as the only player label.
- [ ] The pass ends on a receipt with cost, hours and seedbank before -> after; the deal line is on the confirm button.
- [ ] A disabled ladder row keeps its cost and hours and states its reason; a test names the out-of-stage case.
- [ ] The forecast is labelled advice with range values; a test names that it is not rendered as a commitment.
- [ ] At 360 px the weed screen and forecast have no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Seedbank growth, control and cover coefficients are engine calibration (`soil.ts:1263-1331`; `agronomy.ts:1481-1492`).
- Tool economics and stage legality are engine and catalog rules (`application-constraints.ts:912-967`, `1600-1718`).
- Multi-season projection is engine advice (`soil.ts:1287-1331`); the UI renders it as a forecast.
- Resistance feedback from sprays is engine state (`application-constraints.ts:1785-1806`).
