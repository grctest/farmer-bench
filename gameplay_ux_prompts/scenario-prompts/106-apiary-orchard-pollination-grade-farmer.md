# Apiary-to-orchard pollination-grade farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/106-apiary-orchard-pollination-grade-farmer.md`. Focus: the Guided Farm experience of a perennial fruit block that depends on rented colonies, where bloom overlap and a bloom-spray breach change the fruit grade and the apiary fee.

## Player fantasy

You run two enterprises that only work together: an orchard that needs pollinators at exactly the right week, and an apiary whose hives must be there, alive and unreserved, when the bloom opens. You want to feel the tension of a narrow window - the bloom strip turning green, the sprayer waiting, the bees flying - and to understand how a decision made in one enterprise shows up as a grade in the other. This is the seam between the orchard and the hive, made visible.

## Goals

- **Read the seam**: bloom window, hives on the block, required hives, colony strength, spray plans and the expected grade on one board.
- **Contract the hives**: see the pollination contract's bloom window, hive count and booking fee, and know which colonies are reserved.
- **Place real colonies**: confirm that the hives credited to the orchard are actual living hives, not a number typed into a form.
- **Protect the bloom**: avoid or price a bloom spray beside rented hives, and see the consequence for standing, fee and colony health.
- **Settle once**: the fruit lot grades and sells at the engine's value, the apiary fee pays once, and both enterprises appear in NAV without double credit.
- **Plan the years**: a perennial block has a bearing age; the player should see the year the block will bear and what to do until then.

## Where it appears

- **Guided Farm:** an Orchard card and an Apiary card on the farmstead map, plus a Pollination seam board; a block card with variety, age, bearing status and bloom; a hive list with reserved and free colonies; suggestion cards ("Orchard A blooms in 6 days - 4 hives needed"); journal lines and inbox results.
- **Manual:** the crop and apiary tool groups (block management, `manage_bees` contracts, spray operations) with block, field and hive pickers - brief here.
- **AI cockpit:** a seam view of calls, reserved-hive deltas, grade inputs and rejected-call codes - brief here.

## Core loop

1. **Notice** the seam board: bloom date, hives present versus required, spray plan, colony health, bearing status.
2. **Choose** an action: accept a contract, move hives, spray, feed, inspect, harvest.
3. **Confirm** after a preview that names the block, the hives, the fee, the spray risk and the expected grade effect.
4. **See** the result: a journal line, the hive pins on the block, the grade inputs, the fee line.
5. **Plan** the next bloom or the next spray window on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Accept a contract | Orchard > Seam board > Offer | Block, hive count | Reserves hives for the bloom window and sets the fee and delivery terms |
| Place hives | Apiary > Place or the block card | Site, block seam, hives | Attributes real colonies to the block |
| Inspect the block | Orchard > Block | Block | Read bloom stage, hives credited, bearing status and grade inputs |
| Spray | Orchard > Block > Spray | Product, rate, timing | Applies protection; a bloom spray beside hives is priced through standing, fee and colony health |
| Harvest | Orchard > Harvest | Block, lot | Creates fruit lots with grade from the engine's inputs |
| Sell | Orchard > Sell or Apiary > Sell | Lot, outlet | Settles the fruit and pays the apiary fee once |

- **Hive and spray controls:** the hive count is a picker over living colonies reserved to this block (never a typed number), the block and hive site are pickers, the spray timing is a select of bloom stages with the hives on the block listed beside it, and the rate has a bound and a unit; the contract term defaults to the bloom window.

## Screens and panels

- **Seam board:** a per-block row with bloom stage, hives present, hives required, colony strength, spray window, bearing status and expected grade band.
- **Block card:** variety, age, years to bearing, acres, bloom history, pollination factor and the hives credited; a bearing-status line that is honest ("Bearing in year 4 - no fruit this season").
- **Hive list:** reserved and free colonies with strength and queen status; a hive can be on only one block.
- **Spray dialog:** product, rate, timing, the bloom stage, the hives on the block and the expected effects - standing, fee docket, colony health - before confirm.
- **Grade panel:** the fruit grade with each input (pollination, weather, spray, variety) and whether it is settled or estimated.
- **Settlement ticket:** fruit lot lines and the apiary fee line, each with its source and a once-only marker.
- **Empty state:** "No orchard block yet. Plant a perennial block and keep a few colonies; the seam board appears when the first bloom is near."

## Feedback and consequences

- **Before commitment:** contract fee and hives required, hive move cost, spray cost and its bloom risk, expected grade band, and the settlement preview for both enterprises.
- **After commitment:** journal in plain language ("4 hives placed on Orchard A; bloom day 150; pollination factor applied at set"), inbox with links to the block and the apiary, cash and reserved-hive deltas.
- **Warnings:** bloom opening, too few hives, colony weak, spray planned during bloom, frost at bloom, bearing year not reached.
- **Never hide:** the bearing year, the hives actually credited, a spray's effect on the apiary, or the difference between an expected grade and the settled grade.

- **Deal before commitment:** the spray dialog shows the bloom stage, the hives on the block and the expected standing, fee and colony-health effects - each labelled estimate or settled - before Confirm, with the pollination factor and the fee previewed for both enterprises.
- **In-dialog receipt:** the settlement ticket stays in the dialog - fruit lot lines with grade, the apiary fee once with its contract and date, and the NAV attribution for each enterprise - with "View the block" and "View the apiary".

## Progression and unlocks

- **New player:** "Keep colonies alive" -> "Place hives on a blooming block" -> "Sell your first pollinated fruit lot".
- **Mid game:** contracts, spray timing, grade reading, a second block.
- **Later:** multiple blocks with staggered bloom, premium grades, colony splitting to cover the season.
- **Perennial patience:** the block card teaches years-to-bearing from the first planting, so a non-bearing year is a plan, not a surprise.

## Failure and recovery

- "This block will not bear fruit for 3 more years." -> the card shows the year and the care actions that still matter.
- "The bloom needs 4 hives and only 2 living colonies are reserved." -> Add hives or accept a smaller contract.
- "A bloom spray was applied beside rented hives." -> the spray record shows the standing, fee and colony effects the engine applied.
- "The fruit lot graded lower than expected." -> the grade panel lists each input and which one moved.
- "The apiary fee cannot settle twice for this contract." -> the ticket shows the one posted fee and its date.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Hive moves and spray passes are work orders; the crew panel shows who is assigned, the hours and the weather window.
- The sprayer and the pollination contract are tracked assets with condition and last run; a manual alternative is always available.
- The plan queue stages "move hives, inspect at bloom, spray after bloom, harvest, settle".

## Accessibility and comfort

- Full keyboard path: map -> seam board -> block -> dialog -> confirm; focus trapped and restored.
- No color-only bloom or grade: each state has an icon and a word.
- Units everywhere: "4 hives", "2.5 hives/acre", "grade 1", "$/hive", "acres".
- The bloom timeline and grade breakdown have text summaries and table toggles.
- Reduced motion removes the map fly-to and hive-pin animation; the numbers are final.
- 8th-grade copy; bloom overlap, bearing age, pollination factor and spray breach are explained on first use.

- At 360 px the seam board becomes stacked block rows, the hive pins get a text list, and the spray dialog is one column with no horizontal overflow; the hive, spray and harvest controls are 44 px targets.
- Axe reports no serious or critical violations with the seam board and the spray dialog open; grade inputs are words plus numbers, and the buttons are named for their action ("Confirm spray", not "OK").

## Player mental model and learnability

- **Prerequisites:** fruit trees bloom before they fruit; pollinators must be present at bloom; a perennial block takes years to bear; a spray can hurt bees.
- **Likely misconception:** hives anywhere on the farm count, and a planted orchard fruits this year. The block card must say "bearing in year N" and the seam board must show only hives credited to this block.
- **First success:** placing hives on a blooming block and seeing the pollination factor applied.
- **Teaching order:** plant and read bearing -> keep colonies -> place at bloom -> read grade -> spray timing -> settle both enterprises.
- **Safe practice:** practice mode with a young block and free hives; a spray can be previewed with its consequences before confirmation.

## Usability risks

- **A non-bearing block looks like a failed harvest** - prevention: the block card states the bearing year and the years remaining; recovery: the plan queue lists the care actions for the non-bearing years.
- **Typed hive count is trusted over real colonies** - prevention: the seam board shows the credited living hives and the shortfall; recovery: the hive list links to each colony.
- **A spray breach is assumed to have docked the grade** - prevention: the grade panel shows which inputs actually moved and labels a breach that did not change grade as "no grade effect"; recovery: the spray record shows the standing and fee effects that did apply.
- **Trust risk - the apiary fee appears twice** - prevention: the ticket marks the one posted fee with its contract and date; recovery: the contract history shows the single settlement line.

- **The expected grade band is read as the settled grade** - prevention: the band is labelled "expected" and the settled grade appears only on the ticket; recovery: the grade panel lists each input and which one moved.
- **Place hives is disabled with no visible reason when every colony is reserved** - prevention: the button says "no free colonies - 4 reserved to Orchard B"; recovery: the hive list shows each colony and its block so one can be freed.

## Emotional experience and pacing

- **Before:** the patience of a perennial block and the anticipation of the first bloom.
- **During:** a narrow, busy window - move hives, watch weather, decide on a spray - with real stakes.
- **After:** satisfaction when the grade holds and the fee posts; a lesson when a bloom spray costs standing.
- **Peak and ending:** the first bearing-year harvest is the peak; the year-end settlement of both enterprises is the ending. Remove confusion: every grade change points to its input.

## Juice and feedback moments

- **Bloom opens** (level 2): the block row fills with bloom color and the hive pins pulse once; reduced motion: static bloom badge; sound: a soft insect hum, opt-in.
- **Hives placed** (level 2): pins land on the block and the credited count settles; reduced motion: count only; sound: a low truck hum, opt-in.
- **Grade settles** (level 3): the grade panel resolves each input and the ticket counts to the net; reduced motion: final numbers; sound: one warm chime, opt-in.
- **Bloom-spray breach** (level 2): a calm amber card with the hives, the standing and the fee effect; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How long should a perennial block take to bear in game time - the real 3-5 years, a compressed version, or a "provisional" early crop?
- Should the player see the pollination factor per block, or only the final grade?
- Is the apiary fee a flat contract payment or a share of the fruit value?
- How should a bloom-spray breach feel - a warning, a fine, a lost contract, or all three?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A block shows its bearing year and whether it can fruit this season.
- [ ] The seam board shows hives required, hives credited and living colonies.
- [ ] A bloom spray shows its apiary consequences before confirmation.
- [ ] The grade panel names each input and whether it is estimated or settled.
- [ ] The settlement ticket pays the apiary fee once and shows both enterprises in NAV.
- [ ] A caller cannot inflate the hive count beyond the real colonies.

- [ ] No tool name, JSON or colony id on the seam board or spray dialog; hives read "Hive 7 - strong - Orchard A".
- [ ] Every number is bounded and unit-labelled: hives within living colonies, hives/acre, spray rate, $/hive and acres.
- [ ] The deal is visible before commitment: spray effects on standing, fee and colony health, plus the settlement preview for both enterprises.
- [ ] The settlement ticket pays the apiary fee once, and the grade panel marks each input estimate or settled.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names the fee-once and hive-credit behaviour.

## Core dependencies (out of scope)

- Bloom timing, bearing age, pollination factor and sensitivity, and the apiary fee are engine calibration; the UI displays their outputs.
- Fruit grades, prices and orchard care rules are catalog/engine truth.
- The contract reservation, spray-breach effects and NAV attribution are engine rules; the UI surfaces the settled outcome.
- If the engine does not produce a grade effect for a breach, the UI says so rather than inventing a penalty.
