# Consequence audit: honey bees - gameplay UX prompt

> Adapted from `prompts/consequences/animals/09-honey-bees.md`. Focus: the Guided Farm experience of colony care, mites, dearth, spray drift, honey grade and recovery in the apiary.

## Player fantasy

You keep a small apiary. You want to feel the season - the hum, the syrup, the mite check, the supers coming off - and the honest chain when a colony slips: mites over the threshold, a queenless hive, a spray night next door. And recovery is skilled work: treat within the withdrawal, requeen, split, move the hives, clean the storage - with honey grade and buyer standing telling the truth.

## Goals

- **See the baseline:** colony ids, population, health, mite level, syrup and winter feed, queen status, withdrawal, siting and forage, contracts, honey lots, and the colony high-water mark.
- **Name the trigger:** a skipped feed, a late or skipped mite treatment, an ignored queen failure, a hive moved near a spray, smoke or wet storage, or no winter ration.
- **Feel the first effect:** health, population, mite load, feed, queen status, taint, contract state and liability change - visibly.
- **Watch it compound:** mite damage above the threshold, dearth and starvation, queenless decline, population loss and winter debt accrue under clear bounds.
- **See it spread:** nearby colonies, pollination crops, neighbour beekeepers, honey buyers, spray work orders and shared labour.
- **Find it again after the year boundary:** mite load, taint, grade, winter survival, high-water ids, contract history and buyer standing survive the rollover.
- **Act on the first warning:** an apiary card that names the cause, severity, affected colony ids, deadline and the enabling action before the colony is lost.
- **Recover at a real cost:** feed, treat, requeen, split, reposition, clean storage, harvest after withdrawal - charged once and bounded, with residual damage kept.
- **Face the buyer:** tainted, grade C or processing honey and weak stocks are discounted or refused at every outlet.
- **Reconcile:** pollination fees, honey sales, feed and treatment costs, liabilities and NAV exactly once.

## Where it appears

- **Guided Farm:** the Apiary desk (colony list and hive cards), the mite and queen card, the forage and siting card, the pollination contract card, the honey storage card, the buyer card, and the sale gate.
- **Manual:** the apiary, contract and sales tool groups - brief.
- **AI cockpit:** the apiary view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the apiary card: health, mite band, feed, queen, taint, any alert.
2. **Choose** the next action: feed, treat, requeen, split, move, accept a contract, harvest.
3. **Confirm** with the cost and the expected effect - and the treatment withdrawal.
4. **See** the mite load, grade and journal result.
5. **Review** whether the colony recovered or the mite and taint records still carry the damage.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Establish colony | Apiary | Hive, site | Creates a `B-<n>` colony at a capital cost |
| Feed syrup | Colony > Feed | Quantity | Restores the feed reserve through dearth and winter |
| Treat mites | Colony > Health | Product | Lowers the mite load; starts a withdrawal |
| Requeen | Colony > Queen | Colony | Replaces a failed queen after the recovery window |
| Split | Colony card | Colony | Creates a new colony when health clears the gate |
| Move hives | Siting card | Destination | Changes forage and drift exposure |
| Accept pollination contract | Contract card | Offer | Books colonies near a bloom for a fee |
| Harvest honey | Honey card | Supers | Creates a graded honey lot after withdrawal |
| Sell honey | Sale gate | Lot, buyer | Settles at grade and buyer standing |
| Sell hive / dispose colony | Hive card | Method | Settles a live hive sale or a dead-colony exit |

- The treatment picker shows each product with its withdrawal days and the harvest lockout it starts; the hive and site pickers list hives by colony health and destinations by forage and drift exposure; harvest takes a super count bounded by what is on the hive.
- The contract card shows the colonies required and the delivery deadline, and the accept button stays disabled until the requirement is understood; feed quantity is bounded and defaults to the reserve gap.
- Colony ids (`B-<n>`) appear only in the technical detail - a picker label is the colony's health and hive, never the id alone.

## Screens and panels

- **Apiary header:** colonies, average health, honey stored, winter risk.
- **Colony card:** population, health, mite band, queen status, feed reserve, high-water id.
- **Mite card:** load against the threshold and the season curve, treatment, withdrawal countdown.
- **Siting card:** forage factor, drift exposure, bloom plan, and the hive-site constraints.
- **Pollination card:** offers, accepted contracts, delivered colonies, and the booking-fee share.
- **Honey card:** lots, grade, storage quality, taint risk, buyer standing.
- **Sale gate:** grade, oversupply discount, refusal code and release path.
- **Empty state:** "No colonies yet. Establish a colony in the apiary; sugar syrup and a hive are required."

## Feedback and consequences

- **Before commitment:** the treatment cost and withdrawal, the contract terms and delivery requirement, the split gate.
- **After commitment:** the mite load, honey grade and journal line.
- **Warnings:** mites above the threshold, feed low, queenless, dearth, spray nearby, smoke taint, winter risk.
- **Never hide:** a grade C lot, an oversupply discount, a booking-fee-only settlement, or the fact that recovery is partial.
- **Receipt:** a treatment receipt shows the mite band after and the withdrawal countdown; a harvest receipt shows the supers, kg and grade; a hive-sale receipt settles colony, honey and history once.
- **The deal before commitment:** harvest is blocked during withdrawal with the days remaining on the button; the contract shows the fee and the booking-fee-only outcome if not delivered; the sale gate shows grade, kg and price before confirm.
- **Estimates stay estimates:** the honey grade is an estimate until the buyer settles, and a missing mite count says "not sampled", not zero.

## Progression and unlocks

- **New player:** one colony, feed, and a first harvest.
- **Mid game:** mites, requeen, splits, pollination.
- **Later:** multiple colonies, buyer standing, winter loss, year-boundary carry-over.

## Failure and recovery

- "The colony is starving. Feed syrup before the dearth grace ends." -> Feed.
- "Mites are above the damage threshold. Health is draining each tick." -> Treat.
- "The colony is queenless. Population is falling." -> Requeen.
- "A bloom spray is planned nearby. Drift will lower health and taint honey." -> Move, cover, coordinate.
- "The honey is smoke-tainted and grades C." -> Clean storage, accept the grade.
- "The buyer refuses this lot: grade C and oversupply." -> Hold, or another buyer under the same gate.
- "This hive has a dead colony. Dispose it." -> Dispose.
- Every refusal keeps the lot selected and names the next valid action.

## Workers and automation

- Apiary chores are work orders. The crew panel shows who is assigned and what is skipped.
- Spray coordination is a shared job that appears in the work queue.
- The plan queue can stage: feed -> treat -> requeen -> move -> harvest.

## Accessibility and comfort

- Keyboard path: colony list -> colony page -> tab -> action -> confirm.
- Mite band, queen, taint and withdrawal are icon + text.
- Numbers in kilograms, pounds, percent, days and dollars, tabular and with units.
- Reduced motion for the colony population chart; no flashing on a swarm or spray event.
- Plain copy for Varroa, dearth, brood, super and taint, with a tooltip on first use.
- At 360 px the colony cards and the honey card stack with no horizontal scroll; the mite band is a number with the threshold in words; treat and harvest are 44 px targets.
- Axe clean on the apiary desk with the treatment and contract dialogs open; the "Treat mites" name matches the visible label and includes the product.

## Player mental model and learnability

- **Prerequisites:** bees need forage, feed and mite control, a queen drives the colony, and honey is graded.
- **Likely misconception:** "bees look after themselves." The colony card shows mite load, feed and queen status declining before collapse.
- **First success:** a first honey harvest at B grade or better.
- **Teaching order:** feed -> mites -> queen -> siting and forage -> pollination -> harvest and storage -> winter -> hive sale and disposal.
- **Safe practice:** practice mode; a treatment is previewed with its withdrawal; contract terms are shown before accepting.

## Usability risks

- **A mite count below the alert is trusted** - prevention: the mite card shows the season curve as well as the threshold; recovery: treat early.
- **A pollination contract is accepted without delivery** - prevention: the contract card shows the colonies required and the booking-fee-only outcome; recovery: deliver or renegotiate.
- **Smoke-tainted honey is sold as premium** - prevention: the storage card shows taint risk and grade; recovery: clean and accept the downgrade.
- **Trust risk: the honey grade is an estimate until the buyer settles** - prevention: label it; recovery: the ticket shows the final grade and standing.
- **Harvesting during withdrawal taints the lot** - prevention: harvest is disabled with the withdrawal days and the release date; recovery: the honey card shows the locked lots and their grade risk.
- **A queenless colony reads as merely quiet** - prevention: queen status is on the colony card with the population trend; recovery: requeen is one tap from that card.

## Emotional experience and pacing

- **Before:** curiosity and calm.
- **During:** the season's work, then a mite or spray card that raises the stakes.
- **After:** sweetness at a good harvest, or the quiet loss of a colony.
- **Peak and ending:** the first supers coming off is the peak; the winter check is the ending. Remove idleness, keep patience.

## Juice and feedback moments

- **Honey harvest** (level 3): the supers come off and the honey weight settles; reduced motion: static weight; sound: bees, opt-in.
- **Mite treatment** (level 1): the mite band drops and the withdrawal starts; reduced motion: static band; sound: none.
- **Requeen** (level 2): the queen marker returns and the population trend turns; reduced motion: static marker; sound: none.
- **Hive sale** (level 3): the colony and its history settle on one ticket; reduced motion: final ticket; sound: quiet.

## Open questions

- Should colonies be inspected individually or only as an apiary aggregate?
- How much of the spray and drift chain belongs to neighbours versus the player's own crops?
- Should winter loss be shown as a forecast or discovered in spring?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Mite load above the threshold drains health and the treatment withdrawal is shown.
- [ ] A queenless colony declines and the requeen action is discoverable.
- [ ] Dearth and the winter ration are visible before starvation.
- [ ] A spray event near the apiary raises drift exposure and taints honey.
- [ ] Grade C, tainted or oversupplied honey is discounted at every buyer.
- [ ] A pollination contract with no delivered colonies settles at the booking fee, not the full fee.
- [ ] A sold hive settles once and a dead colony id is never reused.
- [ ] The treatment dialog shows the product, withdrawal and harvest lockout, and harvest is disabled during withdrawal with the release date.
- [ ] Colony, site and contract fields are pickers; `B-<n>` ids appear only in a technical detail, never as a label.
- [ ] The harvest receipt shows supers, kg and grade, and the hive sale settles the colony and its history once.
- [ ] The apiary desk at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the treatment and contract dialogs open.

## Core dependencies (out of scope)

- Mite growth, colony population and winter survival are engine calibration; the UI displays them.
- Honey grade, buyer standing, contract terms and hive value are engine/catalog truth.
- Settlement and NAV are engine settlement; the UI reconciles but never recomputes.
