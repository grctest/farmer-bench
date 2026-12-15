# Stones, bruising and rock ingestion - gameplay UX prompt

> Adapted from `prompts/sales-prompts/22-stone-bruise-rock-ingestion-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Feel the ground before you dig: stony fields bruise your roots and hide rocks that can wreck a machine - so scout, protect and harvest smart.

## Goals

- Make stone risk readable before harvest: which fields are stony, and what that means for the crop's sale value.
- Make bruise dockage a visible line on the sale, not a mystery haircut.
- Make rock strikes dramatic and fair: a real repair bill and real downtime, with clear prevention.
- Reward mitigation: a rock trap, slower harvest speed or a hired operator should show a payoff.
- Keep machinery and crops in one story: the field's condition affects both the harvest and the year.

## Where it appears

- **Guided Farm:** Field card with a stone-risk badge; harvest preview dialog; root-crop lot card with a bruise-dockage row; machinery card with condition and a downtime banner.
- **Manual:** the soil-read panel, the harvest form, the repair work order and the root-crop sale form.
- **AI cockpit:** the model's scouting, harvest and repair decisions with the stone risk it saw and the dockage or repair cost it got.

## Core loop

1. **Notice** the stone-risk badge on a field and the machinery condition of the harvester.
2. **Choose** a mitigation: scout first, slow the pass, fit a rock trap, or hire an operator.
3. **Confirm** the harvest with a preview of expected bruise dockage and rock-strike risk.
4. **See** the outcome: crop lot with a bruise score, or a rock strike with repair cost and downtime days.
5. **Recover:** repair the machine, reschedule work orders, and sell the lot with the dockage explained.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout stones | Field card > Scout | Field | Reveals stone load and rock-risk zones for the season |
| Harvest root crop | Field card > Harvest | Field, machine, speed, rock protection | Crop lot plus a bruise score |
| Fit rock trap | Machinery card > Upgrades | Machine | Reduces rock damage when fitted |
| Repair machine | Machinery card > Repair | Machine, vendor | Pays repair cost and clears or shortens downtime |
| Sell root crop | Holdings > lot > Sell | Lot, buyer | Quote shows gross, bruise dockage and net |
- **Control specificity:** Harvest picks the field (with its stone-risk badge) and the machine (a harvester in downtime is disabled with the reason), speed is a bounded select whose options show the dockage/strike trade-off, and the rock-protection toggle shows its cost before it is applied.

## Screens and panels

- **Field stone card:** a simple low/medium/high risk scale, a "what this means" sentence and a map tint.
- **Harvest preview:** expected bruise dockage range, rock-strike chance, machine wear and a "protect" toggle.
- **Root-crop lot card:** bruise percentage, dockage in cents per unit and a net-price estimate.
- **Machinery downtime banner:** "Harvester down 3 days - repair or rent a replacement", with work orders that depend on it listed.
- **Empty state:** "No stone survey yet. Scout a field to see what the soil is hiding."

## Feedback and consequences

- **Before commitment:** stone risk, expected dockage, strike risk, mitigation cost and the trade-off ("slower pass = less dockage, more days").
- **After commitment:** lot bruise score, dockage on the sale, rock-strike event card, repair bill and downtime.
- **Warnings:** "Stony ground ahead - harvest speed high", "Rock trap missing on a high-risk field", "Repair shop booked - 2-day wait", "This lot's dockage is 8% of gross".
- **Comparison:** after the first stony harvest, show "a clean field would have paid X more" as a learning recap.
- **The deal before commitment:** the harvest preview shows expected dockage range, strike chance, machine wear and mitigation cost side by side - each labelled as an estimate - before the player confirms.
- **The receipt is the lot and the repair card:** harvest ends with the bruise score, dockage in cents per unit and as a share of gross, and a strike (if any) hands off to a repair card listing cost and blocked work orders; "Harvest another field" closes it.

## Progression and unlocks

- **New player:** "Scout a field" -> "Harvest a root crop" -> "Sell a bruised lot".
- **Mid game:** rock trap upgrade, machine-downtime planning and multi-field scouting.
- **Later:** stony-soil mapping, operator skill that reduces bruising, and AI cockpit comparison of stony versus clean years.

## Failure and recovery

- "The harvester hit rock and is damaged." -> "Repair now" or "Rent a replacement" with cost and downtime shown.
- "This field is too stony for the current header." -> "Fit a rock trap" or "Harvest slower".
- "The lot's bruise dockage is high." -> "Sell now at dockage" or "Hold and inspect for a better buyer".
- "Work orders are blocked by machine downtime." -> a list of affected orders with reschedule options.

## Workers and automation

- Harvesting and rock-picking are chores; a skilled operator reduces bruising and a rock-picking crew clears fields.
- The crew panel shows who is available during downtime and which fields wait.
- In AI mode the cockpit shows the model's scouting-to-harvest decision and the repair it triggered.

## Accessibility and comfort

- Keyboard path: farm map > field > Scout/Harvest > confirm.
- Stone risk uses three labeled shapes (low, medium, high) with text, not color alone.
- Dockage shows as both a percentage and a money amount in the player's currency.
- The strike event has a text summary plus a replay-free description; reduced motion skips the shake animation.
- Numbers use tabular figures and explicit units.
- At 360 px the field tint has a list fallback and the preview table stacks with no horizontal overflow, and speed controls are 44 px.
- With the harvest dialog open axe reports no serious/critical violations; the risk badge's name is its shape and text ("high stone risk"), and dockage is announced as both a percent and a money amount.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card (crop, stage, acres) and a machinery condition badge, and knows harvest uses the harvester.
- **Likely misconception:** stones only hurt machines. Bruising cuts sale value even without a rock strike, so the lot card must show the bruise dockage line, not just a repair bill.
- **First success:** scout a stony field, fit a rock trap or slow the pass, harvest, and see the bruise score on the lot card with its dockage in cents per unit.
- **Teaching order:** stone-risk badge and map tint, scouting, harvest-speed trade-off, rock trap, rock strike and repair, dockage at sale.
- **Safe practice:** a low-risk starter field, a harvest preview that recalculates dockage when speed or protection changes, and a practice sale of a bruised lot with the dockage explained.

## Usability risks

- **Reading "high stone risk" as a ban on harvesting** - prevention: the badge says risk, not prohibition, and lists the mitigations; recovery: the harvest preview recalculates strike chance and dockage as speed or trap changes.
- **Booking work orders while the harvester is down** - prevention: the downtime banner lists every dependent order; recovery: repair or rent a replacement from the same banner.
- **Trusting the bruise score as arbitrary** - prevention: the lot card shows dockage as cents per unit and as a share of gross; recovery: expand the dockage line for the cause and the clean-field comparison recap.
- **Fitting a rock trap without seeing the payoff** - prevention: the upgrade preview shows cost against expected bruise reduction; recovery: the trap can be deferred until after a scout.
- **A disabled harvester with an invisible reason** - prevention: a machine in downtime is disabled with the remaining days and the repair/rent action beside it; recovery: repair or rent from the same picker.
- **The preview dockage read as the settled dockage** - prevention: the range is labelled "(estimate)" and the sale shows the actual dockage with the reason for any difference; recovery: the lot card's expanded line attributes it.

## Emotional experience and pacing

- **Before:** caution and curiosity - "is this field worth harvesting?"
- **During:** focus at the harvest confirm, where strike risk and dockage sit side by side.
- **After:** relief on a clean pass; fair frustration after a strike, with the repair bill explained rather than sprung.
- **Peak and ending:** the rock-strike event card is the peak; the sale with the dockage line is the ending. Remove helplessness: there is always a mitigation or a repair path.

## Juice and feedback moments

- **Scout reveal** (level 2): risk zones tint onto the field map and the badge fills; reduced motion: instant tint with a legend; sound: none.
- **Harvest preview toggle** (level 1): speed and rock-trap changes update the dockage range and strike chance live; reduced motion: same; sound: none.
- **Rock strike** (level 3): the machine jolts, the condition bar drops and the repair card slides in with its cost; reduced motion: static repair card with the cost; sound: a thud, opt-in.
- **Dockage on sale** (level 2): the bruise line counts down from gross to net; reduced motion: final numbers; sound: none.

## Open questions

- Is a low/medium/high badge enough to decide, or does the student need a stone-load number?
- Does a rock strike feel fair on a scouted field, or does scouting need a clearer payoff first?
- Which mitigation do students reach for first, and does the UI put it where they look?

## Acceptance criteria

- [ ] Stone risk is visible before harvest and explained in one plain sentence.
- [ ] The harvest preview shows expected bruise dockage and rock-strike risk before commitment.
- [ ] The bruise dockage on the receipt equals the dockage previewed (or the preview shows a range and the reason for the final value).
- [ ] A rock strike produces a real repair cost and a real downtime that blocks listed work orders.
- [ ] A mitigation (trap, speed, operator) shows its cost and its expected reduction before it is applied.
- [ ] The player can always see which field and machine caused a loss.
- [ ] The result appears in the journal and inbox and links to the field, lot and machine.
- [ ] The harvest preview shows dockage as a labelled estimate range, and the sale shows the actual dockage with a reason for any difference.
- [ ] Every field and machine is a picker with its state (stone risk, condition, downtime) shown, and a disabled machine says why.
- [ ] Speed options are bounded and each shows its days/dockage trade-off in units before Harvest.
- [ ] At 360 px the preview and the map's list fallback have no horizontal overflow, controls are 44 px, and axe is clean with the harvest dialog open.
- [ ] A test names that a rock strike's repair cost and downtime block the listed work orders.

## Core dependencies (out of scope)

- Stone distribution, rock-strike probability, bruise sensitivity and repair costs are engine calibration.
- Soil maps and field conditions come from the environmental and crops systems.
- Machine wear and downtime scheduling are machinery-system rules; the UI only presents them.
