# Weed seedbank - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/weed-01-weed-seedbank.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk already shows a per-field weed table with stage band, pressure, seedbank projection, carryover and resistance, and the Crop desk offers weeder and row-hoe passes with refusal text, but there is no seedbank meter, no tool ladder with cost and hours, no multi-season forecast panel, no history list, and escapes are never announced at Night.

## What the prompt asks for

- A visible, bounded seedbank meter (0-100%) that responds to escapes, control passes and cover.
- The control ladder taught with real costs and hours: mechanical weeder, row hoe, herbicide.
- A multi-season projection rendered as honest forecast, clearly labelled advice.
- Cross-season persistence made visible: this year's choices change next year's starting pressure.
- Scouting tied to action: the field card says what is happening and offers the next tool.
- A weed card, ladder table, pass preview, forecast panel, history list and an empty state.
- Before/after commitment feedback, a Night report line for escapes, warnings and a receipt stage.
- Accessibility: keyboard path, bands as words plus icons, a forecast data-table toggle, units, reduced motion.
- An AI cockpit view of each call, the ladder choice, cost and seedbank delta.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seedbank meter with percentage and band | partial | partial | no | No meter; the Weed screen table prints `Seedbank` as text (`pest-desk.tsx:1196-1201`, `1255-1268`). Bands are engine stages `small` / `medium` / `large` (`application-constraints.ts:882-893`), not `low` / `moderate` / `high` / `severe` |
| Escaped weeds and dominant species | partial | partial | no | Stage band and pressure in the table (`pest-desk.tsx:1227-1254` from `crop-plan.ts:289-310`); no escaped count and no dominant species on the weed row |
| Cover chip and suppression note | no | no | no | Cover-mix biomass, service credit and termination window appear only in the Crop desk planner (`field-pass-planner.tsx:173-199`; `field-ops-plan.ts:189-217`); cover lowers the seedbank nightly (`agronomy.ts:1495-1498`) but nothing shows it on the field card |
| Resistance chip | partial | partial | no | A field-card `Resistance` chip from `sprayResistance` (`crop-plan.ts:243-266`) and a Resistance column in the Weed screen (`pest-desk.tsx:1274-1278`) |
| Ladder table with cost/acre, hours and fit note | partial | partial | no | `Weeder` and `Row hoe` buttons with pressure, refusal and injury text (`field-pass-planner.tsx:139-168`); no herbicide row, and no cost or labour-hours estimate for a pass anywhere in the dashboard |
| Disabled ladder row keeps cost and reason | partial | partial | no | Row hoe is disabled for a broadcast crop (`field-pass-planner.tsx:162`) with the reason elsewhere (`field-ops-plan.ts:139-141`), but the button carries no cost or hours to keep |
| Pass preview: field, acres, cost, hours, seedbank before -> after range | no | no | no | The generic action dialog shows the selected target and "The deal" only for a few actions (`action-dialog.tsx:694-730`; `action-summary.ts:461-483` has no weed branch) |
| Forecast panel, 3 seasons, labelled advice, table alternative | partial | partial | no | One-season projection only, and only inside the weed alert: `→ x next-season forecast` in the Seedbank cell (`pest-desk.tsx:1262-1266`; projection `observe-alerts.ts:2504-2527`) |
| History list: date, tool, cost, seedbank after | partial | partial | no | `Passes` is a count of linked weed records (`pest-plan.ts:1579-1585`; column `pest-desk.tsx:1279`); no list with dates, tools or costs |
| Night report announces escapes | no | no | no | The day recap reports clock, cash, messages, alerts and deadlines only (`feedback.ts:76-113`; `day-recap-dialog.tsx:267-313`) |
| Suggestion card offering the next tool | no | no | no | `suggestions.ts` has pest, frost, heat, wildlife and sprayer branches but none for weeds (`100-462`) |
| Empty state | partial | partial | no | "No weed pressure or carryover reported. Scout a field to start the record." (`pest-desk.tsx:1177-1181`) |
| Receipt with seedbank before -> after and deal line | no | no | no | The generic receipt lists money lines from result details (`action-dialog.tsx:883-981`); no seedbank delta is returned to it |
| AI view of call, ladder choice, cost and delta | no | no | partial | `weed` work maps to the pest domain; the trace shows counts and errors only (`decision-trace.ts:173-248`) |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- The seedbank is a number in a table cell, not a meter, and the raw value is only ever published inside a weed alert (`pest-desk.tsx:1256-1259`; `observe-alerts.ts:2515-2519`). The field-card `Weed band` chip shows stage and pressure with the detail "the raw seedbank stays hidden" (`crop-plan.ts:302-309`).
- The engine already computes a three-season projection with alerts in `weedRiskView` (`observability.ts:427-490`, returned by `get_field_status`), but the dashboard never reads it; `weedScreens` only parses alert payloads (`pest-plan.ts:1551-1578`).
- The ladder is two buttons. There is no herbicide row from the weed screen (the generic `spray` action exists at `action-catalog.ts:230-239`), no cost per acre and no hours, because no per-pass labour-hours estimate is projected.
- The disabled row-hoe button hides its own reason in a separate planner row (`field-pass-planner.tsx:162`; `field-ops-plan.ts:139-141`), so the "disabled means explained" rule is only half met.
- No pass preview exists for weed work: the seedbank effect is settled in `crop-operations.ts` (mechanical at `1789-1806` via `mechanicalSeedbankAfter` `application-constraints.ts:1079-1091`; herbicide at `1182-1205`), and no value is returned for a before/after preview.
- The forecast panel does not exist. The one-season projection has no assumptions sentence, no advice-only heading and no table alternative, and the field status projection's assumption (`escapesPerSeason: 1, controlsPerSeason: 0`) is hard-coded without being shown (`observability.ts:484-489`).
- History is a count. The spray/weed records are in `context.records` and are filterable in the Records dialog by id only (`records-dialog.tsx:24-45`), with no dates, tools or costs on one page.
- Escapes are silent at Night: the recap cannot mention `seedbank +6%` because `describeFarmDelta` has no seedbank line (`feedback.ts:76-113`).
- There is no suggestion card. A stale weed alert competes with a generic pest-scout suggestion (`suggestions.ts:159-198`) and nothing proposes the weeder, hoe or spray.
- The cover effect is real (`agronomy.ts:1495-1498`) but invisible: no chip, no suppression note, no "cover this autumn" prompt.
- The AI cockpit cannot show the ladder choice, the cost or the seedbank delta; it only counts decisions per domain (`decision-trace.ts:173-248`).

## Proposed UX

- **Weed card (Pest desk, one per field, above the table):** a seedbank meter `46%` with a band word (`low < 25%`, `moderate < 50%`, `high < 75%`, `severe`), escaped-weed count, dominant species, a cover chip and a resistance chip. The meter is a bar with the number always printed; the band word is never replaced by colour.
- **Ladder table under the card:** tool, cost/acre, hours/acre, best-for, and a disabled row that keeps its numbers and states its reason (`Weeds too large for steel`, `Needs a row crop`, `No label for this crop`). One row is selected at a time; the herbicide row opens the spray form with the field and product prefilled.
- **Pass preview:** field, acres, cost, hours, seedbank `46% -> 31-36%` as a range, and the crew and machine that will do it. The confirm button states the deal: `Hoe on Field 2 - 18 ac - 25,200¢ - 10.8 h - seedbank 46% -> about 31%`.
- **Forecast panel:** `Forecast - advice only, not a commitment`, a three-season line chart with a table toggle, and one assumptions sentence ("one escape and no control per season"). The current persisted value is a dot; projections are dashed.
- **History list:** date, tool, cost, seedbank after, newest first, five rows with `Show all`.
- **Field card:** the `Weed band` chip becomes a button opening the Weed card, and gains the band word and the dominant species in its title.
- **Night report:** one line when the seedbank rose, `Weeds escaped in Field 2: seedbank +6%`, with a link to the Weed card.
- **Receipt:** tool, acres, cost, hours, seedbank before -> after, crew; `Do another tool` or `Done`.
- **Empty state:** "No weeds recorded yet. Scout the field to see the seedbank."
- **Primary flow:** field card chip -> Weed card -> ladder row -> preview -> confirm -> receipt -> forecast or history.

## Data and server needs

- Project `weedRiskView` (`observability.ts:427-490`) into the field observation or `DeskViews` so the desk reads seedbank, stage, resistance, the three-season projection and its alerts instead of parsing alert text.
- Publish the pass preview: `mechanicalSeedbankAfter` (`application-constraints.ts:1079-1091`) for weeder and hoe, and the herbicide branch at `crop-operations.ts:1182-1205`, through `PreviewResult.details` (`protocol.ts:4225`).
- Publish estimated hours per pass from the work-order planning rate (`registry-work-orders.ts:970-1005` already resolves area rate and speed) so the ladder can print hours.
- Return seedbank before/after and cost in the work-order completion data so the receipt is settled, not re-derived.
- Publish dominant weed species per field (the pest group records already carry species, `pest-plan.ts:112-128`) and the cover suppression factor (`agronomy.ts:1495-1498`).
- Add the seedbank delta to the day-close delta so the recap can print it (`feedback.ts:76-113`).
- Keep the raw seedbank in engine state; the UI shows the meter and the band word, never hidden internals.

## Accessibility

- Keyboard path: field card chip -> Weed card -> ladder rows (real buttons) -> preview -> confirm; `ActionWizard` has no Escape handler or focus return (`game-flows.tsx:252-330`).
- Bands use words and icons beside colour; the meter always prints its percentage.
- The forecast chart has a data-table toggle.
- Costs and hours carry units and tabular figures; the seedbank range is read as "31 to 36 percent".
- Reduced motion: the meter jumps to its new value.
- At 360 px the table and forecast stack into one column with no horizontal overflow; tool rows and confirm keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows weeds compete with the crop and that a field's history carries into next season.
- **Likely misconception:** spraying clears weeds for good. The seedbank is the long-term pressure; a spray kills plants, escapes still add seed, and the forecast only advises.
- **First success:** scout a lightly weedy field, run the guided mechanical pass, and watch the meter drop with the journal line.
- **Teaching order:** scouting and the meter, the three ladder tools with fit notes, the forecast, then cover and rotation.
- **Safe practice:** the first weed pass is guided on a lightly weedy field (`DEFAULT_WEED_SEEDBANK = 0.15`, `application-constraints.ts:876`), so one mistake cannot reach `severe`.

## Usability risks

- **Choosing a tool that does not fit** - prevention: the ladder row states availability and best-for; recovery: the refusal lists the valid tools for the stage (`field-ops-plan.ts:137-149`).
- **Treating the forecast as a promise** - prevention: the advice-only heading, the range values and the assumptions sentence; recovery: the history list shows actual values beside past forecasts.
- **Ignoring escapes between passes** - prevention: the Night line and the rising chip; recovery: the suggestion card offers the next tool.
- **Reading the meter colour without the band word** - prevention: bands are named and the percentage is always printed; recovery: the card repeats both.
- **A disabled row with an invisible reason** - prevention: the row keeps cost and hours and prints why; recovery: the row expands to the valid tool.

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
- Is the cost gap between weeder, hoe and spray enough to make the ladder a real choice?
- Should cover crops appear before the first forecast, or after it so the forecast has a lever?

## Acceptance criteria

- [ ] A student can scout and reduce the seedbank without reading JSON or a tool name.
- [ ] The seedbank, escapes and cover state are visible on the field card.
- [ ] Each ladder tool shows cost, hours and when it is a good fit.
- [ ] The forecast is labelled advice with range values and never rendered as a commitment.
- [ ] A pass shows its cost and expected change before confirmation.
- [ ] Escapes raising the seedbank are reported, not hidden.
- [ ] Cross-season carryover is visible at the start of the next season.
- [ ] A rejected tool explains why and offers a valid alternative.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] No raw tool name, JSON or field id appears as the only player label.
- [ ] The pass ends on a receipt with cost, hours and seedbank before -> after; the deal line is on the confirm button.
- [ ] A disabled ladder row keeps its cost and hours and states its reason; a test names the out-of-stage case.
- [ ] At 360 px the weed screen and forecast have no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Seedbank growth, control and cover coefficients are engine calibration (`soil.ts:1259-1277`; `agronomy.ts:1481-1504`).
- Tool economics and stage legality are engine and catalog rules (`application-constraints.ts:895-960`).
- Multi-season projection is engine advice (`soil.ts:1283-1331`); the UI renders it as a forecast.
- Resistance feedback from sprays is engine state (`application-constraints.ts:1791-1828`).
