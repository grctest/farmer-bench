# Perennial orchard / vineyard farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/17-perennial-orchard-vineyard-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennial desk is the strongest domain desk in the dashboard, with a block board, a per-block plan covering bearing, chill hours and crop load, care-window alerts, a vintage timeline, fruit lots and a phenology strip; profile comparison before establishment, a tabbed Block screen, an orchard calendar across the year boundary, an exit preview and a season reconciliation of cash against NAV bases are missing.

## What the prompt asks for

- Read before you buy: compare perennial profiles by years to bearing, establishment cost, training system and care windows, with a warning when payback falls beyond the season.
- Establish a block: commit capital on an eligible field, see the NAV it creates, and accept that annual planting is excluded there.
- Keep the care rhythm: prune and thin once a year inside windows that cross the year boundary, without duplicate charges.
- Know the difference between history and harvest: a recorded yield score is a note; a harvested lot is inventory.
- Monetize honestly: harvest a bearing block, grade the fruit lot, and sell it with the lien gate and the settled price in view.
- Exit cleanly: remove a block, release the field, salvage what is salvageable and leave no residual NAV.
- Reconcile the bet: costs against sale and salvage, cash against both NAV bases at day 365, including a block that cannot bear this season.
- An Orchard card on the map, a Block screen with Profile, Care, Yield, Sell, Exit and Season tabs, and an orchard calendar.
- Suggestion cards ("The prune window closes in 5 days"), journal lines and inbox alerts.
- Accessibility: a keyboard path, non-color juvenile/bearing/pruned/thinned/lien/overdue states, units, a calendar list view, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Orchard card on the farmstead map | partial | no | no | `farm-board.tsx:132-148` draws generic field/herd/building tiles; `view-model.ts:32-38` keeps only crop, stage and acres per field, with no block styling |
| Block screen with six tabs | partial | partial | partial | `perennial-desk.tsx:242-573` is one scrolling desk with stacked panels and no tablist; the office tab exists (`office-dialog.tsx:86-90,196`) |
| Header: blocks, youngest years to bearing, next window, overdue, lots, stand NAV | partial | partial | partial | `headerStats` shows blocks, acres, varieties, ready and frost watch (`perennial-desk.tsx:111-135`); windows are listed below (441-464); NAV only for the selected block (`perennial-plan.ts:234-241`) |
| Profile comparison with payback-vs-season chip | no | partial | partial | `get_perennial_profiles` exists (`perennial-blocks.ts:461`); no comparison component, and `bearsWithinHorizon` is never shown (`perennial-blocks.ts:1557-1560`) |
| Establish with capital, NAV change and field lock | partial | yes | partial | `establish_perennial_block` (`perennial-blocks.ts:141`); no perennial verb in `action-catalog.ts`; the preview is the generic Details/Review dialog |
| Prune and thin once a year in windows | partial | yes | partial | Care chips from block fields (`perennial-desk.tsx:227-229`), `windowAlerts` (`perennial-plan.ts:395-428`), tools at `perennial-blocks.ts:241,275`; no calendar |
| Advisory yield history separate from lots | partial | partial | partial | `vintageTimeline` (`perennial-desk.tsx:391-439`) and `fruitLots` (466-500) are separate panels, but neither is labeled advisory and there is no lot passport |
| Harvest a bearing block and mint a lot | partial | yes | partial | `harvest_perennial_block` (`perennial-blocks.ts:337`); the harvest action is generic and lots appear after the fact |
| Sell with lien gate and settled price | partial | partial | partial | Engine quote in `SaleableLots` (`market-depth.tsx:52-215`); `FruitLot` has no lien field (`perennial-plan.ts:33-40`) and no lien chip is rendered |
| Exit preview: salvage, release, NAV removed | no | partial | partial | `remove_perennial_block` (`perennial-blocks.ts:437`) and `salvageBasis: 'structure-resale'` (`perennial-blocks.ts:1460-1461`); no preview component |
| Season view: cash and both NAV bases | partial | partial | partial | Generic season recap (`season-recap.ts:139-163`) and one finance NAV (`finance-desk.tsx:773-794`); no perennial reconciliation |

Legend: yes = the mode has a working surface for this requirement; partial = a generic or incomplete surface exists; no = nothing in that mode.

## Gaps

- `src/_astro/src/components/game/perennial-desk.tsx` has no tab structure matching Profile, Care, Yield, Sell, Exit and Season; sections are stacked and some are absent.
- No profile comparison table (apple 4, grape 3, peach 3, cherry 5 years to bearing) with cost, training factor and a "beyond this season" payback chip before establishment.
- `src/_astro/src/game/perennial-plan.ts` plans one block's reported fields, but has no pre-establishment plan that compares a candidate crop against the season horizon.
- The phenology strip lists bloom and harvest windows in calendar order, but there is no orchard calendar drawing prune and thin windows across the year boundary with today marked and the next open year named when one is missed.
- `FruitLot` carries id, product, quantity, unit, grade and value only (`perennial-plan.ts:33-40`); there is no lien, settled-price or passport panel.
- No exit preview component for salvage, field release, structure removal and the NAV that disappears.
- No season reconciliation separating establishment and care cost from sale and salvage, or cash from the two NAV bases.
- `src/_astro/src/game/action-catalog.ts` has no perennial verb, so every orchard action is a specialist tool by name in the tool index.
- `DeskViews` (`protocol.ts:923-965`) has no perennial slice, so the desk reconstructs blocks from `context.records` and `context.fields` (`perennial-desk.tsx:77-105`).

## Proposed UX

- **Orchard card (farm board):** one row per block with crop, age, years to bearing, next care window and a bearing/juvenile badge; selecting it opens the Block screen.
- **Block screen:** a header (blocks, youngest years-to-bearing, next window, overdue count, lots, stand NAV) and tabs Profile, Care, Yield, Sell, Exit and Season.
- **Profile:** one row per crop with years to bearing, establishment cost, training factor and season length, plus a payback chip that reads "beyond this season" when it is.
- **Care:** a mini calendar across the year boundary with prune and thin windows, today's marker and care stamps per block; a missed window names the next open year and the quality consequence.
- **Yield:** recorded scores chart labeled "advisory history" beside a separate harvested-lots list with grade, quantity and value.
- **Sell:** lot passport with grade, settled price and a lien chip when encumbered; a sell dialog that shows the engine quote and explains a rejected caller price.
- **Exit:** a preview card with salvage estimate, field release, structure removal and the NAV that will disappear, then a confirm.
- **Season:** a table of establishment + care - sale + salvage, cash and both NAV bases side by side, with a plain note when a block's bearing age exceeded the season.
- **Primary flow:** Orchard card -> Profile -> compare apple vs grape -> Establish -> field and training system -> preview capital, years to bearing and the payback warning -> confirm -> block appears on the calendar.
- **Empty state:** "No blocks yet. Compare profiles first - some crops bear fruit after this season ends."

## Data and server needs

- Add a typed `PerennialDeskView` under `DeskViews` with profiles, blocks (age, bearing, care stamps, crop load, chill, NAV basis), windows and a season summary, so the desk stops regexing 14-field records.
- Map the perennial tools (`get_perennial_profiles`, `get_perennial_status`, `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`) into `action-catalog.ts` with block and field pickers.
- Project block NAV, salvage and field occupancy from `perennial-blocks.ts` into `TurnContext` so the exit preview and stand NAV are engine values.
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) for establishment and exit with capital, years to bearing, payback warning, salvage and NAV delta.
- Surface lien and settled price on `FruitLot` from the engine's sale gate, and reuse `market-depth.tsx:397-457` for the ticket.
- Keep `redactSeeds`; ensure block ids and NAV figures survive redaction.

## Accessibility

- Keyboard path: map -> Orchard card -> tablist -> block -> dialog -> confirm, with focus trapped and restored.
- No color-only state: juvenile, bearing, pruned, thinned, lien and overdue each carry an icon and a word.
- Units always: years, lb, ¢/lb, $/acre, % - with tabular figures for money.
- The orchard calendar needs a list view and a table toggle, not only a drawn strip.
- Reduced motion removes block and lot animations; settled values remain visible.
- Explain bearing age, training system, crop load and NAV on first use (`glossary.ts:224` currently covers only NAV).

## Player mental model and learnability

- **Prerequisites:** perennials take years to bear; care happens in windows; a block occupies a field; NAV is not cash.
- **Likely misconception:** "Plant it and harvest this year." The profile and the confirm dialog must both state years to bearing, and the block card must repeat it while the block is juvenile.
- **First success:** establishing a block and seeing it appear on the calendar with its next care window.
- **Teaching order:** profiles, establishment, care windows, yield versus harvest, selling, exit.
- **Safe practice:** practice mode; an exit previews salvage before confirm; establishment is confirmed with the payback warning on screen.

## Usability risks

- **A block is bought that cannot fruit this season** - prevention: the payback-beyond-season chip and an explicit "first harvest: year 4" in the confirm; recovery: exit with salvage, or keep it for NAV and read the season note.
- **Advisory yield history is read as inventory** - prevention: "recorded history" and "harvested lots" are separate panels with different styling and labels; recovery: the lot passport.
- **A care window is missed** - prevention: the calendar plus an inbox alert; recovery: the block card names the next open year and the quality consequence.
- **Trust risk - NAV is read as money in hand** - prevention: every NAV figure carries its basis label; recovery: the season view separates cash from NAV.

## Emotional experience and pacing

- **Before:** patience and ambition - the orchard as a long promise.
- **During:** a stewardship rhythm, with calendar tension as windows open and close.
- **After:** satisfaction at the first fruit; acceptance when the block is a longer bet than the season.
- **Peak and ending:** the first harvested lot is the peak; the season reconciliation is the ending. Remove the feeling of a dead end with no explanation - a juvenile block should feel like a known wait, not a bug.

## Juice and feedback moments

- **Block established** (level 2): the rows appear on the orchard map and the block card slides in; reduced motion: static map; sound: a soft planting press, opt-in.
- **Care stamp** (level 1): the annual stamp marks the block card; reduced motion: static stamp; sound: none.
- **First fruit lot** (level 3): the lot appears with its grade and the block card glows once; reduced motion: static lot; sound: a warm chime, opt-in.
- **Season reconciliation** (level 2): cash and both NAV bases align in one table; reduced motion: final numbers; sound: none.

## Open questions

- Should a juvenile block's NAV growth be shown each year so a long bet feels alive?
- Is the calendar or the block card the better place to teach wrap-around windows?
- In a campaign, should a block carry across seasons - or is every run exactly one year?
- Does the desk need a per-block "why no harvest" sentence when bearing age exceeds the horizon?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every profile shows years to bearing, cost, training factor and a payback-vs-season warning before establishment.
- [ ] Establishing a block changes NAV and blocks annual planting on that field.
- [ ] Prune and thin are once-per-year and window-gated, with an overdue alert.
- [ ] Recorded yield history is visibly separate from harvested lots.
- [ ] A juvenile block cannot be harvested and states when it will bear.
- [ ] Selling enforces the lien gate and shows the settled price when a caller price is rejected.
- [ ] Removing a block releases the field, posts salvage and leaves no residual NAV.
- [ ] The season view separates cash from both NAV bases.

## Core dependencies (out of scope)

- Bearing ages, training factors, quality effects and care windows are engine and catalog truth (`perennial-blocks.ts`).
- Block NAV, salvage accounting and field occupancy are engine authority.
- Lien release is engine-owned.
- Bearing ages can exceed the 365-day horizon; the UI must disclose that rather than imply a harvest.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - `src/_astro/src/components/game/perennial-desk.tsx` has no tab structure matching Profile, Care, Yield, Sell, Exit and Season; sections are stacked and some are absent.
  - No profile comparison table (apple 4, grape 3, peach 3, cherry 5 years to bearing) with cost, training factor and a "beyond this season" payback chip before establishment.
  - `src/_astro/src/game/perennial-plan.ts` plans one block's reported fields, but has no pre-establishment plan that compares a candidate crop against the season horizon.
  - The phenology strip lists bloom and harvest windows in calendar order, but there is no orchard calendar drawing prune and thin windows across the year boundary with today marked and the next open year named when one is missed.
  - `FruitLot` carries id, product, quantity, unit, grade and value only (`perennial-plan.ts:33-40`); there is no lien, settled-price or passport panel.
  - No exit preview component for salvage, field release, structure removal and the NAV that disappears.
  - No season reconciliation separating establishment and care cost from sale and salvage, or cash from the two NAV bases.
  - `src/_astro/src/game/action-catalog.ts` has no perennial verb, so every orchard action is a specialist tool by name in the tool index.
  - `DeskViews` (`protocol.ts:923-965`) has no perennial slice, so the desk reconstructs blocks from `context.records` and `context.fields` (`perennial-desk.tsx:77-105`).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
