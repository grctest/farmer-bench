# Hive siting and environmental hazards - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/41-hive-siting-environmental-hazards-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Apiary desk already has a dedicated "Siting" tab that renders each hive's published `sitingHazardFactor`, `driftExposureFactor`, nearest-target distance, water and drift basis (`src/_astro/src/components/game/apiary-desk.tsx:735-819`), with the same factors mirrored as hive fact rows (`:176-187`) and parsed from the observation (`src/_astro/src/game/apiary-plan.ts:23-24`, `:59-60`, `:192-199`, `:280-285`). There is no candidate-site scout map, no component score breakdown (stock, sprayer, water, neighbours), no wind rose, no relocation dialog with before/after score, distance, move stress or settle days, and no season site comparison. The action surface is a generic "Manage bees" chore plus filtered QuickActions (`src/_astro/src/game/action-catalog.ts:1097-1103`; `apiary-desk.tsx:807-815`).

## What the prompt asks for

- A site scout map with candidate pins, hive pins and labelled, keyboard-toggleable overlays for stock routes, sprayer routes, water points and sensitive neighbours.
- A per-site score with a component bar for stock, sprayer, water and neighbours, each number labelled and the worst row highlighted.
- A drift-exposure card with a wind rose, drift direction and an exposure estimate per hive under wind uncertainty.
- A relocation dialog that previews distance (m), move stress in days to settle, the score before vs after and a season-timing note.
- Pickers for hives and sites that show current site and worst hazard beside each option, never an id.
- Honest "unknown" for an unpublished hazard component, with the total marked provisional.
- Neighbour distance tied to standing, and a water setback state on the water row.
- Journal alerts when a hazard appears near a hive and after a relocation.
- Work orders for moves with crew, vehicle and settle period; a "best site" helper whose reasoning is shown and every pick overrideable.
- A season recap that compares sites by days occupied, colony outcome and honey.
- An empty state and 360 px / axe-clean layout with a list equivalent of the map.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card, fact row or form; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dedicated siting surface | partial | no | no | "Siting" tab renders one card per hive, not candidate sites (`apiary-desk.tsx:35`, `:735-819`) |
| Total site score with components | no | no | no | Only multiplicative factors, no score or breakdown (`apiary-desk.tsx:767-799`) |
| Stock / sprayer / water / neighbour hazards | no | partial | no | No hazard rows; water appears only as litres (`apiary-desk.tsx:792-797`) |
| Worst component highlighted | no | no | no | No component rows exist to highlight (`apiary-desk.tsx:767-799`) |
| Siting hazard factor | partial | partial | partial | Published factor shown as `×n` or "not published" (`apiary-desk.tsx:176-181`, `:770-775`; `apiary-plan.ts:280-282`) |
| Drift exposure factor + geometry | partial | partial | partial | Factor, nearest-target km and basis text (`apiary-desk.tsx:183-187`, `:783-805`; `apiary-plan.ts:192-199`, `:283-285`) |
| Wind rose with uncertainty | no | no | no | Drift basis is prose only (`apiary-desk.tsx:800-805`) |
| Relocation preview (score, stress, distance, timing) | no | no | no | QuickActions open a generic action, no preview (`apiary-desk.tsx:807-815`) |
| Hive/site pickers with context | partial | partial | no | QuickActions pass `colonyId`; pickers generally append ids to labels (`apiary-desk.tsx:813`; `entity-options.ts:154`, `:200`) |
| Map overlays + list equivalent | no | no | no | Farm board draws fields, herds, buildings and apiary cards, no hazard overlays (`farm-board.tsx:476-581`) |
| Neighbour standing link | no | partial | no | Buyer standing is a hive fact, not a neighbour distance (`apiary-desk.tsx:171`) |
| Move work order with settle period | no | partial | no | Generic actions only (`action-catalog.ts:1097-1103`) |
| Hazard-near / relocated journal alerts | no | partial | no | Generic journal tabs, no siting notice (`journal-panel.tsx:39`, `:99`) |
| Season site comparison | no | no | no | Apiary recap reports colonies, honey kg, withdrawals (`season-recap.ts:1001-1035`) |
| Empty state | yes | no | no | "No hives to site yet. Place a hive near water and away from spray routes." (`apiary-desk.tsx:746-755`) |

## Gaps

- **No candidate sites.** The Siting tab iterates hives, not sites; there is nothing to scout or compare before placement (`apiary-desk.tsx:757-818`).
- **Factors are not a decision table.** A bare `×1.3` hazard and `×0.8` drift cannot tell the player which hazard dominates or what a move would fix (`apiary-desk.tsx:770-782`).
- **Drift has no wind story.** The geometry provides placement, nearest target distance and a basis string, but no direction, wind speed or uncertainty (`apiary-plan.ts:192-199`; `apiary-desk.tsx:800-805`).
- **No relocation deal.** QuickActions filter place/move/reposition verbs but open the generic dialog with no staged before/after score, distance, stress or season note (`apiary-desk.tsx:807-815`; `action-dialog.tsx:115`, `:476-506`).
- **No map overlays.** The farm board is a card board for fields, herds, buildings and apiary, with hover/focus inspect lines but no spatial hazard layer (`farm-board.tsx:476-581`).
- **Unknown factors are omitted, not labelled.** A missing `sitingHazardFactor` renders "not published" on the siting tab but is simply absent from the hive fact grid (`apiary-desk.tsx:176-181`, `:770-775`).
- **Raw ids on surface.** Hive cards print `hive.colonyId` verbatim and pickers append ids to labels (`apiary-desk.tsx:760-762`; `entity-options.ts:154`, `:200`).
- **No site learning.** The apiary recap has no site, days-occupied or colony-outcome comparison (`season-recap.ts:1001-1035`).
- **AI trace lacks an apiary domain.** Bee calls group under `other`, so siting moves cannot be filtered in the cockpit (`decision-trace.ts:5-103`).

## Proposed UX

- **Site scout as a panel on the Apiary desk**, not a new desk. A two-pane view: a site list on the left (primary control, keyboard and screen-reader first) and a small schematic map on the right. Each site row shows total score, word level and its worst component. Overlays for stock route, sprayer route, water point and sensitive neighbour are labelled checkboxes that also filter the list; the list stays readable with all overlays off.
- **Site score card.** Reuse `MetricGauge` and `StatusCard` from the shared `game-ui` kit (`game-ui.tsx:138`, `:624`): total plus a component bar for stock, sprayer, water and neighbours, each labelled with a number and word, worst row highlighted by icon + text, never colour alone. An unpublished component reads "unknown - scout again" and the total is tagged provisional.
- **Drift exposure card.** A wind rose or, when no geometry is published, a plain direction + speed band with an exposure estimate per hive. Keep the existing `basis` text as the explanation line (`apiary-desk.tsx:800-805`).
- **Relocation flow through the action dialog.** Reuse the **action dialog** with hive and site pickers showing current site and worst hazard beside each option, then a Review block: distance (m), move stress (days to settle), score before → after component by component, and the season/honey-flow note. Confirm is a named button; the receipt stage keeps the new site, settle period, hazards cleared and the journal link (`action-dialog.tsx:115`, `:1043-1082`).
- **Work orders and crew.** Show the move as a **plan queue** work order with crew and vehicle, and expose who is free in the **crew panel**; a move that would take a committed operator shows why.
- **Best-site helper.** Present it as a **suggestion** with its component reasoning visible and every pick overrideable, using the existing suggestion card pattern (`suggestions-panel.tsx`).
- **Journal and recap.** Post "hazard near hive" and "hive relocated" as structured **journal/inbox** lines; add a site-comparison block to the **season recap** with days occupied, colony outcome and honey, using only published outcomes (`season-recap.ts:1001-1035`).
- **Empty state.** Existing no-hives copy is already correct; extend it to "No candidate sites yet. Scout near water and away from sprayer routes."

## Data and server needs

- Candidate sites with a total score, per-component penalties and a worst-component flag; the observation currently publishes only per-hive multiplicative factors (`apiary-plan.ts:59-60`, `:280-285`).
- Stock-route, sprayer-route, water-point and sensitive-neighbour geometry with distances and setback states.
- Wind direction/speed band and a per-hive exposure estimate with an uncertainty basis; only placement, nearest-target distance and a basis string exist today (`apiary-plan.ts:192-199`).
- Move stress in days, distance in metres, season timing note and a settle-period end day.
- Per-site days occupied, colony outcome and honey for the recap; the recap currently only sums hive honey kg (`season-recap.ts:1001-1035`).
- Redaction/privacy: neighbour identities and contact details stay behind the desk; show a category, distance and standing effect. Replace id-bearing picker labels with names plus metadata (`entity-options.ts:154`, `:200`, `:377`).

## Accessibility

- Keyboard path: Siting tab → site list → overlay checkboxes → hive/site pickers → relocation Review → Confirm → receipt, with focus returning to the hive card; the shared dialog already traps focus and handles Escape (`action-dialog.tsx:264-285`).
- Scores are number + word ("poor / fair / good"), distances in m, wind in km/h, honey in kg; tabular figures throughout.
- Map information is equally available as a list; overlays are labelled toggles with a visible checked state; reduced motion keeps the map static and the move unanimated.
- Accessible names match visible content: "siting hazard fair, factor 1.3"; an unknown component is announced as unknown, never zero.
- 44 px targets on map pins and picker rows; at 360 px the score breakdown stacks under the total with no horizontal overflow; site card and relocation dialog are axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** bees forage within a radius, need water and are disturbed by livestock and sprays.
- **Likely misconception:** "Any flat, sunny spot is a good apiary." The four component rows make the real trade-off visible instead of hiding it in one number.
- **First success:** move one hive from a bad site to a good one and see the colony settle and the hazard badge clear.
- **Teaching order:** stock route → sprayer route → water → neighbours → drift → relocation → season comparison.
- **Safe practice:** Practice mode; placement previewed and a move reversible before Confirm, with the settle period explained.

## Usability risks

- **A single score hides a lethal component** - prevention: always show the breakdown and highlight the worst row; recovery: the detail explains each component.
- **Moving during the honey flow is missed** - prevention: the dialog shows season and recovery days; recovery: the hive card tracks settling.
- **Unknown component reads as zero penalty** - prevention: the row says "unknown" and the total is provisional; recovery: scout the site again.
- **Stale site state after a move** - prevention: refresh the site card after the move; recovery: reopen the hive detail.
- **Trust risk: the drift factor looks measured** - prevention: show its basis and uncertainty band; recovery: the night log records the actual exposure.
- **Relocation dialog has no way back** - prevention: Cancel and Escape both return to the hive detail with focus restored; recovery: the journal keeps any move that posted.
- **Disabled site with no reason** - prevention: unavailable sites carry a visible reason such as "beside stock route" on the picker row; recovery: the list keeps them visible and sorted last.

## Emotional experience and pacing

- **Before:** a scout's curiosity and a sense of place.
- **During:** weighing trade-offs with protective worry; the score explains the gut feeling.
- **After:** confidence in a clean site, with a small pang when a move stresses the colony.
- **Peak and ending:** a hive settled at a clean site; the season site comparison. Remove the feeling that siting is arbitrary.

## Juice and feedback moments

- **Scout reveals a hazard** (level 2): the overlay draws and the score drops with its reason; reduced motion: overlay and number only; sound: none.
- **Relocation completes** (level 2): the hive pin lands and the stress chip starts; reduced motion: pin only; sound: a truck door, opt-in.
- **First calm week at the new site** (level 3, earned): the hazard badge clears and strength ticks up; reduced motion: final values; sound: a soft bee hum, opt-in.

## Open questions

- Should all hazard overlays be visible from the start, or discovered by scouting?
- How much move stress before relocation feels punishing rather than realistic?
- Is a single score useful at all, or should siting always present a trade-off table?

## Acceptance criteria

- [ ] A student can complete the core task without JSON, raw ids or tool names.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Candidate sites show a score with each hazard component and a worst row.
- [ ] Stock, sprayer, water and neighbour hazards each affect the site view.
- [ ] Drift exposure varies by site and shows wind uncertainty or an honest unavailable state.
- [ ] Relocation previews score change, move stress, distance and season timing, and ends in a receipt.
- [ ] Hazards reduce colony strength or honey only where the engine publishes them.
- [ ] The season recap compares site outcomes.
- [ ] Site and hive pickers carry context; the map's information is equally available as a list.
- [ ] Every score component is bounded with a word level; an unknown component is labelled, never zero.
- [ ] Site card and relocation dialog have no horizontal overflow at 360 px and are axe serious/critical clean.
- [ ] A test names the behaviour: a move updates the hive's site, starts the settle period and the score breakdown reconciles with the total.

## Core dependencies (out of scope)

- Siting penalties, drift deposition, sensitive-neighbour checks, water setbacks and colony drift exposure are engine authority.
- Site kind persisted by placement and a full-season siting profit comparison require engine/observation work; the UI shows the sites it is given.
- Move stress, distance and settle timing are engine data; the UI never invents a recovery day.
- Honey grade and settlement remain engine authority.
