# Root-crop storage specialist (potatoes and sugar beets) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/24-root-crop-storage-farmer.md`. Focus: the Guided Farm experience of a root-crop enterprise where cure and storage are the edge.

## Player fantasy

You are the keeper of the pile. A root crop is alive in storage - it breathes, it shrinks, it can rot - and your edge is the cure and the store: knowing when to cure, what the pile needs, and when to sell before the grade slips. You want to feel like a storage specialist: calm, watching the condition and the shrink, and proud of a lot that still holds its value in February.

## Goals

- **Plan around the windows**: planting and harvest windows, root price units, rotation pressure and the storage space you will need.
- **Plant clean**: seed potatoes or sugar beets with proper rotation spacing and seedbed preparation.
- **Tend the crop**: scout, spray within label and re-entry gates, watch blight pressure, and irrigate.
- **Harvest into graded lots**: blight, cure outcome, harvest damage, tare, root units, grade and storage quality all attached to the lot.
- **Cure and store**: build root storage, cure properly, and store by weight while Night shrink and grade change are visible.
- **Sell well**: spot or a supported direct channel with the grade and storage adjustment, freight, lien and withdrawal gates in view.
- **Learn the pile**: sell before or after curing, watch a long-stored lot downgrade, and compare a second cycle.

## Where it appears

- **Guided Farm:** a Root Crop card on the farmstead map; a Root desk with Field, Harvest, Storage, Lots and Sell tabs; suggestion cards ("Lot P-3 has lost 4% and a grade - sell or move it"); journal lines and inbox results.
- **Manual:** the storage and operations tool groups (`build_root_storage`, `store_root_crop`, `sell_spot`) with lot and bin pickers - brief here.
- **AI cockpit:** a root job view showing calls, lot quality deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the Root card: fields, lots, storage occupancy against capacity, average storage days, the grade trend and the current price.
2. **Choose** the next move: plant, tend, harvest, build storage, cure, store, sell.
3. **Confirm** after a preview of cost, capacity, the expected shrink range and the sale net with the grade adjustment.
4. **See** the result: a graded lot, a stored lot, a Night shrink line, a grade change, cash.
5. **Plan** the next lot - or the sale that protects this one - from what the storage is telling you.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plan the season | Root desk | - | Shows windows, price units, rotation pressure and storage needed |
| Order seed | Inputs | Seed potatoes or sugar beet, quantity | Delivers with cost and timing |
| Plant | Field > Plant | Field, crop, date | Creates a planting work order |
| Scout, spray, fertilize, irrigate | Field card | Field | Standard operations with label and re-entry gates |
| Harvest | Field > Harvest | Field, date | Creates graded lots with quality attached |
| Build root storage | Storage > Build | Size, site | Posts capital, creates capacity in cwt, and changes NAV |
| Cure and store | Storage > Store | Lot, bin | Applies curing and storability, and records occupancy |
| Sell | Market > Lots | Lot, outlet, quantity | Grade and storage-adjusted ticket with freight and gates |

- Lot and bin are pickers showing each lot's grade and cwt and each bin's free capacity inline; sell quantity is bounded by the lot's stored cwt and defaults to it.
- Build size is a bounded number of bins or cwt with the catalog's sizes offered, and the capital preview shows the NAV change before the build is confirmed.

## Screens and panels

- **Root header (always visible):** fields, lots, storage occupancy and capacity, average days stored, grade trend and current price.
- **Harvest card:** blight score, cure outcome, harvest damage, tare, units, grade and storage quality - each with its source.
- **Storage card:** bins with condition, a capacity bar in cwt, shrink to date, grade trend and a "needs attention" state.
- **Lot passport:** source field, grade at harvest, grade now, quantity now against quantity at harvest, and the unit conversion between cwt and tonnes.
- **Sell ticket:** base price, grade adjustment, storage adjustment, freight and net - each line sourced.
- **Season view:** storage capital, shrink, freight and sale proceeds, with NAV.
- **Empty state:** "No root lots yet. Harvest a field and the storage card will show what fits."

## Feedback and consequences

- **Before commitment:** storage cost and capacity, the curing requirement, an expected shrink range labelled as an estimate, and the sale net with its grade adjustment.
- **After commitment:** the lot is stored, occupancy updates, a Night shrink line posts, a grade change appears, cash posts on sale.
- **Warnings:** blight pressure, frost risk, storage full, shrink trending up, a grade slipping, a lien and a withdrawal.
- **Never hide:** shrink, a grade downgrade, that a price is storage-adjusted, or whether a value is an estimate rather than a settled number.
- **In-dialog receipt:** storing and selling end on a receipt inside the dialog - bin, occupancy after, grade seal, shrink range as an estimate; on sale the base, grade and storage adjustments, freight and net - staying until dismissed, with "Sell another lot".
- **Deal visible before commitment:** the store and sell dialogs show capacity before -> after, grade now, and cash before -> after beside the confirm button, with the shrink range marked as an estimate.

## Progression and unlocks

- **New player:** one field, one lot - "Harvest your first roots" -> "Cure and store" -> "Sell a lot".
- **Mid game:** a second bin, the storage condition, and a sale timed by grade.
- **Later:** long storage, direct channels, and a season comparison of sell-early versus hold.

## Failure and recovery

- "This lot needs curing before storage. Curing is 6 of 10 days complete." -> the lot card shows the countdown.
- "Storage is full (4,200 of 4,200 cwt)." -> sell a lot, or build more capacity.
- "The re-entry interval is active for 12 hours." -> wait, or choose a product with a shorter interval; inputs are preserved.
- "This lot is under a lien and cannot be sold until the lender releases it." -> the lien chip names the release path.
- "The buyer will not take that price. The settled grade-adjusted price is $14.20/cwt." -> accept or cancel.
- "Frost protection and clamp condition come from the storage structure." -> choose a structure with the capability; they are not typed settings.
- "Root lots do not use grain bin preparation." -> an explainer, not an error, with the root curing path.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Field work and hauling are work orders: the player picks machine and crew, and the queue shows when they run.
- Storage monitoring is a Night system: the shrink and grade change are posted with a cause, never silently.
- Any automatic ventilation or monitoring, when owned, appears as an asset with condition and last run - always with a manual check.

## Accessibility and comfort

- Full keyboard path: map -> Root card -> tabs -> lot or bin -> dialog -> confirm, with focus trapped and restored.
- No color-only state: stored, curing, shrinking, downgraded and lien each carry an icon and a word.
- Units always: cwt, t, %, °C, $/cwt, with tabular figures.
- The storage and grade charts have text summaries and table toggles.
- Reduced motion removes the fill and count-down animations; the settled values remain.
- 8th-grade copy; "cure", "tare", "cwt" and "storability" are explained on first use.
- At 360 px the Storage tab shows one bin card at a time with its capacity bar full width, and the lot passport stacks harvest grade above grade now; no horizontal overflow and every tab is at least 44 px tall.
- Axe is clean on the Root desk and with the sell dialog open; the capacity bar carries its numbers as text, and lot controls are named by lot and grade, matching what is visible.

## Player mental model and learnability

- **Prerequisites:** roots are alive in storage; curing heals them; temperature and condition affect rot; grade can fall over time; root lots are weighed in cwt or tonnes.
- **Likely misconception:** "Storage is a shelf, and grain drying rules apply." Root curing is not grain drying - the storage card must say so and never ask for bin preparation.
- **First success:** storing the first lot and seeing its shrink line the next morning.
- **Teaching order:** plan, plant, tend, harvest, cure and store, sell, then compare.
- **Safe practice:** practice mode; a sale is previewed with the grade adjustment; storage cost is previewed before building.

## Usability risks

- **Grain drying rules are applied to roots** - prevention: root-specific language and no bin-prep requirement; recovery: a one-line explainer with the root curing path.
- **The player is asked to type storage conditions** - prevention: clamp condition and frost protection are shown as properties of the structure, never editable fields; recovery: build or upgrade storage.
- **Shrink is mistaken for a bug** - prevention: a nightly shrink line with its cause and rate; recovery: the lot history.
- **Trust risk: a storage-adjusted price is shown without the grade** - prevention: the ticket shows grade at harvest and grade now before the price; recovery: the receipt repeats both.
- **A missing shrink value reads as zero shrink** - prevention: a bin with no reading says "shrink not yet measured", never 0%; recovery: the next Night line fills it.
- **The sell dialog traps the player** - prevention: Escape closes with a discard guard and focus returns to the lot row; recovery: the draft quantity is preserved.

## Emotional experience and pacing

- **Before:** custodial pride - the harvest is only half the job.
- **During:** watchful calm over a living pile, with a decision when the grade slips.
- **After:** satisfaction when a lot holds; resolve when it has to be sold.
- **Peak and ending:** the first post-storage sale is the peak; the season reconciliation is the ending. Remove the mystery around shrink.

## Juice and feedback moments

- **Lot stored** (level 2): the bin fills and the lot passport gets its grade seal; reduced motion: the final bin; sound: a soft pour, opt-in.
- **Night shrink** (level 1): the quantity ticks down with the cause beside it; reduced motion: static delta; sound: none.
- **Grade downgrade** (level 2): a calm amber card with the lot and the cause; reduced motion: static card; sound: one low note, opt-in.
- **Winter sale** (level 3): the ticket settles line by line; reduced motion: final numbers; sound: a coin settle, opt-in.

## Open questions

- Should shrink be visible daily, or only at sale, to keep storage from feeling like a spreadsheet?
- How many days should a student store before the grade lesson lands?
- Is cwt or tonnes the better default unit for students?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Harvest shows blight, cure outcome, damage, tare, units, grade and storage quality with their sources.
- [ ] Root storage capacity is in cwt, and a lot's occupancy converts correctly.
- [ ] Grain bin preparation and drying are never required for root curing.
- [ ] Storage conditions come from the structure, never from typed fields.
- [ ] Night shrink and grade change appear with a cause.
- [ ] Sale applies the grade and storage adjustment, freight, lien and withdrawal gates, and rejects a caller price.
- [ ] The season view reconciles storage capital, shrink, freight and sales.
- [ ] No raw lot, bin or tool id is shown on the Root desk; ids live only in the lot passport disclosure.
- [ ] Quantity, build size and sell amount are bounded, unit-labelled (cwt, t, $/cwt) and defaulted from the lot or bin.
- [ ] The store and sell dialogs show capacity and grade state next to the choice, and end on an in-dialog receipt.
- [ ] The Root desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the lot row.
- [ ] A test names the behaviour: a bin without a shrink reading renders "not measured", never 0%.

## Core dependencies (out of scope)

- Blight, cure outcome, sugar-beet quality, shrink and grade decay are engine models.
- Root unit conversion and storage capacity are engine authority.
- Storage profiles and structure costs are catalog truth.
- Market pricing, grade discounts and freight are engine and catalog truth.
- Root lots must not be routed through grain drying or bin preparation.
