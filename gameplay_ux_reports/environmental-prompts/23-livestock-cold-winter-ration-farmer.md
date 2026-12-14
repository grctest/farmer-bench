# Livestock cold winter ration - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/23-livestock-cold-winter-ration-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already computes wind-chill with a -12 °C danger threshold, a species cold uplift, a 1.5x winter bedding draw and shelter relief, and the herd observation publishes `windChillC`, `coldDanger`, `beddingDry` and `beddingStale`, but the dashboard collapses all of that into a "Bedding stale" board chip and a care-wizard warning: there is no winter card, reserve strip, uplift line, housing-warmth view or winter recap.

## What the prompt asks for

- A winter card with the low temperature, wind-chill, a four-step cold-stress gauge with the danger threshold marked, and the herd's current stress level.
- A reserve strip showing feed, bedding and water in days of cover at today's demand, each with its daily draw and a "raised by cold" tag when uplift applies.
- A ration panel with the normal requirement, the species cold uplift as an explicit line, the total offer and the cost of the extra.
- A housing panel with pens, capacity, occupants, warmth rating and bedding status; a full pen must say so.
- A bedding row with daily consumption, days left, the winter bedding multiplier explained in one line, and a bedding action.
- A cold event card and a season recap comparing prepared and unprepared nights with the mortality line.
- Warnings while an action still exists: reserves below three days, dangerous wind-chill with no shelter, bedding exhausted in an occupied pen.
- Journal lines naming the day, herd, action and settled consumption or stress change, with cash and inventory deltas.
- Winter chore work orders with crew and phase, and an explicit label when the engine assumes heated water.
- Keyboard path, text-plus-icon state, tabular units, reduced motion, and plain-word explanations of "wind-chill", "uplift" and "cover days".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Winter card: low temp, wind-chill, gauge, stress level | no | no | no | Wind-chill and danger are computed (`src/farmbench/engine/observe-views.ts:3548-3572`) and typed on the herd observation (`src/farmbench/engine/observe.ts:1274-1278`); the herd page tabs have no thermal section (`src/_astro/src/components/game/animals-desk.tsx:517-548`) and `herdSections` has no cold rows (`src/_astro/src/game/herd-plan.ts:128-235`) |
| Reserve strip in days: feed, bedding, water | partial | partial | no | Feed/water meters render with an Estimate badge (`src/_astro/src/components/game/animals-desk.tsx:315-353`; `src/_astro/src/game/herd-plan.ts:365-419`) from `nutrition.feedDaysRemaining` (`src/farmbench/engine/observe-alerts.ts:3656-3666`); the bedding draw is real (`src/farmbench/engine/livestock.ts:413-423`) but no bedding stock is observed; `coverDaysRemaining` is one farm-wide forage figure (`src/farmbench/engine/observe-views.ts:3684`) |
| Ration panel with species cold uplift as a line | no | partial | no | Uplift is applied inside the nightly ration (`src/farmbench/engine/livestock-tick.ts:1342-1397`) with ruminant 12% / monogastric 20% (`src/farmbench/engine/grazing.ts:116-118`, `547-590`); the feed form is the generic `manage_livestock action:feed` dialog with no uplift display (`src/farmbench/tools/livestock/livestock.ts:97`) |
| Housing panel: warmth, occupants, bedding status | partial | partial | no | "Housing capacity" bars show assigned/cap only (`src/_astro/src/components/game/animals-desk.tsx:1001-1041`); `TurnContext.housings` carries only id, name, capacityHead and condition (`src/_elysia/app/src/sessions/observation.ts:1169-1175`) while `HousingState` also stores bedding and ventilation (`src/farmbench/engine/housing.ts:83-104`) |
| Bedding row with days left and an action | partial | partial | no | `husbandry-bedding` exists (`src/_astro/src/game/action-catalog.ts:384-391`) and `beddingDry`/`beddingStale` are observed (`src/farmbench/engine/observe-views.ts:3597-3627`); the board shows only the words "Bedding stale" (`src/_astro/src/components/game/farm-board.tsx:102-107`) and no days-left or stock appears |
| Cold event card and journal attribution | no | no | no | `COLD_STRESS_DANGER` and `THERMAL_SHELTERED` notices are written (`src/farmbench/engine/livestock-tick.ts:296-315`) but `TurnContext` does not carry notices (`src/_elysia/app/src/sessions/observation.ts:1184-1206`) |
| Season recap: prepared vs unprepared, mortality | no | no | no | `buildSeasonRecap` has summary, money, score, decisions and next steps only (`src/_astro/src/game/season-recap.ts:295-303`) |
| Warning before harm while a mitigation exists | partial | partial | no | The care wizard warns "Cold danger: check shelter, bedding and unfrozen water" (`src/_astro/src/game/season-plan.ts:193-198`); the herd suggestion reacts only to `heatDanger`/`beddingDry`/withdrawal (`src/_astro/src/game/suggestions.ts:222-258`), never `coldDanger` |
| Heated-water assumption labeled | no | no | no | `winterRationForHousing` defaults `heated` to true when confined (`src/farmbench/engine/grazing.ts:559-560`); `heaterEffective` is observed (`src/farmbench/engine/observe.ts:1288-1290`) but no UI shows it |
| Winter chore work orders with crew | partial | partial | no | The bedding task runs through the generic action dialog and workforce panel; no winter chore grouping exists |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No winter surface exists.** The only cold copy in the dashboard is the care-wizard warning (`src/_astro/src/game/season-plan.ts:193-198`) and the board chip (`src/_astro/src/components/game/farm-board.tsx:102-107`); the Animals desk has no card between its "Needs care" badge and the herd board (`src/_astro/src/components/game/animals-desk.tsx:868-933`).
- **`coldDanger` never reaches the map.** `HerdTile` carries `heatDanger` only (`src/_astro/src/game/view-model.ts:42-60`, `174`, `214`), so a herd in dangerous wind-chill shows nothing while a merely warm one shows "Heat danger".
- **The uplift is folded into one number.** `feedNeedPerHead` absorbs the uplift (`src/farmbench/engine/livestock-tick.ts:1394-1396`) and the winter hay/silage ration already embeds it (`src/farmbench/engine/grazing.ts:570-579`); a player cannot see why the herd eats more.
- **Bedding is a hidden nightly cost.** The 1.5x winter multiplier (`src/farmbench/engine/grazing.ts:127-128`, `580-581`) draws straw every night (`src/farmbench/engine/livestock.ts:413-423`); a shortage posts `BEDDING_SHORT`/`WINTER_BEDDING_SHORT` notices (`src/farmbench/engine/livestock.ts:497-510`) that never reach `TurnContext`.
- **Shelter relief is real but unreachable as a decision.** `shelterThermalRelief` cuts cold load to x0.1 in a barn, x0.35 in a shelter and x0.6 behind a windbreak (`src/farmbench/engine/livestock-ration.ts:1173-1210`); the only way to set it is a raw `manage_livestock action:shelter` field (`src/farmbench/tools/livestock/livestock.ts:97`).
- **No mortality attribution.** A cold loss is posted as a notice (`src/farmbench/engine/livestock-tick.ts:305-315`); no ledger, journal card or recap names cold exposure and the shelter in place.
- **Housing warmth cannot be shown.** The frontend receives four housing fields (`src/_elysia/app/src/sessions/observation.ts:1169-1175`) although the state holds bedding kind, ventilation and predator proofing (`src/farmbench/engine/housing.ts:83-104`).

## Proposed UX

- **Winter card** (Animals desk, above the herd board, appears on the first forecast day with `tMinC < 0` from `weather.days`): header "Cold snap - tonight -6 °C, wind 8 m/s, feels like -14 °C". A four-step gauge (`Mild`, `Chilly`, `Stress`, `Danger`) with the -12 °C tick and each herd's step as a labelled row: "Dairy herd - Stress - barn". The gauge is a button into the herd's winter detail.
- **Reserve strip:** three rows - `Feed 4.2 d (draw 210 kg/day, cold +12%)`, `Bedding 2.5 d (draw 18 kg/day, winter x1.5)`, `Water 3.1 d (heated trough)`. Each row carries a bar, the settled or `Estimate` badge, and `Buy` / `Allocate` buttons. Under three days the row turns to a warning with the enabling action.
- **Ration panel** in the herd Feed tab: `Base need 9.0 kg + cold uplift 1.1 kg (ruminant 12%) = 10.1 kg offer`, `Winter hay/silage 8.0 kg`, then `Reserve after feeding: 3.4 d`. A `Set winter ration` button opens the feed form with the uplift line pinned above the quantity input.
- **Housing panel:** one card per pen - `12/20 head - warmth: barn - bedding: dry 4 d - ventilation: open ridge` - with occupants listed. A full pen reads `Barn full: 20 of 20 places taken` and offers `Move a herd` with the destination exposure shown.
- **Bedding row:** `Bedding: changed 9 d ago - dry window 7 d - 18 kg/day` plus `Bed the pen`; the preview shows cost, kg drawn and the expected stress step as an estimate range.
- **Cold event card** in the journal after the snap: "3 freezing nights - barn shelter 2 - bedding renewed day 2 - 0 head lost - 140 kg extra feed".
- **Recap section** `Winter`: prepared nights, unprepared nights, extra feed, bedding used, head lost, each with its attributed cause.
- **Empty state:** "No cold pressure yet. The winter card appears on the first freezing forecast."
- **Primary flow:** freezing forecast -> winter card -> open the exposed herd -> bed the pen (preview) -> move stock to the barn (capacity check) -> set the winter ration -> next morning the settled stress step and reserve redraw -> event card in the journal.

## Data and server needs

- Type a `winter` block on `TurnContext.herds` (next to the existing herd array, `src/_elysia/app/src/protocol.ts:1191-1200`) sourced from the herd observation: `windChillC`, `coldDanger`, `thermalThreshold`, `shelterKind`, `beddingDry`, `beddingStale`, `heaterEffective`, `frozenFraction` (`src/farmbench/engine/observe.ts:1274-1310`; `src/farmbench/engine/observe-views.ts:3548-3627`).
- Publish a per-resource reserve projection (feed, bedding, water) with daily draw and the cold-uplift share; feed/water already exist in `reserveQualityReport` (`src/farmbench/engine/livestock-reserves.ts:300-350`) but bedding is not in it.
- Extend the housing projection (`src/_elysia/app/src/sessions/observation.ts:1169-1175`) with `beddingKind`, `ventilation`, `predatorProofed`, `warmthBand` and occupants from `HousingState` (`src/farmbench/engine/housing.ts:83-104`).
- Carry cold-related notices (`COLD_STRESS_DANGER`, `THERMAL_SHELTERED`, `BEDDING_SHORT`, `WINTER_BEDDING_SHORT`) into `TurnContext.alerts` or a typed notices list (`src/farmbench/engine/livestock-tick.ts:296-315`; `src/farmbench/engine/livestock.ts:497-510`).
- Add preview details for `manage_livestock action:feed|shelter|microclimate` and `husbandry_task task:bedding`: cost, kg drawn, duration and expected stress change, labelled an estimate.
- Add a winter block to the season recap input and view (`src/_astro/src/game/season-recap.ts:295-303`).
- If the engine assumes heated water in confined housing (`src/farmbench/engine/grazing.ts:559-560`), publish that assumption as a labelled field the UI can show.

## Accessibility

- Keyboard path: winter card -> herd row -> bedding or housing dialog -> preview -> confirm; focus returns to the herd row's gauge step.
- The gauge carries an accessible value ("stress 3 of 4, danger threshold at 4") and each step has a word plus an icon, never colour alone.
- °C, km/h, kg, L and days use tabular figures; every projected number is marked `forecast` or `at today's demand`.
- Reduced motion: the gauge snaps to its value; falling snow is decorative and off by default.
- Add `wind-chill`, `uplift` and `cover days` to the glossary (`src/_astro/src/game/glossary.ts` has no thermal entries) and explain each once on first use.

## Player mental model and learnability

- **Prerequisites:** animals burn more energy when cold, need dry bedding, and can be harmed by wind-chill.
- **Likely misconception:** that cold only means "feed a bit more" - students will miss that bedding and shelter change the outcome and that reserves are consumed silently every night. The reserve strip and gauge exist to make both visible.
- **First success:** bedding down a pen on the first frost and watching the stress step ease, with the bedding cost settled.
- **Teaching order:** cold day -> uplift -> bedding -> housing -> wind-chill danger -> reserves, by doing through one mild snap.
- **Safe practice:** Practice mode with a small herd; actions are reversible within the day and purchases are previewed (`SessionView.practice`, `src/_elysia/app/src/protocol.ts:580-586`).

## Usability risks

- **Housing is assumed heated when it is not modeled** - prevention: the housing row states exactly what the model assumes (for example heated water when confined) and what it does not; recovery: the detail panel lists assumptions and marks gaps "unavailable" rather than showing a benefit.
- **The herd status disagrees with the cold card** - prevention: one source per number with a visible label; recovery: a reconciliation line explains any difference between the board summary and the settled herd record.
- **Cover days are read as a promise** - prevention: "at today's demand" in the label and the cold uplift shown separately; recovery: the projection redraws when demand changes.
- **A dead animal is blamed on disease** - prevention: the mortality line names cold exposure and the shelter in place; recovery: the herd history attributes each loss.

## Emotional experience and pacing

- **Before:** watchfulness - the forecast is in and there is time to prepare.
- **During:** steady caretaking with one real decision when the barn or bedding runs short.
- **After:** quiet pride when the herd comes through, and a sober accounting when it does not.
- **Peak and ending:** the peak is the coldest night survived with cover in place; the ending is the winter recap. Remove panic: no red flashing, and no loss without a named cause.

## Juice and feedback moments

- **Frost warning arrives** (level 1): the winter card steps in with the wind-chill value and the uplift line appearing; reduced motion: values appear in place; sound: none.
- **Bedding settles** (level 2): the pen badge goes "dry", the stress step eases and the kg cost lands on the row; reduced motion: badge and final gauge; sound: soft straw rustle, opt-in.
- **Cold snap survived** (level 3, milestone only): the recap card counts nights and animals kept once; reduced motion: static recap; sound: a low warm tone, opt-in (`src/_astro/src/game/juice.ts:8-12`).

## Open questions

- Should the species uplift read as a percent, a kg figure, or both, and which teaches the herd cost faster?
- How early can a cold snap be forecast before it becomes noise rather than a warning?
- Should bedding be a daily allocation (auto draw-down) or a one-off purchase, and does the answer change between Guided and Manual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The winter card shows the cold forecast, wind-chill and danger threshold before losses.
- [ ] The species cold uplift is an explicit line on the ration, not folded into one number.
- [ ] Housing capacity and bedding stock are checked and shown before a move or allocation.
- [ ] Reserve cover in days is visible per feed and bedding and redraws when demand changes.
- [ ] A cold-driven loss names its cause and what shelter or feed was in place that night.
- [ ] Housing assumptions (for example heated water) are labeled where the engine assumes them.

## Core dependencies (out of scope)

- Cold uplifts, winter rations, bedding multipliers, housing effects, the cold-stress index and mortality are engine calibration; the UI displays them and never recomputes them (`src/farmbench/engine/grazing.ts:547-590`; `src/farmbench/engine/livestock-depth.ts:255-304`).
- The nightly herd pass owns consumption, condition and mortality; the UI previews and reports (`src/farmbench/engine/livestock-tick.ts`).
- Weather generation decides the cold snaps and wind-chill; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No winter surface exists.** The only cold copy in the dashboard is the care-wizard warning (`src/_astro/src/game/season-plan.ts:193-198`) and the board chip (`src/_astro/src/components/game/farm-board.tsx:102-107`); the Animals desk has no card between its "Needs care" badge and the herd board (`src/_astro/src/components/game/animals-desk.tsx:868-933`).
  - **`coldDanger` never reaches the map.** `HerdTile` carries `heatDanger` only (`src/_astro/src/game/view-model.ts:42-60`, `174`, `214`), so a herd in dangerous wind-chill shows nothing while a merely warm one shows "Heat danger".
  - **The uplift is folded into one number.** `feedNeedPerHead` absorbs the uplift (`src/farmbench/engine/livestock-tick.ts:1394-1396`) and the winter hay/silage ration already embeds it (`src/farmbench/engine/grazing.ts:570-579`); a player cannot see why the herd eats more.
  - **Bedding is a hidden nightly cost.** The 1.5x winter multiplier (`src/farmbench/engine/grazing.ts:127-128`, `580-581`) draws straw every night (`src/farmbench/engine/livestock.ts:413-423`); a shortage posts `BEDDING_SHORT`/`WINTER_BEDDING_SHORT` notices (`src/farmbench/engine/livestock.ts:497-510`) that never reach `TurnContext`.
  - **Shelter relief is real but unreachable as a decision.** `shelterThermalRelief` cuts cold load to x0.1 in a barn, x0.35 in a shelter and x0.6 behind a windbreak (`src/farmbench/engine/livestock-ration.ts:1173-1210`); the only way to set it is a raw `manage_livestock action:shelter` field (`src/farmbench/tools/livestock/livestock.ts:97`).
  - **No mortality attribution.** A cold loss is posted as a notice (`src/farmbench/engine/livestock-tick.ts:305-315`); no ledger, journal card or recap names cold exposure and the shelter in place.
  - **Housing warmth cannot be shown.** The frontend receives four housing fields (`src/_elysia/app/src/sessions/observation.ts:1169-1175`) although the state holds bedding kind, ventilation and predator proofing (`src/farmbench/engine/housing.ts:83-104`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
