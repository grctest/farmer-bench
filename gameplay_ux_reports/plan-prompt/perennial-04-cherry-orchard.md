# Cherry orchard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-04-cherry-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The cherry block is the longest bet in the engine - 1,000 chill hours, five years to bearing, the best fruit price - and the Perennial desk can list its record, but it has no five-year timeline, no chill meter, and no NAV-versus-resale pair, and the removal exit has no preview despite being the only capital exit.

## What the prompt asks for

- The cherry block as the ultimate long-horizon asset: $20,000 an acre, 10,000 lb at 90¢, five years to bearing.
- Honest and kind about the wait: no cherry sale in one 365-day run, but a real NAV and a real orchard.
- 1,000 chill hours taught as the highest requirement of any crop, filled by weather.
- The winter prune window 355-65 and the thin band shown.
- The biennial swing explained, including why a heavy cherry year is followed by a lighter one.
- Removal and salvage transparent, including the difference between NAV basis and resale value.
- Guided Farm: Shop > Perennials cherry profile, a Cherry block card with a five-year timeline, prune/thin alerts, a Holdings NAV card, an inbox note at each orchard anniversary.
- Manual: the perennial tools, the block picker, Records > Fields > Orchard.
- An AI trace of the model's long-horizon reasoning and the NOT_BEARING outcome with the NAV play spelled out.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Profile card: 1000 chill, year 5, $20,000/ac, 10,000 lb at 90¢, window 355-65 | no | partial | partial | constants at `perennial-blocks.ts:163-178`; only `get_perennial_profiles` exposes them (`registry/perennial-blocks.ts:461-515`); no Perennials shop (`shop-dialog.tsx:8-15`) |
| Establish with cost, NAV, resale and years preview | no | partial | partial | schema form (`registry/perennial-blocks.ts:141-238`); cost and structure at `perennial-blocks.ts:399-510`; no preview card |
| Prune in window 355-65 | no | partial | partial | guard `perennial-blocks.ts:513-565`; alert `:1649-1700`; no calendar band |
| Thin inside the band, once | no | partial | partial | engine `perennial-blocks.ts:567-646`, input capped at 100 (`:580-582`); target 68 (`:172`); no dial |
| Inspect: age, load, chill, history, NAV, resale | partial | partial | partial | Age/Bearing `perennial-plan.ts:151-159`, `243-282`; crop load `:204-232`; NAV/resale merged `:234-241`; chill absent (`observe.ts:1072-1093`) |
| Five-year timeline with the current year lit | no | no | no | the vintage table keeps only the last five rows (`perennial-desk.tsx:414`) and needs year fields the block record lacks (`perennial-plan.ts:338-363`) |
| Harvest with "not bearing yet" until year five | partial | partial | partial | `harvest_perennial_block` (`registry/perennial-blocks.ts:337-375`); `NOT_BEARING` at `perennial-blocks.ts:987-992`; no copy (`language.ts:3-30`) |
| Sell fruit when it exists | partial | partial | partial | `sell_perennial_fruit` (`registry/perennial-blocks.ts:378-395`); lots list without a sell verb (`perennial-desk.tsx:466-500`) |
| Removal with salvage and NAV cleared once | no | partial | partial | `remove_perennial_block` (`registry/perennial-blocks.ts:437-458`); salvage/charge math `perennial-blocks.ts:1339-1459`; no dry run and no remove card |
| Biennial swing explained | no | no | no | strength 0.10 (`perennial-blocks.ts:171`), factor `:1504-1509`; no copy |

Legend: `yes` = shipped and legible in that mode; `partial` = data or a control exists but the player cannot see or complete the loop; `no` = nothing in that mode.

## Gaps

- **The five-year timeline does not exist.** The desk's only timeline is the vintage table, which slices the last five rows (`perennial-desk.tsx:414`) and depends on year-named records (`perennial-plan.ts:58-59`, `338-363`). The block projection publishes `ageYears`, `yearsToBearing`, `nextHarvestYearIndex` and `horizonYears` (`observe.ts:1072-1093`), and none of it is drawn.
- **Block identity collapses.** `collectEntityRecords` names the nested block from `cropId` (`records.ts:99-122`), so two cherry blocks share `perennialBlock:cherry` and one is dropped by the seen-id set.
- **NAV and resale are one merged, usually empty, line.** `blockPlan` reads one matching field and labels it `NAV / resale` (`perennial-plan.ts:234-241`); the block record has no such field. The structure's resale is in the Equipment desk (`equipment-desk.tsx:1617-1619`), and `get_perennial_status` already returns both `salvageValueCents` and `realizableValueCents` (`registry/perennial-blocks.ts:560-600`) - but only to the tool reader.
- **Removal has no preview.** The tool posts salvage and a same-year charge with no `dry_run` (`registry/perennial-blocks.ts:437-458`), even though the engine returns `salvageValueCents`, `salvageBasis`, `sameYearRemovalChargeCents` and `removedStructureId` (`perennial-blocks.ts:1339-1459`).
- **The horizon warning is a tool string.** `paybackBeyondHorizon` and its warning sentence live in `get_perennial_status` (`registry/perennial-blocks.ts:574-590`), and the alert prints raw cents (`observe-alerts.ts:1058-1063`).
- **Chill has no meter.** 1,000 hours is the headline requirement and no accrued value is projected (`observe.ts:1072-1093`).
- **The band is inconsistent.** The prompt teaches 105-165%, the engine rejects above 100 (`perennial-blocks.ts:580-582`), and the target is 68 (`:172`).
- **Establishment is an unprepared form.** `cropId` options come from the annual crop catalog (`entity-options.ts:60`), which excludes orchard ids (`registry/perennial-blocks.ts:149-151`), and training is free text.
- **No anniversary note, no tutorial, no hint.** Nothing in the frontend mentions orchard anniversaries, the tutorial chain omits perennials (`tutorial.ts:74-107`), and hints omit them (`hints.ts:3-35`).
- **The biennial explanation is absent.** The factor applies silently at harvest (`perennial-blocks.ts:1504-1509`).

## Proposed UX

- **Cherry block card** in a Perennials hub: `Cherry orchard · F5 · 6 ac`, chips `Year 2 of 5`, `Chill 720/1000 h`, `Prune done`, `Thin due`, `NAV $120,000`.
- **Five-year timeline** as the card's spine: five labelled columns (`Planted`, `Year 2`, `Year 3`, `Year 4`, `First crop`) with the current year lit and the caption "This run is one step on a longer road."
- **NAV and resale table**: two labelled columns, `Book value $120,000` and `Removal pays $96,000`, with one sentence explaining that NAV is the asset's book value while removal pays the structure's resale.
- **Profile card** with the one-liner, a `Bears in year 5` ribbon, a `No cherry sale this run` chip, and the training comparison (`perennial-blocks.ts:243-253`).
- **Establish flow**: field picker, acres, training cards, preview (`Total cost $120,000`, `NAV added`, `Removal value`, `First fruit in year 5`, `This run ends first`), confirm, tile, NAV posting.
- **Block card sections**: timeline, chill meter, prune/thin chips with window dates, crop-load dial capped at 100 with the 68% target, NAV/resale table, next action.
- **Harvest row** disabled with "First cherries in year 5 - this run ends at year 1".
- **Remove dialog** with book value, removal value, same-year charge and a confirm; the tool gets a `dry_run` path first.
- **Anniversary inbox note** at each year boundary: "Year 2 of 5 - the block is building value."
- **Biennial note** after a heavy year in a later run.
- **Empty state**: "No cherry block. The highest price and the longest wait."

## Data and server needs

- Extend `perennialBlock` (`observe.ts:1072-1093`) with `fieldId`, `acres`, `trainingSystem`, chill accrued/required, windows, `targetCropLoadPct`, `establishmentCostCents`, `salvageValueCents`, `realizableValueCents`, `sameYearRemovalChargeCents` and historical yield rows.
- A `desks.perennial` projection folding `get_perennial_status` and `get_perennial_profiles` (`registry/perennial-blocks.ts:461-600`).
- A remove preview: either `dry_run` on `remove_perennial_block` or a read-only `get_perennial_status` field set the dialog can render.
- Expose the five-year timeline from `establishedYearIndex`, `bearingAgeYears`, `nextHarvestYearIndex` and `horizonYears`.
- Keep cents in the payload and format dollars in the view; stop interpolating raw cents into alert sentences.

## Accessibility

- The timeline is text first (`Year 2 of 5: not bearing`) with an ordered list, not a graphic-only strip.
- Windows are calendar bands with text dates and day numbers.
- The crop-load control is a numeric input plus a dial, with the target in words.
- NAV and resale are a two-column table with column headers and tabular figures.
- Chill hours are a `progress` with `aria-valuetext="720 of 1000 chill hours"`.
- Reduced motion stops the blossom animation; the year highlight stays static.
- The block list keeps `aria-pressed` button semantics (`perennial-desk.tsx:274-286`).

## Player mental model and learnability

- **Prerequisites:** the student understands that a perennial can be an asset before it bears and has seen chill hours on another block.
- **Likely misconception:** five years is unreachable, so the block is pointless. The timeline with the current year lit shows this run is one step, and NAV plus resale show what was built.
- **First success:** establish a cherry block, then prune once inside the 355-65 window and see the year tracker advance.
- **Teaching order:** the profile → establishment and the NAV-versus-resale pair → the prune window → the thin target → the chill meter → the five-year tracker.
- **Safe practice:** failed actions keep the form (`perennial-blocks.ts:399-510`), and the block is inspectable without spending.

## Usability risks

- **Trying to harvest before year five** - prevention: harvest is disabled with the year count and a timeline link; recovery: the timeline shows the first-crop year.
- **Confusing NAV with what removal pays** - prevention: the two-column table and the sentence; recovery: the remove preview repeats both numbers and any same-year charge.
- **Missing the winter window** - prevention: the alert card names the window and days remaining; recovery: `Schedule` queues the prune.
- **Reading 1,000 chill hours as certain** - prevention: the meter is weather-filled with a number and a sentence; recovery: a behind year is explained on the card.
- **Removing the block by accident as the only capital exit** - prevention: a remove preview and an explicit confirm, never a quick-action reflex.

## Emotional experience and pacing

- **Before:** ambition - the long shot, the highest price, the longest wait.
- **During:** patient care - prune, thin, watch the chill meter and the five-year tracker.
- **After:** pride in a valuable asset and a clean history.
- **Peak and ending:** the first prune in the window is the peak; reviewing NAV and resale at season end is the ending. Remove the sense of a wasted year.

## Juice and feedback moments

- **Establish block** (level 2): the cherry tile appears with the timeline lit at year 1; reduced motion: instant; sound: a planting thud, opt-in.
- **Year advance** (level 2): the timeline column advances with its caption; reduced motion: static highlight; sound: none.
- **Prune in window** (level 1): the chip turns done with the cost line; reduced motion: same; sound: shears, opt-in.
- **Removal settled** (level 2): the structure card folds away and the salvage line posts once; reduced motion: instant; sound: none.

## Open questions

- Does a five-year horizon motivate a student who may play one run, or does it read as a dead end?
- Is the NAV-versus-resale mismatch understandable enough to teach trust rather than suspicion?
- Should the 1,000-hour chill requirement have its own primer as the game's highest?
- Is an anniversary note useful in a one-year run, or noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Cost, NAV and the five-year wait are shown before commitment.
- [ ] The game never implies a cherry sale inside one 365-day run.
- [ ] Prune and thin respect windows and once-per-year limits.
- [ ] The biennial effect is explained when it applies.
- [ ] Removal shows salvage and clears NAV once.
- [ ] Alerts and history are actionable and durable.

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:163-178`, `1470-1520`).
- NAV basis versus removal resale is a scoring mismatch the UI must present honestly, not paper over.
- The five-year bearing gate and the run horizon are engine rules (`perennial-blocks.ts:111`, `1528-1596`).
- Weather-driven chilling and frost come from the simulation (`chill-photoperiod.ts`).
- Whether removal can be previewed without a `dry_run` extension is a tool-contract decision.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - perennial hub fixes
- **Still open** (this report's own Gaps):
  - **The five-year timeline does not exist.** The desk's only timeline is the vintage table, which slices the last five rows (`perennial-desk.tsx:414`) and depends on year-named records (`perennial-plan.ts:58-59`, `338-363`). The block projection publishes `ageYears`, `yearsToBearing`, `nextHarvestYearIndex` and `horizonYears` (`observe.ts:1072-1093`), and none of it is drawn. - still open
  - **Block identity collapses.** `collectEntityRecords` names the nested block from `cropId` (`records.ts:99-122`), so two cherry blocks share `perennialBlock:cherry` and one is dropped by the seen-id set. - still open
  - **NAV and resale are one merged, usually empty, line.** `blockPlan` reads one matching field and labels it `NAV / resale` (`perennial-plan.ts:234-241`); the block record has no such field. The structure's resale is in the Equipment desk (`equipment-desk.tsx:1617-1619`), and `get_perennial_status` already returns both `salvageValueCents` and `realizableValueCents` (`registry/perennial-blocks.ts:560-600`) - but only to the tool reader. - still open
  - **Removal has no preview.** The tool posts salvage and a same-year charge with no `dry_run` (`registry/perennial-blocks.ts:437-458`), even though the engine returns `salvageValueCents`, `salvageBasis`, `sameYearRemovalChargeCents` and `removedStructureId` (`perennial-blocks.ts:1339-1459`). - still open
  - **The horizon warning is a tool string.** `paybackBeyondHorizon` and its warning sentence live in `get_perennial_status` (`registry/perennial-blocks.ts:574-590`), and the alert prints raw cents (`observe-alerts.ts:1058-1063`). - still open
  - **Chill has no meter.** 1,000 hours is the headline requirement and no accrued value is projected (`observe.ts:1072-1093`). - still open
  - **The band is inconsistent.** The prompt teaches 105-165%, the engine rejects above 100 (`perennial-blocks.ts:580-582`), and the target is 68 (`:172`). - still open
  - **Establishment is an unprepared form.** `cropId` options come from the annual crop catalog (`entity-options.ts:60`), which excludes orchard ids (`registry/perennial-blocks.ts:149-151`), and training is free text. - still open
  - **No anniversary note, no tutorial, no hint.** Nothing in the frontend mentions orchard anniversaries, the tutorial chain omits perennials (`tutorial.ts:74-107`), and hints omit them (`hints.ts:3-35`). - still open
  - **The biennial explanation is absent.** The factor applies silently at harvest (`perennial-blocks.ts:1504-1509`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
