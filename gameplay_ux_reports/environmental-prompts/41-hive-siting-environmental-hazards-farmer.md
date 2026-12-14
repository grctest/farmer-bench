# Hive siting environmental hazards - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/41-hive-siting-environmental-hazards-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the new Apiary desk ships a per-hive Siting tab (placement, water stress, siting hazard, drift exposure, nearest-target distance, water litres, drift basis and an action slot) plus a hive detail with the same factors, but there is still no candidate-site scout, no per-hazard score breakdown, no relocation preview with move stress or timing, no wind uncertainty and no site-comparison recap.

## What the prompt asks for

- Scout candidate sites with a score and a hazard breakdown, not one opaque number.
- Show stock routes, sprayer traffic, water points and sensitive neighbours, each with its penalty.
- Make the nearest sensitive neighbour distance visible and connect it to standing.
- Move hives deliberately: travel stress, timing, and the old site's hazards cleared or carried.
- Show drift exposure per site under the prevailing wind, with uncertainty.
- Connect hazards to colony strength and saleable honey.
- Teach with a season recap that compares sites.
- Guided Farm surfaces: Apiary desk site scout map, site score card, drift card, relocation dialog, hive detail, journal alerts.
- Manual: `get_apiary_quality`, `get_field_status`, `manage_bees` place and reposition forms.
- AI cockpit: apiary job view with site inputs, scores, the move call and its deltas.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Apiary desk and hive list | yes | n/a | n/a | BEE tile `farm-board.tsx:324-361` opens the tab via `GameScreen.tsx:854-857`; tab registered `office-dialog.tsx:80-85,202`; desk `apiary-desk.tsx:861-951` |
| Hive detail with current site and hazard factors | yes | partial | partial | Fact grid `apiary-desk.tsx:95-195` (placement, standing, siting hazard, drift exposure) and Siting cards `734-821`; Manual `get_apiary_quality` `foundation.ts:1123-1133` |
| Candidate sites with a score and hazard breakdown | no | partial | partial | `assess_hive_siting` takes a site kind and returns one aggregate factor plus a code (`quotes.ts:1164-1196`, `apiary-quality.ts:750-802`); the desk has no candidate list |
| Per-hazard rows for stock, sprayer, water, neighbours | partial | partial | partial | Engine prices one dominant hazard (`apiary-quality.ts:756-801`); the desk shows only `×factor` (`apiary-desk.tsx:766-798`), never the hazard name or its penalty |
| Nearest sensitive neighbour distance | partial | partial | partial | Farm-wide nearest distance `observe-views.ts:3712-3721` shown per hive `apiary-desk.tsx:783-789`; buyer standing appears separately at `apiary-desk.tsx:168` |
| Drift exposure under the prevailing wind | partial | partial | partial | Placement basis and factor `observe-views.ts:3722-3737`; the apiary drift readout has no wind fields `observe-views.ts:498-504`; `drift.exposureFactor` is parsed `apiary-plan.ts:199` but never rendered |
| Deliberate relocation with stress and timing | partial | partial | partial | `manage_bees action:plan_move` `registry-apiary-upkeep.ts:168-245`; cost and health loss settle inside the tool `registry-livestock-bees-actions.ts:1294-1339`; no preview, and no settle-days field exists (`bees.ts:575-605`) |
| Water point distance and setback | no | no | no | Only litres and a stressed chip `apiary-desk.tsx:791-796`, `apiary-plan.ts:276-279` |
| Hazards reduce colony strength or honey | partial | yes | partial | Siting hazard scales nectar flow, forage weather and hive value `bees.ts:1256-1329,1544-1550`; the desk shows the resulting health and honey without the cause |
| Journal hazard alert and post-move result | partial | n/a | n/a | `apiary:siting` alert `bees.ts:917-925`; move-stress notice `registry-livestock-bees-actions.ts:1360-1365`; no siting card with a verb |
| Season recap compares sites | no | no | no | The recap money row only sums terminal apiary value `season-recap.ts:139-153` |
| Site scout map with overlays and a list alternative | no | n/a | n/a | No hive pins or overlays; the farm board has only the BEE entry tile `farm-board.tsx:324-361` |
| Accessibility: words plus numbers, units, list alternative, reduced motion | partial | n/a | n/a | Text chips, `dl` facts, km/L/kg units and "not published" fallbacks `apiary-desk.tsx:83-92,766-804`; no severity words and no siting glossary |
| Empty state | yes | n/a | n/a | `apiary-desk.tsx:388-390` and `748-751` |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No candidate-site scout or site list.** The Siting tab only renders existing hives (`apiary-desk.tsx:734-821`); there is no "what if I sited here" surface at all.
- **No site score card.** The desk shows a placement chip and two multipliers, never a total, component rows or a worst row (`apiary-desk.tsx:759-798`).
- **The per-hazard breakdown is not published.** `assessHiveSiting` collapses stock, water and sprayer to one code and one `hazardFactor` (`apiary-quality.ts:750-802`); neighbour distance only scales proximity (`apiary-quality.ts:804-812`), so there is no fourth component to show.
- **Nearest target is farm-wide, not per site.** One minimum across sensitive neighbours is computed and reused for every hive (`observe-views.ts:3712-3721,3730`), so the Siting card implies a per-hive distance it does not have.
- **Drift basis is a fixed placement sentence.** It carries no wind direction, speed or uncertainty (`observe-views.ts:3728-3737,498-504`).
- **Two different drift numbers, one basis.** The card shows `driftExposureFactor` (`apiary-desk.tsx:776-781`), the engine's spray-drift value (`bees.ts:1210-1222`), while the basis text explains the placement-based `driftGeometry`; `driftGeometry.exposureFactor` is parsed (`apiary-plan.ts:199`) and never rendered.
- **The Siting tab action row is dead.** The `/place|move|repos|site/` filter (`apiary-desk.tsx:807-811`) never matches "manage_bees Manage bees", so the row prints "No apiary actions are available." (`apiary-desk.tsx:282-285`); the colony prefill (`apiary-desk.tsx:290-296`) is only reachable from the Hives detail (`apiary-desk.tsx:358`).
- **No relocation dialog or preview.** Cost, hours, health loss and the stress notice are returned only after commit (`registry-livestock-bees-actions.ts:1294-1304,1333,1360-1365`).
- **No days-to-settle or season-timing model exists**, so even a new dialog could not show it today (`bees.ts:575-605`).
- **Siting hazard is not a need or tone.** `hiveNeeds` omits it (`apiary-plan.ts:353-408`), so a hive on a hazardous site can read "steady" and is excluded from `needsAttention` (`apiary-plan.ts:438`) and the BEE attention badge (`farm-board.tsx:349-358`).
- **Hazard-to-honey causation is invisible.** Only the journal alert names the cost (`bees.ts:917-925`); the hive card shows health, honey and the factor without linking them.
- **Water row shows litres, not the nearest water point or setback** (`apiary-desk.tsx:791-796`).
- **Neighbour standing is not joined to the nearest target** - the two facts sit in different cards (`apiary-desk.tsx:168` vs `783-789`).
- **No site history or recap.** The recap only sums terminal apiary value (`season-recap.ts:139-153`).
- **No siting vocabulary.** The glossary defines Setback for manure or spray only (`glossary.ts:407-415`); drift, standoff and sensitive neighbour are undefined.
- **Apiary records appear in both Animals and Apiary tabs** because the Animals kind regex still matches colony/apiary/hive/bee (`office-dialog.tsx:75-79` vs `80-85`, filter `332-337`).
- **Placement choices are not explained.** Only yard, near_bloom and spray_adjacent are accepted (`bees.ts:175`, `registry-livestock-bees-actions.ts:119,1239`), and the form offers no site picker or standoff explanation (`BEE_DRIFT_STANDOFF_M` `bees.ts:197-201`).

## Proposed UX

- **Two-part Siting tab:** a ranked site list above the hive cards, so the player can compare a candidate against the hive's current site without leaving the tab.
- **Site score card:** the total in words and number ("Fair · 62/100 · weighted estimate"), then Stock, Sprayer, Water and Neighbours rows with each penalty, the worst row first, and a note that a single lethal row can be hidden by the average.
- **Drift card per hive:** prevailing wind arrow, the placement standoff (yard 1200 m, near_bloom 450 m, spray_adjacent 90 m, `bees.ts:197-201`), the exposure factor, and an uncertainty line for wind speed and direction.
- **Relocation dialog:** from and to sites, distance, hours and cost (`apiary-quality.ts:635-652`), health loss, settle days (once published), best-season note, before/after hazard, and a two-step confirm.
- **Hazard badge on the hive card:** "Site hazard ×0.25 · sprayer" with a tone, added to `hiveNeeds` so it ranks beside water stress.
- **Water row:** nearest water point distance and setback state; **neighbour row:** nearest sensitive neighbour kind, distance and buyer standing band in one line.
- **Journal card:** "H-1 is on the sprayer route: 15% of honey and hive value at risk" with the `Move hive` verb, not a bare sentence.
- **Season recap section `Apiary sites`:** site, days occupied, colony outcome, honey kg, and one judgment sentence per site.
- **Better empty state:** "No hives to site yet. Place a hive near bloom, away from sprayer routes and stock lanes." - the current copy is close (`apiary-desk.tsx:748-751`).
- **Primary flow:** notice the hazard chip -> open Siting -> read the score card and drift -> open relocation -> compare stress and season -> confirm -> watch the hive settle -> read the recap.

## Data and server needs

- Type the apiary desk slice; it is still `readonly apiary?: unknown` (`protocol.ts:936`) filled generically in `buildDesks` (`observation.ts:628`).
- Publish the per-component siting assessment rather than only code plus `hazardFactor` (`apiary-quality.ts:750-802`).
- Compute nearest sensitive target per hive or site, not once per farm (`observe-views.ts:3712-3721`).
- Add wind direction, wind speed and an uncertainty basis to `ApiaryDriftGeometryReadout` (`observe-views.ts:498-504`).
- Add settle days and a move-preview projection, reusing `repositionCost` (`apiary-quality.ts:635-652`) and `hiveMoveStress` (`bees.ts:582-605`, which today returns only health loss).
- Retain per-site occupancy history for the recap; no state carries it today.
- Add guided catalog definitions for place, reposition and plan_move so the Siting tab has real labelled actions; `DEFINITIONS` has no apiary entry (`action-catalog.ts:1188-1265`) and `manage_bees` arrives only as a specialist fallback.
- Expose the allowed site values and standoffs to the form (`bees.ts:175,197-201`; `registry-livestock-bees-actions.ts:119,1239`).

## Accessibility

- Keyboard path: Farm office -> Apiary tab -> Siting tab -> hive card -> action -> dialog; the tabs already expose `role=tablist/tab/tabpanel` with `aria-selected` and `aria-controls` (`apiary-desk.tsx:903-932`) and hive cards are buttons with `aria-pressed` (`apiary-desk.tsx:209-215`).
- Factors need numbers plus words ("×0.25 · poor") and must never rely on tone colour; the chips carry text but severity is only implied by colour (`apiary-desk.tsx:49-55`).
- Units stay explicit (km, L, kg, °C) with tabular numerals (`apiary-desk.tsx:84-90`); missing values keep the honest "not published" line (`apiary-desk.tsx:770-780`).
- If a scout map is added it needs a list alternative and labelled overlay toggles; today there is no map to make inaccessible.
- Reduced motion: the desk has no animation, so a future relocation pin or settle animation must degrade to final values.
- Each site card needs a screen-reader summary sentence built from the same numbers, and "not published" must be announced as unavailable rather than skipped.

## Player mental model and learnability

- **Prerequisites:** bees forage within a radius, drink water, are disturbed by livestock and sprays, and drift with the wind.
- **Likely misconception:** "Any flat, sunny spot is a good apiary" - nothing on the desk contradicts it today, because there is no component breakdown.
- **First success:** spot a hive with a high siting hazard, move it to a yard, and watch the factor clear.
- **Teaching order:** water stress -> placement chip -> siting hazard -> drift -> nearest neighbour -> relocation; the Siting tab currently front-loads every factor at once.
- **Safe practice:** practice mode; `plan_move` briefs a move and the dialog previews it before commit.

## Usability risks

- **Trust risk: "×0.25" with no hazard name hides which hazard is lethal** - prevention: name the hazard and show its row; recovery: the detail explains each component.
- **Two drift numbers explained by one basis** - prevention: label one as spray drift and one as placement exposure, or merge them; recovery: the basis line names which number it explains.
- **A dead action row in the Siting tab** - prevention: match "Manage bees" or add explicit Place and Move buttons; recovery: fall back to the Hives detail action.
- **Moving during the honey flow without noticing** - prevention: show the season and settle days in the dialog; recovery: the hive card tracks the settling period.
- **Assuming water litres mean water is safe** - prevention: show the water point distance and setback; recovery: re-rank the site after the move.

## Emotional experience and pacing

- **Before:** curiosity about where the colony should live.
- **During:** weighing the factor, the drift basis and the neighbour distance with a little protective worry.
- **After:** confidence when the numbers explain the gut feeling; a pang when the move costs colony health.
- **Peak and ending:** the peak is a hive settled at a clean site; the ending is the site comparison. Remove the feeling that siting is arbitrary - a single unexplained multiplier brings it back.

## Juice and feedback moments

- **Siting tab opens with a hive** (level 1): factor rows settle in as tabular numbers with a one-line basis; reduced motion: instant; sound: none.
- **Hazard chip appears on a hive card** (level 2): the chip rises into the needs row and the BEE tile attention count increments; reduced motion: chip only; sound: none.
- **Relocation completes** (level 2): the placement chip changes and the stress chip starts; reduced motion: final chip; sound: a truck door, opt-in.
- **First calm week at the new site** (level 3): the hazard badge clears and health ticks up; reduced motion: final values; sound: a soft bee hum, opt-in.

## Open questions

- Is one multiplicative factor more honest than a four-row score when the engine only prices one hazard at a time?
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
- [ ] The Siting tab offers Place and Move actions with the colony prefilled.
- [ ] A high siting hazard raises the hive's needs rank and the BEE attention count.

## Core dependencies (out of scope)

- Siting penalties, neighbour proximity, drift exposure and water-setback checks are engine-owned (`apiary-quality.ts:750-821`).
- A true per-component assessment (stock, sprayer, water and neighbours as separate penalties) is engine output; today one code and one factor are produced (`apiary-quality.ts:750-802`).
- Settle days, best-season timing and a move-preview projection are engine work (`hiveMoveStress` returns only health loss, `bees.ts:575-605`).
- Per-site occupancy history for the recap is engine state that does not exist.
- Honey grade and settlement remain engine authority (`apiary-quality.ts:691-743`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No candidate-site scout or site list.** The Siting tab only renders existing hives (`apiary-desk.tsx:734-821`); there is no "what if I sited here" surface at all.
  - **No site score card.** The desk shows a placement chip and two multipliers, never a total, component rows or a worst row (`apiary-desk.tsx:759-798`).
  - **The per-hazard breakdown is not published.** `assessHiveSiting` collapses stock, water and sprayer to one code and one `hazardFactor` (`apiary-quality.ts:750-802`); neighbour distance only scales proximity (`apiary-quality.ts:804-812`), so there is no fourth component to show.
  - **Nearest target is farm-wide, not per site.** One minimum across sensitive neighbours is computed and reused for every hive (`observe-views.ts:3712-3721,3730`), so the Siting card implies a per-hive distance it does not have.
  - **Drift basis is a fixed placement sentence.** It carries no wind direction, speed or uncertainty (`observe-views.ts:3728-3737,498-504`).
  - **Two different drift numbers, one basis.** The card shows `driftExposureFactor` (`apiary-desk.tsx:776-781`), the engine's spray-drift value (`bees.ts:1210-1222`), while the basis text explains the placement-based `driftGeometry`; `driftGeometry.exposureFactor` is parsed (`apiary-plan.ts:199`) and never rendered.
  - **The Siting tab action row is dead.** The `/place|move|repos|site/` filter (`apiary-desk.tsx:807-811`) never matches "manage_bees Manage bees", so the row prints "No apiary actions are available." (`apiary-desk.tsx:282-285`); the colony prefill (`apiary-desk.tsx:290-296`) is only reachable from the Hives detail (`apiary-desk.tsx:358`).
  - **No relocation dialog or preview.** Cost, hours, health loss and the stress notice are returned only after commit (`registry-livestock-bees-actions.ts:1294-1304,1333,1360-1365`).
  - **No days-to-settle or season-timing model exists**, so even a new dialog could not show it today (`bees.ts:575-605`).
  - **Siting hazard is not a need or tone.** `hiveNeeds` omits it (`apiary-plan.ts:353-408`), so a hive on a hazardous site can read "steady" and is excluded from `needsAttention` (`apiary-plan.ts:438`) and the BEE attention badge (`farm-board.tsx:349-358`).
  - **Hazard-to-honey causation is invisible.** Only the journal alert names the cost (`bees.ts:917-925`); the hive card shows health, honey and the factor without linking them.
  - **Water row shows litres, not the nearest water point or setback** (`apiary-desk.tsx:791-796`).
  - **Neighbour standing is not joined to the nearest target** - the two facts sit in different cards (`apiary-desk.tsx:168` vs `783-789`).
  - **No site history or recap.** The recap only sums terminal apiary value (`season-recap.ts:139-153`).
  - **No siting vocabulary.** The glossary defines Setback for manure or spray only (`glossary.ts:407-415`); drift, standoff and sensitive neighbour are undefined.
  - **Apiary records appear in both Animals and Apiary tabs** because the Animals kind regex still matches colony/apiary/hive/bee (`office-dialog.tsx:75-79` vs `80-85`, filter `332-337`).
  - **Placement choices are not explained.** Only yard, near_bloom and spray_adjacent are accepted (`bees.ts:175`, `registry-livestock-bees-actions.ts:119,1239`), and the form offers no site picker or standoff explanation (`BEE_DRIFT_STANDOFF_M` `bees.ts:197-201`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
