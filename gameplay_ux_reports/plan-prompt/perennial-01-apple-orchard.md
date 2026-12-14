# Apple orchard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-01-apple-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The apple block is fully simulated - 900 chill hours, a four-year bearing gate, dormant prune and thin windows, training factors and the heaviest biennial swing - but the Perennial desk is a generic record viewer with no profile, no establishment preview, no window calendar and no chill meter, and the one-year run horizon means the harvest never happens.

## What the prompt asks for

- The orchard framed as a capital asset that appears in Holdings and NAV from day one.
- The horizon told honestly: an apple block cannot bear fruit inside one 365-day run, said with warmth rather than as an error.
- The annual care rhythm taught: dormant pruning in the winter window, fruit thinning inside the crop-load band, each once per year.
- Chill hours shown as a weather-driven sleep meter against the 900-hour requirement.
- The training system as a real choice: more yield versus more establishment cost.
- The biennial and overload effects explained, so a heavy year followed by a light one is understood.
- The block sellable or removable with a clear salvage story.
- Guided Farm entry points: Shop > Perennials, an Orchard block card on the map, a plan-queue suggestion, an inbox window alert, a Holdings NAV card.
- Manual entry points: the block picker, the perennial tools, Records > Fields > Orchard.
- An AI trace of establish/prune/thin decisions and the "not bearing" outcome as an honest horizon note.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Profile card: 900 chill, year 4, $18,000/ac, 20,000 lb at 45¢, window 350-70 | no | partial | partial | constants at `perennial-blocks.ts:114-130`; only the `get_perennial_profiles` tool exposes them (`registry/perennial-blocks.ts:461-515`); the Shop has no Perennials tab (`shop-dialog.tsx:8-15`) |
| Establish block with cost, NAV and years-to-bearing preview | no | partial | partial | schema form for `establish_perennial_block` (`registry/perennial-blocks.ts:141-238`); cost posts and a NAV structure is created (`perennial-blocks.ts:399-510`); training system is free text, no comparison |
| Prune inside the dormant window 350-70, once per year | no | partial | partial | engine guard and cost (`perennial-blocks.ts:513-565`); tool form only; alert at `perennial-blocks.ts:1649-1700`; no calendar band in the UI |
| Thin to the band, once per year | no | partial | partial | engine accepts 0-100 only (`perennial-blocks.ts:567-646`, validation at `:580-582`); target load is 65 (`:124`); no dial or band words |
| Inspect: age tracker, chill meter, crop-load dial, NAV line | partial | partial | partial | desk renders Age/Bearing (`perennial-plan.ts:151-159`, `243-282`) and crop load (`:204-232`); chill is never in the observation (`observe.ts:1072-1093`); the NAV line has no NAV field to read (`perennial-plan.ts:234-241`) |
| Harvest with an honest "not bearing yet" | partial | partial | partial | `harvest_perennial_block` (`registry/perennial-blocks.ts:337-375`) returns `NOT_BEARING` (`perennial-blocks.ts:987-992`); `NOT_BEARING` has no copy entry (`language.ts:3-30`) |
| Sell the fruit lot at grade price | partial | partial | partial | `sell_perennial_fruit` (`registry/perennial-blocks.ts:378-395`, engine `:1135-1265`); the fruit-lot panel lists lots but has no sell button (`perennial-desk.tsx:466-500`) |
| Remove block with salvage story | no | partial | partial | `remove_perennial_block` (`registry/perennial-blocks.ts:437-458`); salvage math at `perennial-blocks.ts:1339-1459`; no remove card or book-vs-salvage pair |
| Window alerts that are actionable | partial | no | no | desk alerts (`perennial-desk.tsx:441-464`) read window keys via `perennial-plan.ts:395-428`, but the block record carries no window fields; engine alerts exist (`perennial-blocks.ts:1649-1720`) |
| Biennial and overload effects explained | no | no | no | factor math at `perennial-blocks.ts:1470-1520`; no copy in any surface |

Legend: `yes` = shipped and legible in that mode; `partial` = data or a control exists but the player cannot see or complete the loop; `no` = nothing in that mode.

## Gaps

- **The block loses its field id.** `records.ts` walks nested state and names records from the first `*Id` key (`records.ts:99-122`); `perennialBlock` has no id, so it is named `apple`. Two apple blocks collapse into one record because the seen-id set keys on `perennialBlock:apple`.
- **Acres and chill are structurally unreportable.** The projection carries `cropId`, `ageYears`, `yearsToBearing`, `nextHarvestYearIndex`, `horizonYears`, `bearsWithinHorizon`, `cropLoadPct`, prune/thin year indices and `enablingTool` (`observe.ts:1072-1093`) - no acres, no chill hours, no band, no frost, no NAV. The desk honestly prints "not reported" for acres (`perennial-plan.ts:145-150`).
- **The horizon note exists in data and is never shown.** `horizonYears` and `bearsWithinHorizon` are projected (`observe.ts:1086-1088`) and the desk never reads them; the not-bearing panel prints only the bearing sentence (`perennial-desk.tsx:502-526`).
- **NAV and resale are merged.** `blockPlan` reads one field matching `/nav|resale|assetValue|valueCents/` and labels it `NAV / resale` (`perennial-plan.ts:234-241`); the block record has none of those keys, so no value line renders at all. The structure's resale value is only visible in the Equipment desk's structure list (`equipment-desk.tsx:1617-1619`).
- **Establishment is an unprepared form.** `cropId` is fed from the annual crop catalog (`entity-options.ts:60`), which never contains orchard ids ("Orchard ids are block-level and never enter the annual crop catalog", `registry/perennial-blocks.ts:149-151`), and `trainingSystem` has no option source. The student must type `apple` and `open_center` from memory.
- **The crop-load band contradicts the prompt and the engine.** The prompt says thin to 100-160%; the engine caps input at 100 (`perennial-blocks.ts:580-582`) and penalizes any load above the 65% target (`:1488-1490`). A student who follows the prompt would be rejected or penalized.
- **Window alerts are dead in the desk.** `windowAlerts` needs keys such as `pruneWindowStart` (`perennial-plan.ts:61-62`); the block record has `lastPruneYearIndex`, which does not match, so the panel is always empty while the real windows sit in the profile.
- **Chill has no meter.** Chill is weather-driven (`chill-photoperiod.ts`) and the glossary defines vernalization (`glossary.ts:53-57`), but no block value shows accrued chill against 900.
- **The harvest verb is a trap for a whole run.** It is listed in quick actions (`perennial-desk.tsx:553-573`) with no "year 4" explanation until it fails.
- **There is no teaching.** No orchard objective exists in the tutorial chain (`tutorial.ts:74-107`) and no perennial hint exists (`hints.ts:3-35`).
- **The payback alert leaks raw cents.** Its message prints `realizable 180000c against 90000c establishment cost` (`observe-alerts.ts:1058-1063`).

## Proposed UX

- **Perennials hub** replacing the flat desk: one card per block, titled by field (`Apple orchard · F2 · 5 ac`), with a crop icon, a one-line status, and chips: `Year 2 of 4`, `Chill 620/900 h`, `Prune done`, `Thin due`, `NAV $92,400`.
- **Profile card** (Shop > Perennials, and the establish dialog): the prompt's one-liner in human form, a `Bears in year 4` ribbon, a `Can sell fruit this run? No` chip with a tooltip, and a training comparison table with yield and cost deltas from `TRAINING_SYSTEM_FACTORS` (`perennial-blocks.ts:243-253`).
- **Establish flow**: choose a field on the map (empty fields highlighted, occupied ones explained), acres prefilled, training as three cards (`Open center 1.00x`, `Vertical shoot 1.08x yield / 1.05x cost`, `Pergola 1.15x / 1.18x`), then a preview: total cost, NAV added, years to first fruit, and "this run ends before the first apple". Confirm posts once and shows the block tile and the NAV posting.
- **Block card sections**, in order: age timeline (`Year 2 of 4` with four dots), chill meter (hours / 900 plus a sentence), care row with prune and thin chips that name their windows and states, crop-load dial 0-100 with the 65% target marker and the penalty band in words, NAV beside removal resale, and a single next action.
- **Harvest row** is disabled with "First fruit in year 4 - this run ends at year 1" and a link to the timeline, never a failing button.
- **Remove dialog**: "Book value $90,000 · Removal pays $72,000" with a sentence explaining the difference and a same-year removal charge if one applies.
- **Window alert card**: "Prune window opens in 5 days (day 350)" with `Schedule for the window`, which queues the task instead of requiring the player to remember the date.
- **Empty state**: "No orchard blocks. Establishing one is a multi-year investment - the first block is a bet on a later run."

## Data and server needs

- Extend the `perennialBlock` observation (`observe.ts:1072-1093`) with `fieldId`, `acres`, `trainingSystem`, `chillHoursAccrued`/`chillHoursRequired`, dormant and thin windows, `targetCropLoadPct`, `establishmentCostCents`, `salvageValueCents` and `frostRisk`.
- Make the record id the field id, or add `fieldId` as the identity, so two blocks of one crop cannot collapse in `collectEntityRecords` (`records.ts:99-122`).
- A `desks.perennial` projection that folds `get_perennial_status` and `get_perennial_profiles` (`registry/perennial-blocks.ts:461-600`) into typed cards, instead of leaving them as raw tool output.
- Expose the training factor table in the establish preview and the current-year window open/closed state from the clock, reusing `careSeasonStartYear` (`perennial-blocks.ts:513-535`).
- Keep cents in the payload and format dollars in the view; the payback alert should not interpolate raw cents into a sentence.
- The establishment cost, NAV basis and salvage are already in `get_perennial_status`; the desk only needs to render them.

## Accessibility

- The age tracker is text (`Year 2 of 4: not bearing`) plus a dot timeline with an `aria-label`, never an unlabeled graphic.
- The chill meter is a `progress` with `aria-valuetext="620 of 900 chill hours"` and a sentence; colour is supplementary (the `MetricGauge` pattern at `game-ui.tsx:45-85` already does this).
- The crop-load dial is paired with a numeric input and the band in words; the target marker is announced.
- Windows are calendar bands with text dates and day numbers ("Nov 16 - Mar 11, days 350-70"), because a wrapping day range is confusing alone.
- NAV and resale are a labelled two-column table, not a single merged line.
- Reduced motion stops the leaf and blossom animation; the block state stays readable.
- The block list keeps its button semantics and `aria-pressed` state (`perennial-desk.tsx:274-286`).

## Player mental model and learnability

- **Prerequisites:** the student owns a field, reads a year as 365 days, and understands that an asset can have value before it produces income.
- **Likely misconception:** a harvest button means fruit this year - and that 900 chill hours is a countdown to fruit rather than a winter requirement.
- **First success:** establish a block, then prune it once inside the dormant window and watch the prune chip turn done with its cost.
- **Teaching order:** profile and cost → establishment and NAV → the dormant prune window → thinning and the load target → the age tracker → the chill meter.
- **Safe practice:** a failed establishment posts nothing and keeps the form (`perennial-blocks.ts:399-510`), and the block can be inspected at any time without spending.

## Usability risks

- **Expecting fruit in the first run** - prevention: the establish preview and profile both state the four-year wait, and harvest is disabled with the year count; recovery: the timeline shows when the block would bear.
- **Pruning outside the dormant window** - prevention: the prune action shows the window and is disabled outside it; recovery: `Schedule for the window` queues the task.
- **Thinning to the band the prompt teaches** - prevention: the dial is capped at 100 with the 65% target marked; recovery: the card explains the yield penalty above target and keeps the entered value visible.
- **Mistaking NAV for cash or resale** - prevention: the block card shows book value and removal value side by side; recovery: the remove preview repeats both numbers.
- **Editing the wrong block when two blocks share a crop** - prevention: cards are titled by field and crop; recovery: the establish and care forms prefill `field_id` from the selected card (`perennial-desk.tsx:155-161`).

## Emotional experience and pacing

- **Before:** curiosity about a long bet and the price of trees.
- **During:** patient stewardship - prune once, thin once, watch the chill meter fill.
- **After:** quiet satisfaction that the asset grew while nothing was harvested.
- **Peak and ending:** the first prune inside the window is the peak; reading the NAV line at season end is the ending. Remove the feeling of a broken crop.

## Juice and feedback moments

- **Establish block** (level 2): the orchard tile appears and the NAV figure counts to its settled value; reduced motion: instant tile and value; sound: a planting thud, opt-in.
- **Prune in window** (level 1): the prune chip flips to done and the cost line settles; reduced motion: static chip; sound: shears, opt-in.
- **Chill meter** (level 1): the bar eases forward through winter with the hour count in text; reduced motion: the number updates with no tween; sound: none.
- **Window alert** (level 1): the card names the action and the days remaining; reduced motion: same; sound: none.
- **First bearing year in a later run** (level 3, milestone): the age timeline completes and the harvest action unlocks - reserved for the run where it is real.

## Open questions

- Is a four-year horizon motivating or discouraging for a student who may only play one season?
- Does the training-system trade-off read as a real choice at the establish dialog, or does it need a side-by-side table?
- Should the chill meter explain what chill hours are, or assume a fruit-growing student already knows?
- Should the horizon note appear before the establishment cost is confirmed, or is that too discouraging?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Establishment cost, NAV added and years to bearing are shown before commitment.
- [ ] The game states plainly that no apple sale is possible in a single 365-day run.
- [ ] Prune and thin are possible only inside their windows and once per year.
- [ ] Crop load inside the intended band changes the outcome, and an overloaded block shows the penalty.
- [ ] Window-opening and window-closing alerts are actionable.
- [ ] Removal credits salvage once and removes the NAV structure.

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill-hour requirement are engine math (`perennial-blocks.ts:114-130`, `1470-1520`).
- NAV basis versus removal resale is a scoring detail; the UI must show the numbers the engine actually uses, including whether block NAV appreciates.
- Whether a block can bear within a run is set by the bearing-age rule and the horizon (`perennial-blocks.ts:111`, `1528-1596`).
- Frost and chilling come from the weather system (`chill-photoperiod.ts`); the UI displays the signal.
- Which crop-load number is authoritative - the 65% target or the prompt's 100-160% band - is a catalog/engine decision.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - perennial hub fixes
- **Still open** (this report's own Gaps):
  - **The block loses its field id.** `records.ts` walks nested state and names records from the first `*Id` key (`records.ts:99-122`); `perennialBlock` has no id, so it is named `apple`. Two apple blocks collapse into one record because the seen-id set keys on `perennialBlock:apple`. - still open
  - **Acres and chill are structurally unreportable.** The projection carries `cropId`, `ageYears`, `yearsToBearing`, `nextHarvestYearIndex`, `horizonYears`, `bearsWithinHorizon`, `cropLoadPct`, prune/thin year indices and `enablingTool` (`observe.ts:1072-1093`) - no acres, no chill hours, no band, no frost, no NAV. The desk honestly prints "not reported" for acres (`perennial-plan.ts:145-150`). - still open
  - **The horizon note exists in data and is never shown.** `horizonYears` and `bearsWithinHorizon` are projected (`observe.ts:1086-1088`) and the desk never reads them; the not-bearing panel prints only the bearing sentence (`perennial-desk.tsx:502-526`). - still open
  - **NAV and resale are merged.** `blockPlan` reads one field matching `/nav|resale|assetValue|valueCents/` and labels it `NAV / resale` (`perennial-plan.ts:234-241`); the block record has none of those keys, so no value line renders at all. The structure's resale value is only visible in the Equipment desk's structure list (`equipment-desk.tsx:1617-1619`). - still open
  - **Establishment is an unprepared form.** `cropId` is fed from the annual crop catalog (`entity-options.ts:60`), which never contains orchard ids ("Orchard ids are block-level and never enter the annual crop catalog", `registry/perennial-blocks.ts:149-151`), and `trainingSystem` has no option source. The student must type `apple` and `open_center` from memory. - still open
  - **The crop-load band contradicts the prompt and the engine.** The prompt says thin to 100-160%; the engine caps input at 100 (`perennial-blocks.ts:580-582`) and penalizes any load above the 65% target (`:1488-1490`). A student who follows the prompt would be rejected or penalized. - still open
  - **Window alerts are dead in the desk.** `windowAlerts` needs keys such as `pruneWindowStart` (`perennial-plan.ts:61-62`); the block record has `lastPruneYearIndex`, which does not match, so the panel is always empty while the real windows sit in the profile. - still open
  - **Chill has no meter.** Chill is weather-driven (`chill-photoperiod.ts`) and the glossary defines vernalization (`glossary.ts:53-57`), but no block value shows accrued chill against 900. - still open
  - **The harvest verb is a trap for a whole run.** It is listed in quick actions (`perennial-desk.tsx:553-573`) with no "year 4" explanation until it fails. - still open
  - **There is no teaching.** No orchard objective exists in the tutorial chain (`tutorial.ts:74-107`) and no perennial hint exists (`hints.ts:3-35`). - still open
  - **The payback alert leaks raw cents.** Its message prints `realizable 180000c against 90000c establishment cost` (`observe-alerts.ts:1058-1063`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
