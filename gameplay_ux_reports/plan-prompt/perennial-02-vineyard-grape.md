# Vineyard grape - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-02-vineyard-grape.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The vineyard is the priciest perennial in the engine and has the steadiest biennial swing, but the Perennial desk shows the same generic record card for vines as for apples: no profile, no training-style choice, no vintage timeline fed by block data, and no chill or crop-load band.

## What the prompt asks for

- The vineyard as a premium, long-horizon asset: $22,000 an acre to establish, $0.80 a pound of fruit when it comes.
- Honesty about 700 chill hours and three years to bearing: no grape sale in a single 365-day run.
- The winter craft taught: prune in the dormant window 345-60, thin to the load band, once each per year.
- The lightest biennial swing of any orchard shown, so vines read as steadier than apples or peaches.
- The training system framed as a style choice with a cost and a yield consequence.
- NAV and block history tracked across years.
- Guided Farm: Shop > Perennials vineyard profile, a row-striped Vineyard block card, prune/thin alerts, a Holdings NAV card.
- Manual: the perennial tools, the block picker, Records > Fields > Vineyard.
- An AI trace of the vineyard plan and a "not bearing this run" note.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Profile card: 700 chill, year 3, $22,000/ac, 8,000 lb at 80¢, window 345-60 | no | partial | partial | constants at `perennial-blocks.ts:131-146`; only `get_perennial_profiles` shows them (`registry/perennial-blocks.ts:461-515`); no Perennials shop (`shop-dialog.tsx:8-15`) |
| Establish with field, acres and training style | no | partial | partial | schema form (`registry/perennial-blocks.ts:141-238`); cost and structure posted at `perennial-blocks.ts:399-510`; training style is a free-text field |
| Prune in the dormant window 345-60, once | no | partial | partial | engine guard `perennial-blocks.ts:513-565`; alert at `:1649-1700`; no calendar band or schedule verb in the UI |
| Thin to the band, once | no | partial | partial | engine `perennial-blocks.ts:567-646` caps input at 100 (`:580-582`); target load 70 (`:140`); no dial |
| Inspect: age, load, chill, history, NAV | partial | partial | partial | desk Age/Bearing lines (`perennial-plan.ts:151-159`, `243-282`); crop load `:204-232`; chill absent from the projection (`observe.ts:1072-1093`); NAV line has no field `perennial-plan.ts:234-241` |
| Vintage timeline of the block's years | partial | partial | no | `vintageTimeline` exists (`perennial-plan.ts:338-363`) and renders at `perennial-desk.tsx:391-439`, but reads year fields the block record does not carry, so it is always empty |
| Harvest with "not bearing yet" | partial | partial | partial | `harvest_perennial_block` (`registry/perennial-blocks.ts:337-375`); `NOT_BEARING` at `perennial-blocks.ts:987-992`; no copy (`language.ts:3-30`) |
| Sell fruit at grade when it exists | partial | partial | partial | `sell_perennial_fruit` (`registry/perennial-blocks.ts:378-395`); lots list without a sell verb (`perennial-desk.tsx:466-500`) |
| Remove with salvage | no | partial | partial | `remove_perennial_block` (`registry/perennial-blocks.ts:437-458`); salvage math `perennial-blocks.ts:1339-1459`; no remove card |
| Biennial note after a heavy year | no | no | no | biennial strength 0.07 (`perennial-blocks.ts:139`), factor at `:1504-1509`; no copy anywhere |

Legend: `yes` = shipped and legible in that mode; `partial` = data or a control exists but the player cannot see or complete the loop; `no` = nothing in that mode.

## Gaps

- **The vintage timeline cannot show a vintage.** It is built from records whose fields match `vintage|year|harvest_year` (`perennial-plan.ts:58-59`, `338-363`); the block projection has `ageYears` and `nextHarvestYearIndex` (`observe.ts:1072-1093`), neither of which matches, so the panel always reads "No year or vintage records yet."
- **The block id is the crop, not the field.** The nested `perennialBlock` has no id, so `collectEntityRecords` names it from `cropId` (`records.ts:99-122`); two vineyards collapse into `perennialBlock:grape` and neither card says which field it is.
- **Training style is not a choice.** `TRAINING_SYSTEMS` and their yield/cost factors exist (`perennial-blocks.ts:235-253`), but the form offers no options and the profile no comparison; the student must know `pergola` or `vertical_shoot` already.
- **The cost story is hidden.** The most expensive establishment in the game (`$22,000/acre`, `perennial-blocks.ts:141`) is a single cash posting with no preview of total cost, NAV added or years to bearing.
- **The band is inconsistent.** The prompt teaches 110-170%, the engine rejects anything above 100 (`perennial-blocks.ts:580-582`), and the target is 70 (`:140`); the penalty starts above target (`:1488-1490`).
- **Chill and NAV never appear.** The projection has no chill accrual and no NAV/resale field, so the "steady asset" framing has no number behind it in the desk.
- **Prune/thin windows are invisible until they are late.** Engine alerts name the window (`perennial-blocks.ts:1649-1700`), but the desk's window panel is fed by keys the record lacks (`perennial-plan.ts:61-62`, `395-428`).
- **The biennial steadiness is unteachable.** No surface explains that 0.07 is gentler than apple's 0.18, so the vineyard's defining trait is invisible.
- **Harvest is offered before bearing.** Quick actions include the harvest tool (`perennial-desk.tsx:553-573`) with no year gate shown, so the verb fails rather than explains.
- **No tutorial or hint.** The tutorial chain has no perennial objective (`tutorial.ts:74-107`) and no vineyard hint exists (`hints.ts:3-35`).
- **Frost/bloom strip is empty.** The phenology strip needs bloom or harvest keys on the block record (`perennial-desk.tsx:137-153`, `528-551`), which the projection does not carry.

## Proposed UX

- **Vineyard card** in a Perennials hub, titled `Vineyard · F3 · 8 ac`, with a row-striped tile, chips `Year 1 of 3`, `Chill 540/700 h`, `Prune due`, `NAV $176,000`, and a `Steady bearer` note explaining the small biennial swing.
- **Profile card** with the prompt's one-liner in words, a `Bears in year 3` ribbon, `No grape sale this run` chip, and a training comparison: `Pergola 1.15x yield / 1.18x cost`, `Vertical shoot 1.08x / 1.05x`, `Spur-pruned 0.96x / 0.92x`, `Open center 1.00x`.
- **Establish flow**: field picker on the map, acres prefilled, training cards with the deltas, preview (`Total cost $176,000`, `NAV added`, `First vintage in year 3`, `This run ends first`), confirm, block tile, NAV posting.
- **Vintage timeline** rebuilt from block data: three columns - planted, trained, first crop - with the current run's position lit and a caption "This run is one step on a longer road."
- **Block card sections**: age tracker, chill meter against 700, prune/thin chips with window dates, crop-load dial capped at 100 with the 70% target, NAV beside removal resale, and one next action.
- **Harvest row** disabled with "First vintage in year 3 - this run ends at year 1" and a timeline link.
- **Remove dialog**: "Book value $176,000 · Removal pays $140,800" with the difference explained.
- **Window alert card**: "Prune window opens in 5 days (day 345)" with `Schedule it`.
- **Empty state**: "No vineyard yet. It is the priciest and steadiest perennial."

## Data and server needs

- Extend `perennialBlock` (`observe.ts:1072-1093`) with `fieldId`, `acres`, `trainingSystem`, chill accrued/required, both windows, `targetCropLoadPct`, `establishmentCostCents`, `salvageValueCents` and `biennialStrength`.
- Feed the vintage timeline from `establishedYearIndex`, `bearingAgeYears`, `nextHarvestYearIndex` and the block's yield history rather than from free-form year records (`perennial-plan.ts:338-363`).
- A `desks.perennial` projection folding `get_perennial_status` and `get_perennial_profiles` (`registry/perennial-blocks.ts:461-600`) into typed block cards.
- Expose the training factor table and the window state from the clock at establish and care time.
- Keep cents in the payload and format dollars in the view; do not merge NAV and resale into one field.

## Accessibility

- Age is text (`Year 1 of 3`) with a labelled dot timeline.
- The chill meter is a `progress` with `aria-valuetext="540 of 700 chill hours"` and a plain sentence.
- The crop-load control is a numeric input plus a dial, with the band and target in words.
- The vintage timeline is a keyboard-navigable list of years, read as "Year 1: established, no fruit".
- Windows are calendar bands with text dates, not day numbers alone.
- Reduced motion stops the vine-row sway; the numbers remain.
- NAV and resale are a labelled table with tabular figures.

## Player mental model and learnability

- **Prerequisites:** the student has seen an orchard block or read the perennials intro, and knows a perennial is an asset.
- **Likely misconception:** the priciest block should pay soonest. The profile puts $22,000/acre and year 3 side by side, and the timeline shows where this run sits.
- **First success:** establish a vineyard, then prune it inside the 345-60 window and see the prune chip update.
- **Teaching order:** profile and cost → establishment and NAV → the winter prune → thinning and the target → the age tracker → the vintage timeline.
- **Safe practice:** a failed establishment changes nothing (`perennial-blocks.ts:399-510`), and blocks are inspectable without spending.

## Usability risks

- **Expecting a first vintage this run** - prevention: the preview and profile say year 3 and the harvest row is disabled with the count; recovery: the timeline shows the later crop year.
- **Pruning after the window closes** - prevention: the window band sits on the card and the action is disabled outside it; recovery: `Schedule it` queues the prune.
- **Thinning to the prompt's 110-170% band** - prevention: the dial caps at 100 with the 70% target marked; recovery: the card explains the above-target penalty and preserves the entry.
- **Confusing NAV with resale** - prevention: the card shows both, side by side; recovery: the remove preview repeats both numbers.
- **Working the wrong block after two vineyards collapse into one record** - prevention: cards are keyed and titled by field; recovery: the care form prefills `field_id` from the selected card (`perennial-desk.tsx:155-161`).

## Emotional experience and pacing

- **Before:** the romance of rows on a slope, tempered by the price.
- **During:** winter craft - prune, thin, read the chill meter.
- **After:** pride in a steady asset and a tidy block history.
- **Peak and ending:** the first prune inside the window is the peak; the NAV review is the ending. Remove the disappointment of a year with no harvest.

## Juice and feedback moments

- **Establish block** (level 2): rows appear on the tile and the NAV line settles to its value; reduced motion: instant tile and value; sound: stakes driven, opt-in.
- **Prune in window** (level 1): the chip turns done with the cost line; reduced motion: static chip; sound: a snip, opt-in.
- **Vintage timeline position** (level 1): the current year column lights as the run advances; reduced motion: static highlight; sound: none.
- **First vintage in a later run** (level 3, milestone): the timeline completes and the sale unlocks - only when it is real.

## Open questions

- Do students distinguish the vineyard's steadier biennial swing from apples without a side-by-side?
- Is the training style legible at the profile, or does it need a comparison row?
- What makes a multi-year save worth planning when a single run ends before vintage?
- Should the most expensive establishment be gated behind an orchard tutorial, or is the price itself the lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Establishment cost, NAV and years to bearing are shown before commitment.
- [ ] The game says plainly that no grape sale is possible in one 365-day run.
- [ ] Prune and thin respect the window and once-per-year rules.
- [ ] The training system changes both cost and expected yield.
- [ ] Alerts are actionable and block history persists.
- [ ] Removal credits salvage once and clears NAV.

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:131-146`, `1470-1520`).
- NAV basis versus removal resale is a scoring detail; the UI displays the engine's numbers.
- The bearing-age gate and the run horizon are engine rules (`perennial-blocks.ts:111`, `1528-1596`).
- Frost and chilling come from the weather system (`chill-photoperiod.ts`).
- Which crop-load number is authoritative - the 70% target or the prompt's 110-170% band - is a catalog/engine decision.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - perennial hub fixes
- **Still open** (this report's own Gaps):
  - **The vintage timeline cannot show a vintage.** It is built from records whose fields match `vintage|year|harvest_year` (`perennial-plan.ts:58-59`, `338-363`); the block projection has `ageYears` and `nextHarvestYearIndex` (`observe.ts:1072-1093`), neither of which matches, so the panel always reads "No year or vintage records yet." - still open
  - **The block id is the crop, not the field.** The nested `perennialBlock` has no id, so `collectEntityRecords` names it from `cropId` (`records.ts:99-122`); two vineyards collapse into `perennialBlock:grape` and neither card says which field it is. - still open
  - **Training style is not a choice.** `TRAINING_SYSTEMS` and their yield/cost factors exist (`perennial-blocks.ts:235-253`), but the form offers no options and the profile no comparison; the student must know `pergola` or `vertical_shoot` already. - still open
  - **The cost story is hidden.** The most expensive establishment in the game (`$22,000/acre`, `perennial-blocks.ts:141`) is a single cash posting with no preview of total cost, NAV added or years to bearing. - still open
  - **The band is inconsistent.** The prompt teaches 110-170%, the engine rejects anything above 100 (`perennial-blocks.ts:580-582`), and the target is 70 (`:140`); the penalty starts above target (`:1488-1490`). - still open
  - **Chill and NAV never appear.** The projection has no chill accrual and no NAV/resale field, so the "steady asset" framing has no number behind it in the desk. - still open
  - **Prune/thin windows are invisible until they are late.** Engine alerts name the window (`perennial-blocks.ts:1649-1700`), but the desk's window panel is fed by keys the record lacks (`perennial-plan.ts:61-62`, `395-428`). - still open
  - **The biennial steadiness is unteachable.** No surface explains that 0.07 is gentler than apple's 0.18, so the vineyard's defining trait is invisible. - still open
  - **Harvest is offered before bearing.** Quick actions include the harvest tool (`perennial-desk.tsx:553-573`) with no year gate shown, so the verb fails rather than explains. - still open
  - **No tutorial or hint.** The tutorial chain has no perennial objective (`tutorial.ts:74-107`) and no vineyard hint exists (`hints.ts:3-35`). - still open
  - **Frost/bloom strip is empty.** The phenology strip needs bloom or harvest keys on the block record (`perennial-desk.tsx:137-153`, `528-551`), which the projection does not carry. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
