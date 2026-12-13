# Hive siting environmental hazards - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/41-hive-siting-environmental-hazards-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine already scores hive siting hazards, drift exposure and neighbour proximity and publishes them through `assess_hive_siting` and the apiary observation, but the dashboard has no Apiary desk, site scout, site score card, drift card, relocation dialog or hive detail; apiary data reaches the player only as generic records in the Animals tab and one Apiary channel panel on the Neighbours desk.

## What the prompt asks for

- Scout candidate sites with a score and a hazard breakdown, not one opaque number.
- Show stock routes, sprayer traffic, water points and sensitive neighbours, each with its penalty.
- Make distance to a sensitive neighbour visible and connect it to standing.
- Move hives deliberately: travel stress, timing, and the old site's hazards cleared or carried.
- Show drift exposure at each site under the prevailing wind.
- Connect hazards to colony strength and saleable honey.
- Teach with a season recap that compares sites.
- Guided Farm surfaces: Apiary desk site scout map, site score card, relocation dialog, hive detail, journal alerts.
- Manual: `get_apiary_quality`, `get_field_status`, `manage_bees` place and reposition.
- AI cockpit: apiary job view with site inputs, scores, the move call and its deltas.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Candidate sites with scores and hazard breakdown | no | partial | partial | `assess_hive_siting` computes the full assessment (`src/farmbench/tools/registry/quotes.ts:1164-1218`) but returns one aggregate factor, not per-hazard rows; it is not in the guided catalog (`src/_astro/src/game/action-catalog.ts` has no apiary entry) |
| Hazard penalties for stock, sprayer, water, neighbours | partial | partial | partial | `assessHiveSiting` prices stock route, water point and sprayer adjacency with `hazardFactor`, `driftExposureFactor` and `neighbourDistanceKm` (`src/farmbench/engine/apiary-quality.ts:750-800`); the only UI trace is a text alert (`src/farmbench/engine/bees.ts:919-925`) read from the journal |
| Neighbour distance connected to standing | no | partial | no | Nearest sensitive neighbour is computed for drift (`src/farmbench/engine/observe-views.ts:3715-3724`) and standing lives on the Neighbours desk (`src/_astro/src/components/game/neighbours-desk.tsx:285-290`), but nothing joins the two |
| Deliberate relocation with stress and timing | no | partial | partial | `manage_bees` reposition settles cost and health loss (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1225-1390`); `repositionCost` prices distance (`src/farmbench/engine/apiary-quality.ts:634-652`); no guided dialog previews it |
| Drift exposure under prevailing wind | no | partial | no | `driftExposureForPlacement` is projected per colony (`src/farmbench/engine/observe-views.ts:3722-3745`) and returned by `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts:867`) but no component renders `driftGeometry` |
| Hazards reduce colony strength or honey | partial | yes | partial | The bees tick applies the siting assessment to health and hive value (`src/farmbench/engine/bees.ts:1195-1210`); the player sees only the resulting alert, never the cause chain |
| Journal hazard alert and post-move result | partial | n/a | n/a | `apiary:siting` alert text (`src/farmbench/engine/bees.ts:919-925`); move-stress notice from `withHiveMoveStressNotice` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1360`); journal categories have no apiary bucket (`src/_astro/src/game/language.ts:57-73`) |
| Hive detail with current site and "hazard near" badge | no | partial | no | Apiary observation carries `placement`, `sitingHazardFactor`, `driftExposureFactor` and `buyerStanding` (`src/farmbench/engine/observe.ts:1383-1460`), but the Animals desk renders only the herd board (`src/_astro/src/components/game/animals-desk.tsx:46-48, 933-1000`) |
| Season recap compares sites | no | no | no | `buildSeasonRecap` has no apiary or siting section; apiary is only summed into terminal livestock value (`src/_astro/src/game/season-recap.ts:149`) |
| Site scout map with overlays and list alternative | no | n/a | n/a | No apiary map or list exists; the farm board has no apiary layer (`src/_astro/src/components/game/farm-board.tsx`) |
| Accessibility: words plus numbers, units, list alternative, reduced motion | no | no | no | No apiary surface owns these; glossary has no drift or siting entry (`src/_astro/src/game/glossary.ts`) |
| Empty state | no | n/a | n/a | No apiary surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No Apiary desk exists.** The Office tab list has no apiary tab; apiary records are swept into the Animals tab by a name regex (`src/_astro/src/components/game/office-dialog.tsx:69-80`).
- **The Animals desk has no bee content.** It is a herd page, herd board, housing capacity and livestock records (`src/_astro/src/components/game/animals-desk.tsx:631-1098`); colonies have no card of their own.
- **The one siting readout is a warning string.** `Apiary channel` on the Neighbours desk shows scalar apiary fields and up to six contracts (`src/_astro/src/components/game/neighbours-desk.tsx:630-665`); it never shows a site score or its components.
- **The drift geometry is computed and dropped.** The observation builds `driftGeometry` with placement, nearest target, exposure factor and basis (`src/farmbench/engine/observe-views.ts:3722-3745`), and no component reads it.
- **The siting assessment is not itemized for the player.** `assessHiveSiting` returns one hazard code and factor (`src/farmbench/engine/apiary-quality.ts:750-800`); the UI would need each component's contribution to show a worst row.
- **Move stress has no preview.** Health loss, distance cost and settle days are settled inside the tool (`src/farmbench/engine/bees.ts:582`; `registry-livestock-bees-actions.ts:1300-1337`); the player cannot compare "move now" against "wait".
- **The siting penalty is not connected to honey.** The alert says "costing N% of honey and hive value" (`src/farmbench/engine/bees.ts:919-925`) but no surface reconciles colony strength, honey kg and the site.
- **No season comparison.** Nothing records days occupied per site or colony outcome per site (`src/_astro/src/game/season-recap.ts`).
- **No teachable vocabulary.** The glossary defines Setback for manure or spray only (`src/_astro/src/game/glossary.ts:408-415`); drift, stand and forage radius are undefined.

## Proposed UX

- **Apiary desk** (its own Office tab, or the first section of Animals when colonies exist): a colony list with health, honey kg, current site and a hazard chip. One layer down is the hive detail.
- **Site scout map** with a list alternative: candidate pins scored, hive pins placed, and labelled overlay toggles for stock routes, sprayer routes, water points and sensitive neighbours. Overlays are keyboard toggleable and each carries a text legend.
- **Site score card:** the total in words and number, then four component rows - stock, sprayer, water, neighbours - each with its own penalty and the worst row visually first. The card states that the score is a weighted estimate.
- **Drift exposure card:** a wind rose with the prevailing direction, the colony's exposure factor and an uncertainty line for wind speed.
- **Relocation dialog:** from and to sites, distance in km, move cost, colony health loss, days to settle, best-season note, and the score change. Confirm is a two-step commit because the move is expensive and stresses the colony.
- **Hive detail:** current site, hazard badge, colony strength, honey kg, and a link to the site card.
- **Journal hazard card:** "Hive H-1 is on the stock route: 25% honey and hive value at risk" with the enabling verb `Move hive`.
- **Season recap section `Apiary sites`:** each site with days occupied, colony outcome and honey, plus one sentence of judgment.
- **Empty state:** "No colonies yet. Place your first hive near bloom, away from sprayer routes and stock lanes."
- **Primary flow:** notice the hazard chip -> open the hive -> read the score breakdown and drift -> open the relocation dialog -> compare stress and season timing -> confirm -> watch the colony settle -> read the recap.

## Data and server needs

- Type the apiary desk slice: it is currently `readonly apiary?: unknown` (`src/_elysia/app/src/protocol.ts:936`) filled generically in `buildDesks` (`src/_elysia/app/src/sessions/observation.ts:628`).
- Persist or project the per-component siting assessment (stock, sprayer, water, neighbour) rather than only `sitingHazardFactor`; the engine computes the components in `assessHiveSiting` (`src/farmbench/engine/apiary-quality.ts:750-800`).
- Expose `driftGeometry` and the nearest sensitive neighbour with its standing in the typed apiary view (`src/farmbench/engine/observe-views.ts:3715-3745`).
- Add a move preview for `manage_bees action:reposition`: distance, cost, health loss and settle days before commit, reusing `repositionCost` (`src/farmbench/engine/apiary-quality.ts:634-652`) and `hiveMoveStress` (`src/farmbench/engine/bees.ts:582`).
- Add the apiary verbs to the guided catalog (`manage_bees`, `assess_hive_siting`) so the Guided path is not a dead end; today the catalog has no apiary entry (`src/_astro/src/game/action-catalog.ts`).
- For site history in the recap, the engine must retain occupancy per site; that is not in current state (`src/farmbench/engine/state` has only the apiary seam).

## Accessibility

- Keyboard path: Animals/Apiary tab -> colony list -> hive detail -> site card -> relocation dialog -> confirm; focus returns to the hive row on close.
- Scores are numbers plus words ("poor", "fair", "good"), never colour alone; the worst component carries an icon and its name.
- Distances in m or km, wind in km/h, honey in kg; all figures use tabular numerals and estimates carry an `estimate` label.
- The map has a list alternative of sites with their hazards, and every overlay is a labelled toggle.
- Reduced motion: the map does not pan automatically and a relocation does not animate the pin.
- Each site card has a screen-reader summary sentence built from the same numbers.

## Player mental model and learnability

- **Prerequisites:** bees forage within a radius, drink water, and are disturbed by livestock and sprays.
- **Likely misconception:** "Any flat, sunny spot is a good apiary" - the score card's four components exist to show what actually matters.
- **First success:** move one hive from a hazardous site to a clean one and watch the hazard chip clear and health tick up.
- **Teaching order:** stock route -> sprayer route -> water -> neighbours -> drift -> relocation, each introduced when the player first has that hazard.
- **Safe practice:** practice mode; placement is previewed and a move is reversible, so the first relocation is a lesson, not a loss.

## Usability risks

- **Trust risk: the single score hides a lethal component** - prevention: always show the breakdown and the worst row; recovery: the detail explains each component in plain words.
- **Moving during the honey flow without noticing** - prevention: the dialog shows the season and recovery days before confirm; recovery: the hive card tracks the settling period.
- **A stale site state after placement or a move** - prevention: the site card refreshes from the settled observation; recovery: re-open the hive detail, which re-reads the seam.
- **Assuming a water point is a safe site** - prevention: the water row shows distance and the hazard it carries; recovery: the score card re-ranks the site after the move.

## Emotional experience and pacing

- **Before:** a scout's curiosity - where would this colony live?
- **During:** weighing trade-offs with a little protective worry as the score and the stress number disagree.
- **After:** confidence when the score explains the gut feeling; a pang when a move stresses the colony.
- **Peak and ending:** the peak is a hive settled at a clean site; the ending is the site comparison. Remove the feeling that siting is arbitrary.

## Juice and feedback moments

- **Site scout reveals a hazard** (level 2): the overlay draws over the map and the score drops with the reason; reduced motion: overlay and number only; sound: none.
- **Relocation completes** (level 2): the hive pin lands on the new site and the stress chip starts; reduced motion: pin only; sound: a truck door, opt-in.
- **First calm week at the new site** (level 3): the colony card clears its hazard badge and strength ticks up; reduced motion: final values; sound: a soft bee hum, opt-in.

## Open questions

- Should the player see every hazard overlay from the start, or discover them by scouting?
- How far should move stress go before relocating feels punishing?
- Is a single score useful at all, or should siting always be a trade-off table?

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

## Core dependencies (out of scope)

- Siting penalties, drift deposition, sensitive-neighbour and water-setback checks, and colony drift exposure are engine-owned (`src/farmbench/engine/apiary-quality.ts:750-820`).
- The site kind persisted by placement, and a full-season siting profit comparison, are engine work; the UI shows the site it is given.
- Honey grade and settlement remain engine authority (`src/farmbench/engine/apiary-quality.ts` grading path).
