# Perennial orchard / vineyard farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/17-perennial-orchard-vineyard-farmer.md`. Focus: the Guided Farm experience of a perennial block enterprise across a full season.

## Player fantasy

You plant for the long haul. An orchard is a bet on years, not days: capital now, fruit later, and care in windows that wrap around the calendar. You want to feel like a grower who thinks in seasons and decades - choosing a block with your eyes open about when it bears, pruning and thinning at the right moment, and deciding whether this year is for harvest, for patience, or for an honest exit.

## Goals

- **Read before you buy**: compare perennial profiles by years to bearing, establishment cost, training system and care windows - with a clear warning when payback falls beyond the season.
- **Establish a block**: commit capital on an eligible field, see the NAV it creates, and accept that annual planting is now excluded there.
- **Keep the care rhythm**: prune and thin once a year, inside windows that cross the year boundary, without duplicate charges.
- **Know the difference between history and harvest**: a recorded yield score is a note; a harvested lot is inventory.
- **Monetize honestly**: harvest a bearing block, grade the fruit lot, and sell it with the lien gate and the settled price in view.
- **Exit cleanly**: remove a block, release the field, salvage what is salvageable, and leave no residual NAV.
- **Reconcile the bet**: costs against sale and salvage, cash against both NAV bases at day 365 - including the case where the block simply cannot bear this season.

## Where it appears

- **Guided Farm:** an Orchard card on the farmstead map; a Block screen with Profile, Care, Yield, Sell, Exit and Season tabs; an orchard calendar; suggestion cards ("The prune window closes in 5 days"); journal lines and inbox alerts.
- **Manual:** the perennial tool group (`get_perennial_profiles`, `get_perennial_status`, `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `sell_perennial_fruit`) with entity pickers - brief here.
- **AI cockpit:** a block view showing calls, bearing state, NAV deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the Orchard card: blocks, each block's age and years to bearing, the next care window, overdue care, fruit lots, and the stand NAV.
2. **Choose** the next move: compare profiles, establish, prune, thin, harvest, sell, or remove.
3. **Confirm** after a preview of capital, cost, the care effect and the bearing reality - every projection labelled as an estimate.
4. **See** the result: a ledger line, a block or lot id, an updated NAV, a care stamp, a graded lot, cash.
5. **Plan** the next window on the calendar, or the exit if the bet no longer fits.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Compare profiles | Orchard > Profiles | Crop | Shows years to bearing, cost, training factors, care windows and a payback-vs-season warning |
| Establish a block | Orchard > Establish | Field, crop, training system | Posts capital, creates block and structure ids, changes NAV, and blocks annual planting on the field |
| Prune | Orchard > Care | Block, window | Once-per-year care with a cash cost and a quality effect |
| Thin fruit | Orchard > Care | Block, crop load | Once-per-year care within the crop-load bounds |
| Record yield | Orchard > Yield | Block, yield score | Advisory annual history only; it creates no inventory |
| Harvest | Orchard > Yield | Block, date | Creates a fruit lot when the block is bearing and in season |
| Sell fruit | Orchard > Sell | Lot, buyer | Grade-based value with the lien gate and caller-price rejection, then cash |
| Remove block | Orchard > Exit | Block | Releases the field, removes the structure, posts salvage and clears the stand NAV |

## Screens and panels

- **Orchard header (always visible):** block count, the youngest block's years to bearing, the next care window, overdue care, fruit lots, and stand NAV.
- **Profile comparison:** one row per crop - years to bearing (apple 4, grape 3, peach 3, cherry 5), establishment cost, training factor, season - and a payback chip that says "beyond this season" when it is.
- **Block card:** crop, established year, years to bearing, care stamps for this year, crop load, yield history, and the block's NAV with its basis.
- **Orchard calendar:** prune and thin windows drawn across the year boundary, with the current day marked and the next open year named when a window is missed.
- **Yield panel:** recorded history as a chart of scores, clearly labelled "advisory", beside the harvested lots as a separate list.
- **Sell panel:** the lot passport with grade, settled price, and a lien chip when the lot is encumbered.
- **Exit preview:** salvage estimate, field release, structure removal, and the NAV that will disappear.
- **Season view:** establishment + care - sale + salvage, cash, and the two NAV bases side by side, with a plain explanation when a block's bearing age exceeded the season.
- **Empty state:** "No blocks yet. Compare profiles first - some crops bear fruit after this season ends."

## Feedback and consequences

- **Before commitment:** establishment capital, years to bearing, the payback-beyond-season warning, the training factor, the next care cost, and a salvage estimate for an exit.
- **After commitment:** a capital ledger line, the block id, the NAV change, a care stamp, a minted lot, or cash from a sale.
- **Warnings:** overdue prune or thin, a window closing, a juvenile block that cannot be harvested, a lien on the lot, a rejected price, and a payback beyond the season.
- **Never hide:** that recorded yield is advisory, that NAV is not cash, or that a young block may not bear fruit before the season ends.

## Progression and unlocks

- **New player:** compare two profiles and see the bearing-age difference - "Compare apples and grapes" -> "Establish your first block" -> "Complete one care cycle".
- **Mid game:** the calendar, thinning, and the harvest-versus-history distinction.
- **Later:** selling graded fruit, exiting and re-establishing, and comparing seasons.

## Failure and recovery

- "This field is occupied by a perennial block; annual planting is not allowed here." -> choose another field or remove the block.
- "This block is juvenile - the first harvest is in year 4." -> read the profile; care still builds the block.
- "Pruning was already done this year." -> the card shows the next window.
- "The prune window closes in 5 days." -> the calendar opens on that block.
- "This lot is under a lien and cannot be sold until the lender releases it." -> the lien detail names the release path.
- "The buyer will not take that price. Settled grade price: 82¢/lb." -> accept the settled price or cancel.
- "The yield score must be between 0 and 1." -> the field clamps with an explanation and keeps the rest of the input.
- "A block already exists with this id." -> refresh the Orchard card; ids are never typed by hand.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Pruning and thinning appear as work orders: the player picks the crew, the calendar shows when they run, and the crew panel shows what is skipped when nobody is free.
- Harvest work binds a crew and a date; a missed date does not silently consume the season - the block card shows the remaining window.
- No automation hides a care stamp: the block card always shows what has been done this year.

## Accessibility and comfort

- Full keyboard path: map -> Orchard card -> tabs -> block -> dialog -> confirm, with focus trapped and restored.
- No color-only state: juvenile, bearing, pruned, thinned, lien and overdue each carry an icon and a word.
- Units always: years, lb, ¢/lb, $/acre, % - with tabular figures for money.
- The orchard calendar has a list view and a table toggle.
- Reduced motion removes the block and lot animations; the settled values remain.
- 8th-grade copy; "bearing age", "training system", "crop load" and "NAV" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** perennials take years to bear; care happens in windows; a block occupies a field; NAV is not cash.
- **Likely misconception:** "Plant it and harvest this year." The profile and the confirm dialog must both state the years to bearing, and the block card must repeat it while the block is juvenile.
- **First success:** establishing a block and seeing it appear on the calendar with its next care window.
- **Teaching order:** profiles, establishment, care windows, yield versus harvest, selling, exit.
- **Safe practice:** practice mode; an exit previews salvage before confirm; establishment is confirmed with the payback warning on screen.

## Usability risks

- **A block is bought that cannot fruit this season** - prevention: the payback-beyond-season chip and an explicit "first harvest: year 4" in the confirm; recovery: exit with salvage, or keep it for NAV and read the season note.
- **Advisory yield history is read as inventory** - prevention: "recorded history" and "harvested lots" are separate panels with different styling; recovery: the lot passport.
- **A care window is missed** - prevention: the calendar plus an inbox alert; recovery: the block card names the next open year and the quality consequence.
- **Trust risk: NAV is read as money in hand** - prevention: every NAV figure carries its basis label; recovery: the season view separates cash from NAV.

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

- Bearing ages, training factors, quality effects and care windows are engine and catalog truth.
- Block NAV, salvage accounting and field occupancy are engine authority.
- Lien release is engine-owned.
- Bearing ages can exceed the 365-day horizon; the UI must disclose that rather than imply a harvest.
