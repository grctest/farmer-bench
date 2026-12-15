# Perennial orchard and vineyard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/17-perennial-orchard-vineyard-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennial desk already has a block board, per-block bearing and crop-load reads, wrap-around window alerts, a vintage timeline separate from fruit lots, and prune/thin/harvest verbs; but there is no profile comparison, no establishment flow with a payback warning, no sell passport with a lien chip, no exit preview and no perennial season reconciliation.

## What the prompt asks for

- An Orchard card on the farmstead map and a Block screen with Profile, Care, Yield, Sell, Exit and Season tabs, plus an orchard calendar.
- A header with block count, the youngest block's years to bearing, the next care window, overdue care, fruit lots and stand NAV.
- Profile comparison: years to bearing per crop, establishment cost, training factor, season, and a payback-beyond-season chip.
- Establish a block on an eligible field, see the NAV created, and accept that annual planting is excluded there.
- Prune and thin once a year inside windows that cross the year boundary, without duplicate charges.
- A recorded yield score clearly distinguished from a harvested lot.
- Harvest a bearing block, grade the lot, and sell with the lien gate and the settled price visible.
- Exit: remove a block, release the field, salvage what is salvageable, and leave no residual NAV.
- Reconcile the bet: costs against sale and salvage, cash against both NAV bases at day 365, including a block that cannot bear this season.
- Warnings: overdue care, closing window, juvenile block, lien, rejected price, payback beyond season.
- Error recovery for an occupied field, an already-pruned block, an invalid yield score, a duplicate id and lien release.
- Accessibility: keyboard path, icon-plus-word state, units, calendar list view, reduced motion, 8th-grade copy with bearing age, training system, crop load and NAV explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Orchard card on the map and a Block screen with tabs | partial | yes | partial | The map draws field, herd, building and apiary cards only (`farm-board.tsx:481-575`); the Perennial desk is one Office tab (`office-dialog.tsx:103-106`, `261`) with stacked panels instead of Profile/Care/Yield/Sell/Exit/Season tabs (`perennial-desk.tsx:251-694`). |
| Header with blocks, youngest bearing year, next care, overdue, lots, NAV | partial | partial | partial | Header badges show blocks, acres, varieties, ready and frost watch (`perennial-desk.tsx:252-264`); NAV, next care and overdue are not in the header. |
| Profile comparison with payback warning | no | yes | partial | `get_perennial_profiles` is a registry tool (`tools/registry/perennial-blocks.ts:554`) with the profile table (`engine/perennial-blocks.ts:114-255`); the desk has no comparison, and the harvest gate hardcodes "first fruit in year 4 or later" (`perennial-desk.tsx:633-639`). |
| Establish with capital and NAV change | partial | yes | partial | `establish_perennial_block` exists (`tools/registry/perennial-blocks.ts:141`); the empty state is a sentence (`perennial-desk.tsx:532-537`) and establishment is only a generic quick action (`673-692`). |
| Prune and thin once a year in windows | yes | yes | partial | Block hub renders Prune and Thin buttons per block (`perennial-desk.tsx:630-640`); window alerts handle wrap-around spans (`perennial-plan.ts:68-74`, `476-504`) and draw a window strip (`perennial-desk.tsx:482-489`). |
| Recorded yield versus harvested lots | partial | partial | partial | A vintage timeline table (`perennial-desk.tsx:400-448`) and a separate fruit-lot grid (`496-530`) come from different patterns (`perennial-plan.ts:401-426`, `429-455`); neither is labelled advisory or inventory. |
| Harvest a bearing block into a lot | yes | yes | partial | The Harvest button is disabled with the bearing reason (`perennial-desk.tsx:633-639`); the action comes from the catalog filter (`552-560`). |
| Sell with lien gate and settled price | partial | yes | partial | Fruit lots show product id, quantity and value (`perennial-desk.tsx:509-525`); the sale gate banner exists as a component (`sale-gate-banner.tsx`) but is not used here, and no lot card shows a lien chip or settled price. |
| Exit preview with salvage and NAV | no | yes | partial | `remove_perennial_block` is a registry tool (`tools/registry/perennial-blocks.ts:507`); the desk has no Exit panel and no salvage or residual-NAV preview. |
| Season reconciliation, cash versus NAV | no | no | partial | The season recap shows cash, debt and NAV (`season-recap.ts:112-208`) and the HUD a net-worth line (`farm-summary.tsx:231-233`); no perennial cost-versus-sale-and-salvage view exists. |
| Warnings and recovery | partial | partial | partial | Block warnings and chill/crop-load/frost checks exist (`perennial-plan.ts:226-395`), and window alerts show days late (`perennial-desk.tsx:450-494`); occupied-field, duplicate-id and lien errors are only journal text. |
| Accessibility | partial | partial | n/a | Units are formatted (`perennial-desk.tsx:64-70`), window strips carry labels (`work-window-strip.tsx:14`); there is no full-year calendar list toggle and no text diff for block changes. |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- **No profile comparison.** `PERENNIAL_PROFILES` holds bearing ages, costs and training factors (`engine/perennial-blocks.ts:114-255`), but the desk never compares crops; the ``get_perennial_profiles`` read is a generic specialist action.
- **The bearing gate is hardcoded.** `perennial-desk.tsx:633-639` says "year 4 or later" for every crop, which is wrong for grapes and peaches if their profile differs (`engine/perennial-blocks.ts:114-255` is the authority).
- **Establishment has no Guided home.** The empty state is one sentence (`perennial-desk.tsx:532-537`); there is no crop choice, training system, capital, NAV change or payback warning before commitment.
- **The header omits NAV and the next window.** It shows counts only (`perennial-desk.tsx:252-264`); the block plan prints a NAV/resale line only when a record field happens to match (`perennial-plan.ts:297-304`).
- **No orchard calendar.** Window alerts and a phenology strip exist (`perennial-desk.tsx:450-494`, `648-671`), but no month grid, no list/table toggle and no "next open year" line after a missed window.
- **Yield history is not labelled as advisory.** The vintage table (`perennial-desk.tsx:400-448`) and fruit lots (`496-530`) are separate by title only, with no shared legend saying one is a note and the other inventory.
- **Selling lacks the passport.** A fruit lot shows `productId` (`perennial-desk.tsx:510`) but not grade basis, settled price, lien state or the caller-price rejection path; `sell_perennial_fruit` is a generic form (`tools/registry/perennial-blocks.ts:424`).
- **Exit is Manual only.** No remove button, salvage estimate, field-release summary or "NAV that will disappear" line is rendered (`tools/registry/perennial-blocks.ts:507`).
- **No season view.** There is no establishment plus care minus sale plus salvage, and no side-by-side of the two NAV bases.
- **Juvenile blocks feel like a dead end.** The disabled Harvest reason (`perennial-desk.tsx:633-639`) names a wait but the card does not show progress toward bearing or the next open year after a missed window.
- **Care stamps are thin.** They are whatever selected fields match `/prune|thin/` (`perennial-desk.tsx:236-238`); the hub does not call out a skipped year.
- **Ids are on the surface.** Block ids print in monospace (`perennial-desk.tsx:291`, `310`, `504`, `595`) and the phenology strip repeats them (`665`).
- **The glossary is missing the words.** Only NAV exists (`glossary.ts:346-350`); bearing age, training system and crop load are undefined.

## Proposed UX

- **Orchard card on the map:** a tree tile beside herd and apiary tiles (`farm-board.tsx:537-575`) badged with block count, the nearest care window and overdue care; selecting it opens the Block screen.
- **Block screen header:** blocks, acres, the youngest block's years to bearing, the next care window, overdue count, fruit lots and stand NAV, each with an icon and a word.
- **Tabs:** Profile, Care, Yield, Sell, Exit, Season. The existing panels map onto them rather than being duplicated.
- **Profile:** one row per crop with years to bearing, establishment cost, training factor and season, plus a payback chip that reads "beyond this season" and a "what this means" line. The chip repeats in the establish confirm.
- **Establish:** field picker limited to eligible fields, crop, training system, capital, a preview of the NAV created and the annual-planting exclusion, and a confirm with the payback warning on screen.
- **Care:** a 12-month calendar with wrap-around bands, the today marker and the next open year named when a window is missed; each block shows its prune and thin stamp for the year, and an overdue row links to the action.
- **Yield:** "Recorded history (advisory)" as a chart with a table toggle beside "Harvested lots (inventory)" as a list, visually distinct; Harvest is enabled only when bearing and in season.
- **Sell:** a lot passport - product, pounds, grade, grade basis, settled price with unit, lien chip with release path, and a preview that shows the rejection when the caller price is refused.
- **Exit:** a preview with salvage estimate, field release, structure removal and the NAV that disappears, then a confirm; the field returns to annual planting.
- **Season:** establishment plus care minus sale plus salvage, cash, and both NAV bases side by side, with a plain note when a block's bearing age exceeded the season.
- **Empty state:** "No blocks yet. Compare profiles first - some crops bear fruit after this season ends."
- Progressive disclosure: header always; block hub and windows one layer; yield, sell and exit deeper; raw forms in Manual.

## Data and server needs

- Project the perennial profile catalog (bearing age, establishment cost, training factors, season) into the Guided context so the comparison and the gate read the same numbers as `get_perennial_profiles` (`tools/registry/perennial-blocks.ts:554`).
- Project block NAV per block with its basis plus the stand total, instead of relying on an optional record field (`perennial-plan.ts:297-304`).
- Project a lot passport: lien state, release tool, settled grade price and unit, and the caller-price rejection reason.
- Project care stamps per block per year and the next open year after a missed window.
- Project the exit preview (salvage, field release, structure removal, NAV removed) as a dry run of `remove_perennial_block`.
- Type the field/perennial seam: `TurnContext.fields` is `unknown[]` (`protocol.ts:4181`), so `perennial-desk.tsx:78-106` re-parses every field record by regex.
- Keep `redactSeeds` in force: bearing age, cost and NAV are player-facing; yield draws stay sealed.
- Any value the engine does not publish shows "unavailable", never a UI estimate.

## Accessibility

- Full keyboard path: map -> Orchard card -> tabs -> block -> dialog -> confirm, with focus trapped and restored (`action-dialog.tsx:132`).
- No colour-only state: juvenile, bearing, pruned, thinned, lien and overdue each carry an icon and a word.
- Units always: years, lb, ¢/lb, $/acre, % - with tabular figures for money (`perennial-desk.tsx:64-70`).
- The orchard calendar needs a list view and a table toggle; the window strip already carries an aria-label (`work-window-strip.tsx:14`).
- Reduced motion removes block and lot animations; the settled values remain.
- 8th-grade copy; bearing age, training system, crop load and NAV get glossary entries on first use (`glossary.ts:346-350` has NAV only).

## Player mental model and learnability

- **Prerequisites:** perennials take years to bear, care happens in windows, a block occupies a field, and NAV is not cash.
- **Likely misconception:** "plant it and harvest this year." The profile and the confirm must both state the years to bearing, and the block card must repeat it while the block is juvenile.
- **First success:** establishing a block and seeing it on the calendar with its next care window.
- **Teaching order:** profiles, establishment, care windows, yield versus harvest, selling, exit.
- **Safe practice:** practice mode; an exit previews salvage before confirm; establishment is confirmed with the payback warning visible.

## Usability risks

- **A block is bought that cannot fruit this season** - prevention: the payback chip and an explicit "first harvest: year N" from the profile in the confirm; recovery: exit with salvage, or keep it for NAV and read the season note.
- **Advisory yield history is read as inventory** - prevention: separate panels with different styling and a shared legend; recovery: the lot passport.
- **A care window is missed** - prevention: the calendar plus an inbox alert; recovery: the block card names the next open year and the quality consequence.
- **Trust risk - NAV is read as money in hand** - prevention: every NAV figure carries its basis label; recovery: the season view separates cash from NAV.
- **A sale is rejected after the player commits a price** - prevention: the settled price is shown and the preview warns; recovery: accept the settled price or cancel.

## Emotional experience and pacing

- **Before:** patience and ambition - the orchard as a long promise.
- **During:** a stewardship rhythm, with calendar tension as windows open and close.
- **After:** satisfaction at the first fruit; acceptance when the block is a longer bet than the season.
- **Peak and ending:** the first harvested lot is the peak; the season reconciliation is the ending. Remove the dead-end feeling: a juvenile block should feel like a known wait, not a bug.

## Juice and feedback moments

- **Block established** (level 2): the rows appear on the orchard map and the block card slides in; reduced motion: static map; sound: a soft planting press, opt-in.
- **Care stamp** (level 1): the annual stamp marks the block card; reduced motion: static stamp; sound: none.
- **First fruit lot** (level 3): the lot appears with its grade and the block card glows once; reduced motion: static lot; sound: a warm chime, opt-in.
- **Season reconciliation** (level 2): cash and both NAV bases align in one table; reduced motion: final numbers; sound: none.
- Establishment confirms, prune forms and sale previews stay at level 1.

## Open questions

- Should a juvenile block's NAV growth be shown each year so a long bet feels alive?
- Is the calendar or the block card the better place to teach wrap-around windows?
- In a campaign, should a block carry across seasons - or is every run exactly one year?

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
- [ ] No raw tool name, JSON or block/lot id appears on a player surface; field and block pickers show human names with acres and bearing year.
- [ ] Yield score, crop load and sale quantity are bounded, unit-labelled and defaulted; weight and price figures distinguish measured from estimated.
- [ ] The establish and sell dialogs show current state (years to bearing, lien) next to the choice and the full deal before commitment.
- [ ] Each action ends in an in-dialog receipt, and the Block screen is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: a juvenile block refusing harvest with the bearing year, and the lien gate blocking a sale with its release path.

## Core dependencies (out of scope)

- Bearing ages, training factors, quality effects and care windows are engine and catalog truth (`engine/perennial-blocks.ts:114-255`).
- Block NAV, salvage accounting and field occupancy are engine authority.
- Lien release is engine-owned.
- Bearing ages can exceed the 365-day horizon; the UI must disclose that rather than imply a harvest.
