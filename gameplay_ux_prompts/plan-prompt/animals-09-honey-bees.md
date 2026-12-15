# Honey-bee apiary - gameplay UX prompt

> Adapted from `prompts/plan-prompt/animals-09-honey-bees.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Keep a yard of hives that quietly pays you twice - honey you harvest and pollination your crops feel - while you fight mites, queen failures and bad winters like a beekeeper.

## Goals

- Teach the apiary as a different kind of animal: established, not bought like cattle; seasonal, with bloom windows and winter stores.
- Make the varroa clock the central tension: treat on time, respect the withdrawal, or lose colonies.
- Make pollination a visible service: healthy hives raise nearby crop yield, and spraying your own bloom or mowing flower strips breaks it.
- Show hive moves as stressful choices (daylight hurts more than a planned night move).
- Celebrate the harvest: graded honey with moisture and purity, and a winter-prep checklist.

## Where it appears

- **Guided Farm:** an Apiary card on the map with colony count and hive health; an Apiary detail screen; bloom and weather strip; pollination-contract cards; a winter-prep countdown.
- **Manual:** apiary tools (`manage_bees` with establish, feed, treat, split, requeen, move, harvest) - `buy_livestock` for bees shows a redirect message.
- **AI cockpit:** the model's establish, treat, split and harvest calls and the colony outcomes.

## Core loop

1. **Notice** the apiary strip: colonies, mite load, queen status, stores, winter risk, bloom active.
2. **Choose** - establish a hive, feed syrup, treat mites, requeen, move, split, harvest honey, or accept a pollination contract.
3. **Confirm** with a preview: hive cost, treatment withdrawal, move stress, expected honey grade, pollination fee.
4. **See** the hive update and the harvest card ("38 kg, grade A, multiplier 1.0").
5. **Prepare for winter:** stores against the 15 kg line and the winter-risk score.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Establish hive | Apiary > "Add hive" (or Shop redirect) | Count (max 30) | Charges the hive value and writes a colony record; not available through the livestock shop |
| Feed syrup | Apiary > Feed tab | kg | Raises stores toward the winter target |
| Treat mites | Apiary > Health tab | Treatment | Reduces mite load; starts a withdrawal that blocks honey sale |
| Requeen | Hive card | Hive | Starts a 25-day recovery for a queenless colony |
| Move hive | Apiary > Yard tab | Hive, destination, day/night | A planned night move costs less health than a daylight move |
| Split hive | Hive card | Hive | Creates a new colony when ready (population, health, season) |
| Harvest honey | Apiary > Harvest tab | Hives | Produces graded honey lots by moisture/purity/taint |
| Accept pollination contract | Contracts card | Field, hives | Ties effective hives to a crop and a fee |

- **Control notes:** hive count is a bounded whole number (1-30, default 1); the mite treatment is a picker naming each product with its withdrawal length beside it; the move control is a day/night two-option showing the stress difference; hive, field and contract inputs are pickers, never ids.

## Screens and panels

- **Apiary header:** colonies (of 30), average health, mite load, queenless count, stores, winter risk, bloom status.
- **Hive grid:** one card per hive with population, health, mite gauge, queen chip, stores bar and last action.
- **Yard / siting:** a placement picker showing bloom proximity (near-bloom bonus), spray-zone adjacency, water access and drift exposure. A warning appears before placement.
- **Health:** mite load chart with the day-190 peak marker, treatment calendar with day-42 due date and withdrawal window, queen-failure events and requeen countdown.
- **Feed:** syrup stores versus the 15 kg winter line with a "winter risk" badge.
- **Harvest:** honey lot cards with moisture %, purity %, smoke-taint flag, grade A/B/C and multiplier.
- **Contracts:** a contract card per crop with hives assigned, expected fee, yield effect and a breach warning.
- **Empty state:** "No hives yet. Bees are established at the apiary, not bought at the livestock shop."

## Feedback and consequences

- **Before commitment:** hive cost, treatment withdrawal, move stress, split readiness, honey grade band, contract fee.
- **After commitment:** hive update cards, harvest lines, pollination fee lines, colony loss notices, journal and ledger.
- **Warnings:** mite load rising before the peak, treatment due, withdrawal active, queenless colony, stores below target, frost incoming, flower strip mowed within regrowth, spray on own bloom, 31st colony.
- **Pollination effect shown:** the crop card gets a "pollination +X%" chip linked back to the apiary.
- **The deal before the button:** the harvest dialog shows kg and grade band as an estimate, the multiplier and any withdrawal block; the establish dialog shows cash before -> after and the colony record it will write.
- **Receipt in the dialog:** the harvest ends on a lot-card receipt (kg, moisture, purity, grade, multiplier) with "Sell lot" and "Harvest another", not a toast.

## Progression and unlocks

- **New player:** "Establish your first hive" -> "Treat before the mite peak" -> "Harvest your first honey".
- **Mid game:** splits, requeening and pollination contracts unlock after the first harvest.
- **Later:** multi-yard apiaries, winter-loss history and the AI cockpit apiary comparison unlock with scale.

## Failure and recovery

- "Bees cannot be bought at the livestock shop. Establish them at the apiary." -> "Open apiary".
- "The apiary holds at most 30 colonies." -> "Manage hives".
- "This hive is under treatment withdrawal; honey cannot be sold." -> "View withdrawal".
- "Colony queenless - population falling. Requeen now." -> "Requeen".
- "A flower strip was mowed inside its regrowth window; nectar is gone and colonies are starving." -> "Review forage".
- Dead colonies leave the hive grid with a cause and a replace action.

## Workers and automation

- Beekeeping chores (feed, inspect mites, move, split, requeen, harvest) are work orders; the crew panel shows coverage and gaps.
- The player can plan hive moves at night to reduce stress; the UI states the health difference.
- AI mode: the cockpit shows treat/split/harvest timing decisions and the resulting colony losses.

## Accessibility and comfort

- Keyboard path map -> apiary -> hive card -> action; the establish and harvest dialogs trap focus.
- Mite, queen and winter states use icon + text, never color alone.
- kg, %, prices and countdowns use tabular figures with units.
- The mite chart has a text summary and a data table.
- Reduced motion disables bee-flight animation.
- At 360 px the hive grid collapses to one card per row and the mite chart falls back to its text summary with no horizontal overflow; hive actions are 44 px targets.
- Axe is clean for serious/critical issues on the apiary screen and the harvest dialog; the mite gauge's name includes the load and the band, not just a colour.

## Player mental model and learnability

- **Prerequisites:** the student knows bees pollinate crops and make honey, and that a hive is a living colony.
- **Likely misconception:** bees are bought like cattle at the livestock shop. The shop must redirect to the apiary, and the empty state must say bees are established, not bought.
- **First success:** establish one hive, treat mites before the day-190 peak and harvest a graded honey lot.
- **Teaching order:** establishing and feeding, the varroa clock and withdrawal, queen failures and requeening, hive moves, harvest grading, winter prep.
- **Safe practice:** the "Establish -> Treat before the peak -> Harvest" guided chain with the mite chart visible before the first treatment.

## Usability risks

- **Missing the mite treatment window** - prevention: the treatment calendar shows the day-42 due date and the peak marker; recovery: a rising mite-load warning names the treatment and the withdrawal it starts.
- **Selling honey under withdrawal** - prevention: the harvest lot carries a withdrawal chip and the sale is blocked; recovery: "View withdrawal" shows the end date.
- **Mowing a flower strip inside regrowth** - prevention: a warning before the mow action; recovery: the forage review explains the nectar loss and the colony starvation.
- **Moving hives in daylight** - prevention: the move dialog shows both stress levels; recovery: the health cost is stated in the colony card after the move.
- **Stores shown as 0 when a hive was never inspected** - prevention: "not inspected" is shown instead of 0; recovery: an inspect action fills it, labelled as today's reading.
- **A dead colony that silently vanishes from the grid** - prevention: the card stays with a cause and a replace action until dismissed; recovery: "Replace" reuses the last hive setup.

## Emotional experience and pacing

- **Before:** wonder at a quiet, humming yard.
- **During:** husbandry watchfulness - mites, queens, stores, bloom - like a slow gardening rhythm.
- **After:** harvest pride with a graded lot, and winter worry handled by the stores line.
- **Peak and ending:** the honey harvest card is the peak; the winter-prep checklist before frost is the ending. Remove helplessness - every loss should trace to a missed step.

## Juice and feedback moments

- **Honey harvest** (level 3): jars fill and the kg counts to the graded total with the multiplier; reduced motion: final lot card; sound: soft pour, opt-in.
- **Mite treatment** (level 1): the mite gauge eases down while the withdrawal chip starts; reduced motion: instant gauge change; sound: none.
- **Queenless colony** (level 1): the queen chip turns to a warning with the requeen countdown; reduced motion: same; sound: none.
- **Pollination chip** (level 2): the crop card gains "pollination +X%" linked back to the apiary; reduced motion: instant chip; sound: none.

## Open questions

- Do students grasp varroa as a clock, or does it read as one more bar to fill?
- Is the pollination contract effect visible enough to teach the service, or only the honey payday?
- How harsh should a first winter loss be before it stops teaching?

## Acceptance criteria

- [ ] A student can establish, treat, harvest and contract without reading JSON or a tool name.
- [ ] Establishing a hive and harvesting honey show a preview and confirmation.
- [ ] Harvests and pollination fees appear in the journal/inbox and are inspectable.
- [ ] Buying bees through the livestock shop is impossible and shows the apiary redirect.
- [ ] The mite treatment due date and withdrawal window are visible and enforced.
- [ ] Winter stores versus the 15 kg target are always visible in the autumn.
- [ ] A queenless colony shows the population decline and the requeen action.
- [ ] Hive moves show the daylight versus planned-night stress before committing.
- [ ] Honey grade and multiplier are shown at sale, with the moisture/purity reason.
- [ ] Pollination contracts show the crop yield effect and the breach risk of spraying.
- [ ] Mowing a flower strip inside the regrowth window is warned about before it happens.
- [ ] Every number (hive count, kg, %, days) is bounded, unit-labelled and defaulted; honey grade and multiplier are an estimate until the lot is graded.
- [ ] The establish, treat and harvest dialogs show current state (colonies, mite load, stores) and the deal (cash before -> after, withdrawal) before commitment.
- [ ] Harvest and pollination fee results end on an in-dialog receipt and post to the journal/inbox.
- [ ] The shop redirect for bees is a plain sentence with a link to the apiary, and no raw tool name appears.
- [ ] A test would fail if the mite treatment due date or the honey-sale withdrawal block disappeared.

## Core dependencies (out of scope)

- Mite growth, queen failure, winter loss, honey grade thresholds and pollination multipliers are engine calibration.
- Honey and pollination prices and contract terms are catalog/engine truth.
- Bloom calendars, weather and drift exposure come from environmental systems.
- Crop yield effects are engine seam rules; the UI shows the resulting change.
