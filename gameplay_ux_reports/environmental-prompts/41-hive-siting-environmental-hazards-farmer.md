# Hive siting environmental hazards - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/41-hive-siting-environmental-hazards-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Apiary desk ships a per-hive Siting tab (placement, water stress, siting hazard, drift exposure, nearest-target distance, water litres, drift basis) plus the `assess_hive_siting` read and reposition/plan-move verbs, but there is no candidate-site list, no per-hazard score breakdown, no relocation preview with stress or timing, no wind uncertainty, no water setback row and no site-comparison recap.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/41-hive-siting-environmental-hazards-farmer.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 293 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Candidate sites show a score with each hazard component | gap holds | gap: there is no site scout or site score card; the siting tab shows one hazard multiplier per hive with no stock/sprayer/water/neighbour component breakdown - HS-09 keeps the siting code out of every readout and HS-08 leaves the hazard magnitudes uncalibrated [assertion: Error: expect(locator).toBeVisible() failed] |
| Stock, sprayer, water and neighbour hazards each affect the site | gap holds | gap: no per-hazard rows exist; only a single siting hazard factor and a water litre figure are published - results stage 2 has stock 1.5/1/0.25, water 1.5/0.6/0.2 and sprayer 0.375/0/0.15 real engine-side, but HS-04 shows the inputs are caller labels never checked against the landscape and HS-07 scores the same site 5x differently for a missing neighbour [assertion: Error: expect(locator).toBeVisible() failed] |
| Drift exposure varies by site and is shown with wind uncertainty | gap holds | gap: drift exposure is one multiplier per hive with no site comparison and no wind uncertainty band; HS-05 shows two disagreeing drift models - the persisted factor is the damage roll geometry, not the siting assessment [assertion: Error: expect(locator).toBeVisible() failed] |
| Relocation previews move stress and timing and clears the old site's hazards | gap holds | gap: there is no relocation dialog and no move-stress or settle-day preview; HS-01 means a plain place never persists the chosen site kind, HS-10 means a move cannot target stock_route or water_point, and HS-13 charges 3 health for an unbriefed first set-down [assertion: Error: expect(locator).toBeVisible() failed] |
| Hazards reduce colony strength or honey where the engine applies them | gap holds | gap: the siting hazard multiplier is not attributed to any colony-strength or honey change; no before/after readout exists - results stage 6 confirms it does cut nectar, forage, health and hive value, but HS-06 shows it is a bounded debuff with no mortality and a farm-wide herd debit [assertion: Error: expect(locator).toBeVisible() failed] |
| The season recap compares site outcomes | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }).getByRole('heading', { name: 'Weather and environment' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-41-h-1580f-cap-compares-site-outcomes-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-021/environmental-prompts-41-h-1580f-cap-compares-site-outcomes-/error-context.md) |
| No raw tool name, JSON or site/hive id appears on a player surface; the relocation… | gap holds | gap: the siting card prints the raw colonyId in monospace, and there is no relocation dialog with a before/after score, stress, distance or receipt; HS-01 and HS-10 also mean the site a move targets is not reliably the site that is persisted [assertion: Error: expect(locator).toBeVisible() failed] |
| Every score component is a bounded number with a word level, and an unknown component… | gap holds | gap: components have no word level ("poor"/"fair"/"good") and no total score; unknown rows print "not published" but are not marked provisional - HS-08 has no calibration for the magnitudes, HS-07 has no agreed neighbour default, and HS-06 always returns allowed: true [assertion: Error: expect(locator).toBeVisible() failed] |
| Site and hive choices are pickers with context (current site, worst hazard), and the… | gap holds | gap: there is no site picker or map; the siting tab is a plain list of already-placed hives - HS-03 also makes assess_hive_siting ignore the advertised `site` argument and accept unknown kinds as a safe yard [assertion: Error: expect(locator).toBeVisible() failed] |
| The site card and relocation dialog have no horizontal overflow at 360 px and pass axe… | gap holds | gap: there is no relocation dialog to open; only the Apiary desk could be measured [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: a move updates the hive's site, starts the settle period,… | gap holds | gap: there is no move action, no settle period and no score total to reconcile against its components; HS-01 means the hive site can stay stale after placement and HS-10 blocks a move to the hazardous kinds [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The season recap compares site outcomes` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }).getByRole('heading', { name: 'Weather and environment' }) · Expected: visible · Timeout: 20000ms.



### Notes

- The season-recap test times out after 20 s on `getByRole('dialog', { name: 'Season recap' }).getByRole('heading', { name: 'Weather and environment' })` with `Error: element(s) not found`; the captured snapshot still reads `Day 1 · Year 1` with `Do it` and `End run` disabled, and no Season recap dialog is present after `advanceDay`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Scout candidate sites with their scores and hazard breakdowns, not one opaque number.
- Show stock routes, sprayer traffic, water points and sensitive neighbours, each with its penalty.
- Make distance to a sensitive neighbour visible and connect it to standing.
- Move deliberately: travel stress and timing, and the old site's hazards cleared or carried.
- Show drift exposure at each site under the prevailing wind, with uncertainty.
- Connect hazards to colony strength and saleable honey.
- Learn with a season recap that compares sites.
- Guided Farm surfaces: the site scout map, site score card, drift card, relocation dialog, hive detail and journal alerts.
- Manual: `get_apiary_quality`, `get_field_status`, and the `manage_bees` place/reposition forms.
- AI cockpit: the apiary job view with site inputs, scores, the move call and its deltas.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Apiary desk and hive list | yes | n/a | n/a | The BEE tile (`src/_astro/src/components/game/farm-board.tsx:360-395`) opens the Apiary tab (`src/_astro/src/islands/GameScreen.tsx:971-978`); the desk renders five tabs (`src/_astro/src/components/game/apiary-desk.tsx:32-40`, `:861-951`) |
| Hive detail with current site and hazard factors | yes | partial | partial | Fact grid shows placement, standing, siting hazard and drift exposure (`apiary-desk.tsx:95-195`); Siting cards repeat them (`:734-821`); `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts:1123-1133`) |
| Candidate sites with a score and hazard breakdown | partial | partial | partial | `assess_hive_siting` takes a site kind and returns one aggregate factor plus a code, health costs and the nearest neighbour (`src/farmbench/tools/registry/quotes.ts:1164-1198`; `src/farmbench/engine/apiary-quality.ts:750-812`); the desk has no candidate list |
| Per-hazard rows for stock, sprayer, water, neighbours | partial | partial | partial | The engine prices one dominant hazard per site (`apiary-quality.ts:756-801`); the desk shows only `×factor` (`apiary-desk.tsx:766-798`), never the hazard name or penalty |
| Nearest sensitive neighbour distance, linked to standing | partial | partial | partial | A farm-wide minimum (`src/farmbench/engine/observe-views.ts:4372-4381`) is shown per hive (`apiary-desk.tsx:783-789`); buyer standing sits in a different card (`:168`) |
| Drift exposure under the prevailing wind | partial | partial | partial | The drift basis is a fixed placement sentence with no wind fields (`observe-views.ts:4388-4397`); `driftGeometry.exposureFactor` is parsed (`src/_astro/src/game/apiary-plan.ts:189-202`) but never rendered, while the card shows the separate spray-drift factor (`apiary-desk.tsx:776-781`) |
| Deliberate relocation with stress and timing | partial | partial | partial | `plan_move` briefs a move (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:168-245`); reposition charges cost and health loss (`registry-livestock-bees-actions.ts:1225-1390`; `src/farmbench/engine/bees.ts:575-605`; `apiary-quality.ts:635-652`); no preview and no settle-days field exists |
| Water point distance and setback | no | no | no | The card shows litres and a stressed chip only (`apiary-desk.tsx:791-796`; `apiary-plan.ts:276-279`) |
| Hazards reduce colony strength or honey | partial | yes | partial | Siting hazard scales nectar, forage weather and hive value (`bees.ts:1256-1329`, `:1544-1550`); the desk shows the resulting health and honey without the cause |
| Journal hazard alert and post-move result | partial | n/a | partial | `apiary:siting` alert names the cost (`bees.ts:917-925`); the move-stress notice posts after commit (`registry-livestock-bees-actions.ts:1350-1365`) |
| Season recap compares sites | no | no | no | The recap folds apiary into herd value (`src/_astro/src/game/season-recap.ts:161-167`) |
| Site scout map with overlays and a list alternative | no | n/a | n/a | No hive pins or overlays exist; the farm board has only the BEE entry tile (`farm-board.tsx:360-395`) |
| Accessibility: words plus numbers, units, list alternative, reduced motion | partial | n/a | n/a | Text chips, `dl` facts, km/L/kg units and "not published" fallbacks (`apiary-desk.tsx:83-92`, `:766-804`); no severity words and no siting vocabulary (`src/_astro/src/game/glossary.ts:587-592` defines Setback for manure or spray only) |
| Empty state | yes | n/a | n/a | "No hives to site yet. Place a hive near water and away from spray routes." (`apiary-desk.tsx:745-754`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No candidate-site scout or ranked list.** The Siting tab renders existing hives only (`apiary-desk.tsx:734-821`); the only way to ask "what if I sited here" is the `assess_hive_siting` form, which returns one number.
- **No site score card.** The desk shows a placement chip and two multipliers (`:759-798`), never a total, component rows or a worst row.
- **The per-hazard breakdown is not published.** `assessHiveSiting` collapses stock, water and sprayer to one code and one `hazardFactor` (`apiary-quality.ts:750-801`); neighbour distance only scales proximity (`:804-812`), so there is no fourth component to display.
- **Nearest target is farm-wide, not per site.** One minimum is computed and reused for every hive (`observe-views.ts:4372-4381`), so the card implies a per-hive distance it does not have.
- **Two different drift numbers share one basis.** The card shows `driftExposureFactor` (`apiary-desk.tsx:776-781`), while the basis text explains the placement-based drift geometry; `driftGeometry.exposureFactor` is parsed (`apiary-plan.ts:199`) and never shown.
- **No relocation preview.** Cost, hours, health loss and the stress notice are returned only after commit (`registry-livestock-bees-actions.ts:1225-1390`); the dialog is the generic form with a free-text colony id (`src/_astro/src/game/action-fields.ts:840-847`).
- **No settle-days or season-timing model exists**, so even a new dialog could not show it (`bees.ts:575-605` returns health loss only).
- **Siting hazard is not a need.** `hiveNeeds` omits it (`apiary-plan.ts:353-408`), so a hive on a hazardous site can read "steady" and is excluded from `needsAttention` (`:414-442`) and the BEE attention badge (`farm-board.tsx:374-381`).
- **Water row shows litres, not the nearest water point or setback** (`apiary-desk.tsx:791-796`).
- **The Siting action row is mostly the assess read.** The filter `/place|move|repos|site/` matches "Assess hive siting" but not "Manage bees" (`apiary-desk.tsx:806-814`), so Place and Move appear only through the generic manage form.
- **Hazard-to-honey causation is invisible.** Only the journal alert names the cost (`bees.ts:917-925`).
- **Apiary records appear in both Animals and Apiary tabs** because the Animals kind regex also matches colony/apiary/hive/bee (`src/_astro/src/components/game/office-dialog.tsx:87` versus `:91-94`).
- **No siting vocabulary.** Drift, standoff and sensitive neighbour are undefined (`glossary.ts:587-592`).

## Proposed UX

- **Two-part Siting tab.** A ranked site list above the hive cards, so a candidate can be compared with the hive's current site without leaving the tab.
- **Site score card.** The total in words and number ("Fair · 62/100 · weighted estimate"), then Stock, Sprayer, Water and Neighbours rows with each penalty, the worst row first, and a note that one lethal row can hide behind an average.
- **Drift card per hive.** Prevailing wind arrow, the placement standoff, the exposure factor, and an uncertainty line for wind speed and direction.
- **Relocation dialog.** From and to sites, distance, hours and cost (`apiary-quality.ts:635-652`), health loss, settle days once published, best-season note, before/after hazard, and a two-step confirm that ends in a receipt.
- **Hazard badge on the hive card.** "Site hazard ×0.25 · sprayer" with a tone, added to `hiveNeeds` so it ranks beside water stress.
- **Water and neighbour rows.** Nearest water point distance and setback state; nearest sensitive neighbour kind, distance and standing band in one line.
- **Journal card.** "H-1 is on the sprayer route: 15% of honey and hive value at risk" with a Move hive verb, not a bare sentence.
- **Season recap section `Apiary sites`.** Site, days occupied, colony outcome, honey kg and one judgment sentence per site.
- **Primary flow.** Notice the hazard chip -> open Siting -> read the score card and drift -> open relocation -> compare stress and season -> confirm -> watch the hive settle -> read the recap.

## Data and server needs

- Type the apiary desk slice; it is still `readonly apiary?: unknown` (`src/_elysia/app/src/protocol.ts:2359`), filled generically in `buildDesks` (`src/_elysia/app/src/sessions/observation.ts:3079`).
- Publish the per-component siting assessment rather than only a code plus `hazardFactor` (`apiary-quality.ts:750-801`).
- Compute the nearest sensitive target per hive or site, not once per farm (`observe-views.ts:4372-4381`).
- Add wind direction, wind speed and an uncertainty basis to the drift geometry readout (`observe-views.ts:4388-4397`).
- Add settle days and a move-preview projection reusing `repositionCost` (`apiary-quality.ts:635-652`) and `hiveMoveStress` (`bees.ts:575-605`).
- Retain per-site occupancy history for the recap; no state carries it today.
- Add guided catalog entries for place, reposition and plan_move so the Siting tab has labelled actions; `DEFINITIONS` has one apiary entry (`src/_astro/src/game/action-catalog.ts:1093-1099`).
- Expose the allowed site values and standoffs to the form (`bees.ts:175`, `:197-201`; `registry-livestock-bees-actions.ts:1234-1243`).

## Accessibility

- Keyboard path: Farm office -> Apiary tab -> Siting tab -> hive card -> action -> dialog; the tabs expose `role=tab` with `aria-selected` and `aria-controls` (`apiary-desk.tsx:903-932`) and hive cards are `aria-pressed` buttons (`:197-215`).
- Factors need numbers plus words ("×0.25 · poor") and must never rely on tone colour; the chips carry text but severity is only implied by colour (`apiary-desk.tsx:49-73`).
- Units stay explicit (km, L, kg, °C) with tabular numerals (`:84-90`); missing values keep the honest "not published" line (`:770-780`).
- If a scout map is added it needs a list alternative and labelled overlay toggles; today there is no map to make inaccessible.
- Reduced motion: the desk has no animation, so any future relocation pin or settle animation must degrade to final values.
- Each site card needs a screen-reader summary built from the same numbers, and "not published" must be announced as unavailable rather than skipped.
- At 360 px the score breakdown stacks under the total with no horizontal overflow, and each score's accessible name includes its word level matching the visible text.

## Player mental model and learnability

- **Prerequisites:** bees forage within a radius, drink water, are disturbed by livestock and sprays, and drift with the wind.
- **Likely misconception:** "Any flat, sunny spot is a good apiary." Nothing on the desk contradicts it today because there is no component breakdown.
- **First success:** spot a hive with a high siting hazard, move it to a yard, and watch the factor clear.
- **Teaching order:** water stress -> placement chip -> siting hazard -> drift -> nearest neighbour -> relocation; the Siting tab currently front-loads every factor at once.
- **Safe practice:** Practice mode; `plan_move` briefs a move before commit, and a clean briefed move costs no health (`bees.ts:582-605`).

## Usability risks

- **Trust risk: "×0.25" with no hazard name hides which hazard is lethal** - prevention: name the hazard and show its row; recovery: the detail explains each component.
- **Two drift numbers explained by one basis** - prevention: label one spray drift and one placement exposure, or merge them; recovery: the basis line names which number it explains.
- **Moving during the honey flow without noticing** - prevention: show the season and settle days in the dialog; recovery: the hive card tracks the settling period.
- **Assuming water litres mean water is safe** - prevention: show the water point distance and setback; recovery: re-rank the site after the move.
- **A relocation dialog with no way back** - prevention: Cancel and Escape both return to the hive detail with focus restored; recovery: the journal keeps any move that posted.

## Emotional experience and pacing

- **Before:** curiosity about where the colony should live.
- **During:** weighing the factor, the drift basis and the neighbour distance with a little protective worry.
- **After:** confidence when the numbers explain the gut feeling; a pang when the move costs colony health.
- **Peak and ending:** the peak is a hive settled at a clean site; the ending is the site comparison. Remove: the feeling that siting is arbitrary.

## Juice and feedback moments

- **Siting tab opens with a hive** (level 1): factor rows settle in as tabular numbers with a one-line basis; reduced motion: instant; sound: none.
- **Hazard chip appears on a hive card** (level 2): the chip rises into the needs row and the BEE attention count increments; reduced motion: chip only; sound: none.
- **Relocation completes** (level 2): the placement chip changes and the stress chip starts; reduced motion: final chip; sound: a truck door, opt-in.
- **First calm week at the new site** (level 3, milestone): the hazard badge clears and health ticks up; reduced motion: final values; sound: a soft bee hum, opt-in.

## Open questions

- Is one multiplicative factor more honest than a four-row score when the engine prices one hazard at a time?
- Should the nearest sensitive target be per hive, or is the farm-wide minimum the intended model?
- How much health loss before relocation feels punishing rather than meaningful?
- Should a scout map exist at all, or is a ranked site table the better Guided Farm surface?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Candidate sites show a score with each hazard component.
- [ ] Stock, sprayer, water and neighbour hazards each affect the site.
- [ ] Drift exposure varies by site and is shown with wind uncertainty.
- [ ] Relocation previews move stress and timing and clears the old site's hazards.
- [ ] Hazards reduce colony strength or honey where the engine applies them.
- [ ] The season recap compares site outcomes.
- [ ] No raw tool name, JSON or site/hive id appears on a player surface; the relocation dialog shows score before and after, stress and distance before commitment and ends in a receipt.
- [ ] Every score component is a bounded number with a word level, and an unknown component is labelled, never counted as zero.
- [ ] Site and hive choices are pickers with context (current site, worst hazard), and the map's information is equally available as a list.
- [ ] A high siting hazard raises the hive's needs rank and the BEE attention count.
- [ ] The site card and relocation dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a move updates the hive's site, starts the settle period, and the score breakdown reconciles with the total.

## Core dependencies (out of scope)

- Siting penalties, neighbour proximity, drift exposure and water-setback checks are engine-owned (`apiary-quality.ts:750-821`).
- A true per-component assessment (stock, sprayer, water and neighbours as separate penalties) is engine output; today one code and one factor are produced (`apiary-quality.ts:750-801`).
- Settle days, best-season timing and a move-preview projection are engine work (`hiveMoveStress` returns health loss only, `bees.ts:575-605`).
- Per-site occupancy history for the recap is engine state that does not exist.
- Honey grade and settlement remain engine authority (`apiary-quality.ts:128-180`).
