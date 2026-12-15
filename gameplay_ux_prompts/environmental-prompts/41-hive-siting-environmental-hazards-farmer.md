# Hive-siting-environmental-hazards farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/41-hive-siting-environmental-hazards-farmer.md`. Focus: the Guided Farm experience of scouting apiary sites, reading hazard scores and relocating hives.

## Player fantasy

You are choosing where a colony will live for years. You walk the candidate sites - this one under the sprayer's flight path, that one beside the stock route, the far one with clean water - and you feel the choice before the score confirms it. Then you move a hive and watch the colony settle.

## Goals

- **Scout clearly:** candidate sites with their scores and hazard breakdowns, not one opaque number.
- **Show hazards:** stock routes, sprayer traffic, water points and sensitive neighbours, each with its penalty.
- **Respect neighbours:** distance to a sensitive neighbour should be visible and connected to standing.
- **Move deliberately:** relocation with travel stress and timing, and the old site's hazards cleared or carried.
- **Show drift:** drift exposure at each site under the prevailing wind.
- **Connect to honey:** hazards should reduce colony strength and saleable honey.
- **Learn:** the season recap compares sites.

## Where it appears

- **Guided Farm:** the Apiary desk Site scout map, the site score card, the relocation dialog and the hive detail.
- **Guided Farm:** Journal alerts when a hazard appears near a hive and after a relocation.
- **Manual:** `get_apiary_quality`, `get_field_status`, and the `manage_bees` place and reposition forms.
- **AI cockpit:** the apiary job view with site inputs, scores, the move call and its deltas.

## Core loop

1. **Notice** a hazard card or a low site score.
2. **Choose** to stay, move within the farm, or pick a new site.
3. **Confirm** with the score breakdown, move stress, distance and season timing.
4. **See** the result: the hive at the new site, the hazards cleared, the colony settling.
5. **Plan** ahead: keep the site clear of spray windows and stock rotations.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout sites | Site scout | - | Candidate sites with score and hazards |
| Read a site | Site card | Site | Breakdown: stock, sprayer, water, neighbours, drift |
| Place a hive | Apiary desk > Place | Hive, site | Site score preview; hive placed |
| Move a hive | Hive card > Move | Hive, site | Move stress, days to settle, new exposure |
| Check neighbours | Site card > Neighbours | Site | Nearest sensitive neighbour and distance |
| Check water | Site card > Water | Site | Water point distance and setback state |
| Review the season | Season recap | - | Site outcomes |

- Hive and site fields are pickers: each hive shows its current site, and each candidate site shows its total score and worst component beside it, so a choice is never made from an id.
- The relocation dialog shows distance (m), move stress (days to settle) and the score before versus after in one summary before Confirm; it carries the season-timing note.
- Map overlays are checkbox-labelled toggles that also work as plain lists, and the site list is the primary control for keyboard and screen-reader players.

## Screens and panels

- **Site scout map:** candidate pins, hive pins, and overlay toggles for stock routes, sprayer routes, water points and sensitive neighbours.
- **Site score card:** the total with a component bar - stock, sprayer, water, neighbours - each number labelled and the worst component highlighted.
- **Drift exposure card:** a wind rose with the drift direction and an exposure estimate per hive.
- **Relocation dialog:** from and to sites, distance, move stress, best-season note, and the score change.
- **Hive detail:** current site, hazards, colony strength, and a "hazard near" badge.
- **Season recap:** each site with days occupied, colony outcome and honey.
- **Empty state:** "No candidate sites yet. Scout near water and away from sprayer routes."

## Feedback and consequences

- **Before commitment:** the score breakdown, the drift estimate with wind uncertainty, move stress, and the neighbour distance.
- **After commitment:** the new site score, the colony stress, the hazards cleared, and journal lines.
- **Warnings:** a spray window opening near the hive, a stock route in season, a neighbour complaint risk, a low score.
- **Never hide:** that the score is a weighted estimate, or that a move costs the colony recovery days.
- **The deal is visible before commitment:** the relocation preview shows the score change component by component, the move stress in days, the distance and the season note before the move is confirmed.
- **In-dialog receipt:** after the move, the same dialog reports the new site, the settle period, the hazards cleared and the journal line - not a toast over a closed map.

## Progression and unlocks

- **New player:** place the first hive with stock and sprayer penalties shown.
- **Mid game:** water points and neighbours, then relocation.
- **Later:** drift forecasting, certification buffers, and multi-site comparison.

## Failure and recovery

- "This site is beside a stock route: colony disturbance is high." -> The score card shows it before placement.
- "Moving now would cross the honey flow; the colony will take N days to recover." -> Move anyway or wait.
- "No water source within range of this site." -> The water row offers the nearest source.
- "Site information is unavailable for this parcel." -> Honest unavailable state.

## Workers and automation

- Hive moves are work orders with a crew and a vehicle; the queue shows the move day and the settle period.
- The crew panel shows who is available and what the move waits on.
- A "best site" helper can rank candidates, with its reasoning shown and every pick overrideable.

## Accessibility and comfort

- Scores are numbers plus words ("poor", "fair", "good"), never color alone.
- Distances in m, wind in km/h, honey in kg.
- The map has a list alternative of sites with their hazards.
- Overlays are keyboard toggleable and labelled.
- Reduced motion: the map does not pan automatically; the move does not animate.
- Each site card has a screen-reader summary.
- The relocation dialog traps focus while open, Escape closes it before commit, and focus returns to the hive card after.
- At 360 px the score breakdown stacks under the total with no horizontal overflow, and each score's accessible name includes its word level ("fair"), matching the visible text; 44 px targets on the map pins.

## Player mental model and learnability

- **Prerequisites:** bees forage within a radius, drink water, and are disturbed by livestock and sprays.
- **Likely misconception:** "Any flat, sunny spot is a good apiary." The score card's four components show what actually matters.
- **First success:** move one hive from a bad site to a good one and see the colony settle.
- **Teaching order:** stock route -> sprayer route -> water -> neighbours -> drift -> relocation.
- **Safe practice:** Practice mode; placement is previewed and a move is reversible.

## Usability risks

- **Trust risk: the single score hides a lethal component** - prevention: always show the breakdown and the worst row; recovery: the detail explains each.
- **Moving during flow without noticing** - prevention: the dialog shows the season and the recovery days; recovery: the hive card tracks settling.
- **A stale site state after placement** - prevention: the site card refreshes after the move; recovery: re-open the hive detail.
- **Assuming a water point is safe** - prevention: the water row shows distance and setback state.
- **An unavailable hazard component reads as zero penalty** - prevention: the row says "unknown" with its reason and the total is marked provisional; recovery: scout the site again to fill it.
- **The relocation dialog has no way back** - prevention: Cancel and Escape both return to the hive detail with focus restored; recovery: the journal keeps any move that posted.

## Emotional experience and pacing

- **Before:** a scout's curiosity.
- **During:** weighing trade-offs with a little protective worry.
- **After:** confidence when the score explains the gut feeling; a pang when a move stresses the colony.
- **Peak and ending:** the peak is a hive settled at a clean site; the ending is the site comparison. Remove: the feeling that siting is arbitrary.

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
- [ ] No raw tool name, JSON or site/hive id appears on a player surface; the relocation dialog shows score before and after, stress and distance before commitment and ends in a receipt.
- [ ] Every score component is a bounded number with a word level, and an unknown component is labelled, never counted as zero.
- [ ] Site and hive choices are pickers with context (current site, worst hazard), and the map's information is equally available as a list.
- [ ] The site card and relocation dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a move updates the hive's site, starts the settle period, and the score breakdown reconciles with the total.

## Core dependencies (out of scope)

- Siting penalties, drift deposition, sensitive-neighbour and water-setback checks, and colony drift exposure are engine-owned.
- The site kind persisted by placement, and a full-season siting profit comparison, are engine work; the UI shows the site it is given.
- Honey grade and settlement remain engine authority.
