# Aquaculture / fish-pond farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/14-aquaculture-fish-pond-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine runs the whole pond cycle (build, stock, grow-out with survival and water pressure, harvest work, graded fish lot, provisional price) and Manual can reach every verb as a specialist tool, but the dashboard has no Ponds card, Pond screen, water gauge, growth timeline or harvest card; `desks.ponds` is an untyped payload no component reads.

## What the prompt asks for

- See the pond: id, acres, days in cycle, survival, water state, fish-weight estimate, feed used, harvest readiness and the next enabling action.
- Build honestly on an owned, unoccupied field: capital cost, structure posting and capacity known before stocking.
- Stock within the per-acre cap, feed and maintain water, and recover from a cash shortfall or a bad pond id.
- Survive the growth window: a 120-day cycle with mortality, health and seasonal effects where care choices matter and idling is visible.
- Harvest cleanly: book the work, meet crew and capacity, and see surviving count, grade and lot id.
- Sell honestly: an itemized ticket, exactly the sold lot consumed, the lien guard and the provisional price shown as provisional.
- Repeat the cycle: restock after harvest and close a second cycle with NAV and cash reconciled.
- A Ponds card and a Pond screen with Water, Stock, Feed, Harvest, Sell and History tabs, plus a 120-day growth timeline.
- Warnings for low oxygen, warm water, low survival, feed out, harvest crew short, maturity not reached and lien active.
- Feeding and water chores, a plan queue, full keyboard path, non-color chips, units, chart summaries, reduced motion and 8th-grade explanations of fingerling, stocking density, survival, harvest order, provisional price and lien.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ponds card and Pond screen with six tabs | no | no | no | `office-dialog.tsx:191-215` maps desks but has no pond desk; the Water & Energy tab only matches pond records generically (`office-dialog.tsx:121-126`) |
| Pond header: id, acres, cycle day, weight estimate, survival, water chips, feed, readiness | no | no | partial | `fishPondStatus` publishes all of these (`animal-enterprises.ts:375-407`), but `desks.ponds` is `unknown` (`protocol.ts:951`) and `view-model.ts:110-128` has no pond tile |
| Build a pond on an owned field with capital and capacity | partial | yes | no | `build_fish_pond` (`crop-animal-expansion.ts:473-478`); no pond verb in `action-catalog.ts`, whose livestock list ends at `poultry-retire` (`action-catalog.ts:707-710`) |
| Stock within the per-acre cap | partial | yes | no | `stock_fish_pond` (`crop-animal-expansion.ts:550`); specialist form with raw inputs |
| Water care, feed, aerate, treat, repair | partial | yes | no | `manage_fish_pond` (`crop-animal-expansion.ts:739-760`); oxygen and disease pressure exist (`animal-enterprises.ts:1040-1046`) but no gauge or trend |
| 120-day growth timeline with survival and estimate band | no | no | partial | `daysGrowing`, `growthDays`, `daysRemaining`, `survivalPct`, `lateHarvestMortalityEstimatePct` (`animal-enterprises.ts:375-432`); no timeline component |
| Harvest work order with crew, capacity and lot id | partial | yes | partial | `harvest_fish_pond` (`crop-animal-expansion.ts:583`); harvest-ready alert (`observe-alerts.ts:1836-1843`); no harvest card |
| Sell with lien guard and provisional badge | partial | partial | partial | `sell_fish` (`crop-animal-expansion.ts:659`); provisional readout (`animal-enterprises.ts:71-105`); generic ticket (`market-depth.tsx:397-457`) |
| Pond warnings as linked cards | partial | partial | partial | Pond alerts are computed (`observe-alerts.ts:1812-1890`) but surface only through the generic Alerts list in `journal-panel.tsx` |
| Tutorial, suggestions and chores for the cycle | no | no | no | `tutorial.ts:70-106` teaches only plant/tend/harvest/sell/day 7; `suggestions.ts:97-330` has no pond branch |

Legend: yes = the mode has a working surface for this requirement; partial = a generic or incomplete surface exists; no = nothing in that mode.

## Gaps

- `src/_astro/src/components/game/office-dialog.tsx` has no Ponds or Aquaculture desk, even though `buildDesks` forwards `ponds` (`observation.ts:627-639`) and `protocol.ts:951` declares the slice.
- `PondObservation` is not projected as a typed view: the pond array lives in the raw observation, and `view-model.ts` models only fields, herds and buildings, so the pond has no map tile or header.
- `src/_astro/src/game/action-catalog.ts` has no `build_fish_pond`, `stock_fish_pond`, `manage_fish_pond`, `harvest_fish_pond` or `sell_fish` entry; every pond verb is a specialist row in `tool-index-dialog.tsx` with raw inputs in `action-dialog.tsx`.
- No growth timeline, water trend, survival gauge or estimate band: `harvestReady` is a boolean and the late-harvest mortality estimate has no visual home.
- No harvest work-order card, lien guard or provisional-price badge; the sale path reuses the generic lot ticket and `grain-sale-wizard.tsx:39` estimate.
- `suggestions.ts`, `tutorial.ts`, `hints.ts` and `glossary.ts` have no pond content; `glossary.ts:329-336` explains a lien but not fingerlings, stocking density or survival.
- The AI cockpit shows pond tool names and error codes in the transcript (`RunDetail.tsx`), but no pond state delta or harvest-work status.

## Proposed UX

- **Ponds card (farmstead map):** a blue-green pond tile anchored to its field with pond id, acres, cycle day, survival band, water chip and readiness badge; selecting it opens the Pond screen.
- **Pond screen header:** pond id, acres, "Day 43 of 120", survival band ("92% survived · band: healthy"), estimated average weight with an "estimate" tag, water chips (oxygen, temperature, clarity), feed reserve and harvest readiness.
- **Water tab:** three readings with icon + word chips, a 14-day trend line with a text summary ("oxygen fell 6 ppm after the hot week"), inlet state and one primary "Aerate" or "Check inlet" verb grounded in the pond action.
- **Stock tab:** fingerlings on hand, per-acre cap meter, stocking cost, feed on hand and a confirm dialog that repeats the cap and "stocking happens once per cycle".
- **Feed tab:** ration choice (plan / under / over), feed cost per day, days of feed left and the effect on growth and survival stated as an estimate.
- **Growth tab:** the 120-day ribbon with today's marker, expected harvest date, survival band, growth-days versus calendar days and a weight band explicitly labeled "estimate until harvest".
- **Harvest tab:** readiness checklist (maturity, season gate, crew, machine capacity), the work-order card with queued/active/complete and its blocking reason, the harvest verb and the resulting lot card with pounds, grade and id.
- **Sell tab:** lot list with pounds and grade, lien chip with release path, provisional price badge and an itemized ticket that names the lot the engine consumed.
- **History tab:** one row per cycle with stocking date, fingerlings, survival, pounds, feed cost, grade and net sale, plus the running NAV.
- **Primary flow:** Ponds card -> Build (field + acres) -> preview capital and capacity -> Stock -> Water care -> Feed -> Growth ribbon -> Book harvest -> Harvest morning -> Sell -> Restock.
- **Empty state:** "No pond yet. Build one on an owned field; a pond needs water and a few acres before it can hold fish."

## Data and server needs

- Replace `DeskViews.ponds?: unknown` (`protocol.ts:951`) with a typed `PondDeskView`: header fields from `fishPondStatus`, water readings, survival band, weight band, feed reserve, harvest order state, lots, lien and provisional price.
- Project `Observation.ponds` and the aquaculture system state into `TurnContext`, including the field id so the map can place the pond tile.
- Map the five pond verbs into `action-catalog.ts` with guided labels, targets (pond / field / lot) and hints so they stop being specialist-only.
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) for build, stock, care and harvest with cost, capacity, expected pounds, grade band, crew requirement and lien state.
- Add `InboxEntryView` entries for the harvest lot and the sale, carrying lot id, pounds and grade.
- Surface lien and provisional-price fields on the sale preview; keep `redactSeeds` so pond ids and lot ids survive redaction.

## Accessibility

- Keyboard path: map -> Ponds card -> pond -> tablist -> dialog -> confirm, with focus trapped and restored (`useFocusTrap` in `action-dialog.tsx:64`).
- No color-only water or readiness state: every chip carries an icon and a word ("oxygen low", not just amber).
- Units everywhere: acres, fingerlings, lb, days in cycle, $/lb, ppm oxygen, degrees C.
- The growth ribbon and water trend have text summaries and a table toggle.
- Reduced motion removes water shimmer and count-ups; the numbers are final and can be skipped.
- 8th-grade copy with glossary entries for fingerling, stocking density, survival, harvest order, provisional price and lien.

## Player mental model and learnability

- **Prerequisites:** fish need clean water and feed; they grow over time and some die; a pond lives on a field; a buyer grades a lot.
- **Likely misconception:** fish grow automatically to a fixed size and the price is final. The growth tab must show survival and a weight band, and the sale ticket must mark the price provisional.
- **First success:** stocking a pond and watching the first week's survival hold.
- **Teaching order:** build -> stock -> water care -> feed -> read growth -> harvest -> sell -> restock.
- **Safe practice:** practice mode with a small pond; harvest can be previewed; a sale can be cancelled before confirm.

## Usability risks

- **The weight estimate is read as the harvest weight** - prevention: the estimate is labeled and shown as a band; recovery: the harvest result shows actual pounds and grade.
- **The provisional price is read as settled** - prevention: a persistent "provisional price" badge on the pond and the ticket; recovery: the settled ticket marks which lines are final.
- **Days in the cycle look idle** - prevention: the ribbon names what is happening (growing, mortality risk, water care) each week; recovery: a care action or a skip-to-next-event control.
- **A sell order is assumed to sell the lot the player picked** - prevention: the ticket names the lot actually consumed and its pounds; recovery: history shows lot id and quantity for every sale.
- **Trust risk - the harvest work order is booked but never runs** - prevention: the harvest card shows queued, active or complete with the reason; recovery: crew assignment or a reschedule action.

## Emotional experience and pacing

- **Before:** quiet anticipation - a pond is a long promise.
- **During:** attentive calm, with a hot week or a low-oxygen morning raising your pulse.
- **After:** relief and pride at harvest; a lesson when survival was poor.
- **Peak and ending:** the harvest morning is the peak; the pond close-out is the ending - show survival, pounds, feed cost and grade. Remove emptiness: the growth window must always show a reason to check in.

## Juice and feedback moments

- **Stocking** (level 2): fingerlings ripple across the pond card and the cycle day starts; reduced motion: static count; sound: a soft splash, opt-in.
- **Harvest morning** (level 3): the net count settles into pounds and the lot card appears; reduced motion: final numbers; sound: a net and water swell, opt-in.
- **First fish sale** (level 2): the ticket lines settle and the net counts to the final value; reduced motion: final ticket; sound: a coin settle, opt-in.
- **Low oxygen warning** (level 2): a calm amber card with the reading and the care action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Is one pond enough for a whole season, or does the cycle need a second pond to keep a year busy?
- How much water chemistry should the player manage - three readings or one "water health" band?
- Should fish be sold only at harvest, or can they be sold live at partial weight?
- How should the game teach a 120-day wait without a "skip" that hides the mortality risk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Building requires an owned, unoccupied field and shows capital and capacity.
- [ ] Stocking respects the per-acre cap and is one-time per cycle.
- [ ] The growth timeline shows day, survival and a clearly labeled weight estimate.
- [ ] Harvest requires the work order, crew and maturity gate, and mints one lot with an id.
- [ ] The sale ticket names the lot consumed and marks the provisional price.
- [ ] The lien guard is visible before a sale is attempted.
- [ ] A second cycle can be stocked after harvest and NAV holds both the pond and the lot.

## Core dependencies (out of scope)

- Growth over 120 days, survival, health and grade are engine models (`animal-enterprises.ts`); the UI displays their outputs.
- The provisional fish price, product catalog and lien rules are catalog/engine truth; the UI labels provisional values.
- Harvest work-order creation and scheduling are engine rules; the UI shows queue state and the reason when it cannot run.
- If the engine cannot bind a sale to a specific lot, the ticket shows the engine's actual consumed quantity and an honest note instead of a UI assumption.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; workspace tabs; ~75 code sentences.
- **Still open:**
  - `src/_astro/src/components/game/office-dialog.tsx` has no Ponds or Aquaculture desk, even though `buildDesks` forwards `ponds` (`observation.ts:627-639`) and `protocol.ts:951` declares the slice.
  - `PondObservation` is not projected as a typed view: the pond array lives in the raw observation, and `view-model.ts` models only fields, herds and buildings, so the pond has no map tile or header.
  - `src/_astro/src/game/action-catalog.ts` has no `build_fish_pond`, `stock_fish_pond`, `manage_fish_pond`, `harvest_fish_pond` or `sell_fish` entry; every pond verb is a specialist row in `tool-index-dialog.tsx` with raw inputs in `action-dialog.tsx`.
  - No growth timeline, water trend, survival gauge or estimate band: `harvestReady` is a boolean and the late-harvest mortality estimate has no visual home.
  - No harvest work-order card, lien guard or provisional-price badge; the sale path reuses the generic lot ticket and `grain-sale-wizard.tsx:39` estimate.
  - `suggestions.ts`, `tutorial.ts`, `hints.ts` and `glossary.ts` have no pond content; `glossary.ts:329-336` explains a lien but not fingerlings, stocking density or survival.
  - The AI cockpit shows pond tool names and error codes in the transcript (`RunDetail.tsx`), but no pond state delta or harvest-work status.
- **Verification:** spot-checked in source: `animals-desk.tsx:1389` defines PondCard and renders it at :3124.
